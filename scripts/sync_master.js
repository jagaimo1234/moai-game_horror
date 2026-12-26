/**
 * ====================================================================
 * OMOAI ⇄ POS 作品マスター一括本登録＆同期スクリプト (scripts/sync_master.js)
 * ====================================================================
 * 
 * 使い方:
 *   node scripts/sync_master.js
 * 
 * 役割:
 *   1. 【受け皿フォルダ自動作成】
 *      OMOAIで新作仮登録された作品IDの受け皿フォルダ `images/kurima/<作品ID>/` を自動作成。
 *   2. 【マスター本登録】
 *      ユーザーが背景処理した画像を配置後、「マスター登録」の指示により、
 *      未登録の作品（複数作品でも可）を一括検知して `data.js` へ安全に本登録。
 *   3. 【既存作品の安全性維持】
 *      既存作品のデータを破壊することなく、新規作品のみを確実に登録します。
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const { syncDriveToLocal } = require('./sync_drive_to_local');

const ROOT_DIR = path.resolve(__dirname, '..');
const KURIMA_DIR = path.join(ROOT_DIR, 'images', 'kurima');
const DATA_JS_PATH = path.join(ROOT_DIR, 'data.js');
function detectUserDriveKurimaDirs() {
  const dirs = [];
  const home = process.env.USERPROFILE || 'C:\\Users\\User';
  try {
    for (const ent of fs.readdirSync(home, { withFileTypes: true })) {
      if (ent.isDirectory() && ent.name.startsWith('マイドライブ')) {
        dirs.push(path.join(home, ent.name, 'images', 'kurima'));
      }
    }
  } catch (_) {}
  return dirs;
}
const GDRIVE_ROOTS = [
  ...detectUserDriveKurimaDirs(),
  'G:\\マイドライブ\\images\\kurima',
  'G:\\マイドライブ\\モアイ作品写真管理'
];

const FIRESTORE_BASE = 'https://firestore.googleapis.com/v1/projects/moai-catalog/databases/(default)/documents/settings';

function mergeMoveDir(srcDir, destDir) {
  if (!fs.existsSync(srcDir) || srcDir === destDir) return false;
  if (!fs.existsSync(destDir)) {
    try {
      fs.renameSync(srcDir, destDir);
      return true;
    } catch (e) {
      fs.mkdirSync(destDir, { recursive: true });
    }
  }
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      mergeMoveDir(s, d);
    } else {
      if (!fs.existsSync(d)) {
        try {
          fs.renameSync(s, d);
        } catch (e) {
          fs.copyFileSync(s, d);
          try { fs.unlinkSync(s); } catch (_) {}
        }
      } else {
        try { fs.unlinkSync(s); } catch (_) {}
      }
    }
  }
  try {
    if (fs.readdirSync(srcDir).length === 0) {
      fs.rmdirSync(srcDir);
    }
  } catch (_) {}
  return true;
}

function isWorkInDev(wm, cp) {
  if (wm?.isDevWork === true || cp?.isDevWork === true) return true;
  const st = wm?.status !== undefined && wm?.status !== '' ? wm.status : cp?.status;
  if (st === undefined || st === null || st === '') return false;
  const s = String(st).trim().toLowerCase();
  return ['0', '1', '2', '5', '6', 'development', 'draft', 'wip'].includes(s);
}

function fetchJson(url) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      res.setEncoding('utf8');
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            resolve(null);
          }
        } else {
          resolve(null);
        }
      });
    }).on('error', () => resolve(null));
  });
}

function decodeFirestoreValue(val) {
  if (!val) return null;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return parseInt(val.integerValue, 10);
  if ('doubleValue' in val) return parseFloat(val.doubleValue);
  if ('booleanValue' in val) return val.booleanValue;
  if ('nullValue' in val) return null;
  if ('mapValue' in val) {
    const obj = {};
    const fields = val.mapValue.fields || {};
    for (const k of Object.keys(fields)) {
      obj[k] = decodeFirestoreValue(fields[k]);
    }
    return obj;
  }
  if ('arrayValue' in val) {
    const list = val.arrayValue.values || [];
    return list.map(decodeFirestoreValue);
  }
  return null;
}

function decodeFirestoreDoc(docJson) {
  if (!docJson || !docJson.fields) return {};
  const res = {};
  for (const [key, val] of Object.entries(docJson.fields)) {
    res[key] = decodeFirestoreValue(val);
  }
  return res;
}

function isImageOrMedia(file) {
  const lower = String(file || '').toLowerCase();
  // 中間生成のマスク・切り抜き・境界チェック・背景単体画像は候補から除外
  if (/(?:_mask|_cutout|_background|boundary_check)\.(png|jpg|jpeg|webp)$/i.test(lower)) return false;
  const ext = path.extname(lower);
  return ['.jpg', '.jpeg', '.png', '.webp', '.jfif', '.gif', '.mp4', '.mov'].includes(ext);
}

// サブフォルダ（例: studio/edited_20261206/ など）も含めて再帰的に画像・動画を収集
function collectMediaRecursive(dirPath, relPrefix) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'ja'));
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dirPath, entry.name);
    const rel = `${relPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      results.push(...collectMediaRecursive(full, rel));
    } else if (isImageOrMedia(entry.name)) {
      results.push(rel);
    }
  }
  return results;
}

async function main() {
  console.log('🗿 ========================================================');
  console.log('🗿  OMOAI ⇄ POS 作品マスター一括本登録＆同期システム');
  console.log('🗿 ========================================================\n');

  if (!fs.existsSync(KURIMA_DIR)) {
    fs.mkdirSync(KURIMA_DIR, { recursive: true });
  }

  // 1. クラウド設定を取得（リネーム検知をDrive同期より先に行うため最初に取得）
  console.log('📡 1. クラウド設定を取得中...');
  const [cpDoc, wmDoc] = await Promise.all([
    fetchJson(`${FIRESTORE_BASE}/custom_products`),
    fetchJson(`${FIRESTORE_BASE}/works_master`)
  ]);

  const customProducts = decodeFirestoreDoc(cpDoc);
  const worksMaster = decodeFirestoreDoc(wmDoc);

  // 1.5 作品ID変更（renamedFrom / previousIds）を検知し、ローカル＆Google Driveのフォルダを自動リネーム・統合
  const BLACKLIST_KEYS = ['moai_losscut', 'moai_losscut_RAW_20261105_201128_001', 'cover', 'ハイレグモアイ_master', 'ChatGPT 画像 2026年11月5日 20_27_08-1'];
  const remoteProductKeys = Array.from(new Set([
    ...Object.keys(customProducts),
    ...Object.keys(worksMaster)
  ])).filter(k => k && !k.startsWith('dev_') && !k.startsWith('temp_') && !k.includes('.') && !/^\d+$/.test(k) && !BLACKLIST_KEYS.includes(k));

  for (const posId of remoteProductKeys) {
    const wm = worksMaster[posId] || {};
    const cp = customProducts[posId] || {};
    const prevList = new Set();
    if (typeof wm.renamedFrom === 'string' && wm.renamedFrom && wm.renamedFrom !== posId) prevList.add(wm.renamedFrom);
    if (typeof cp.renamedFrom === 'string' && cp.renamedFrom && cp.renamedFrom !== posId) prevList.add(cp.renamedFrom);
    if (Array.isArray(wm.previousIds)) wm.previousIds.forEach(p => { if (p && p !== posId) prevList.add(p); });
    if (Array.isArray(cp.previousIds)) cp.previousIds.forEach(p => { if (p && p !== posId) prevList.add(p); });

    for (const oldId of prevList) {
      if (oldId.includes('/') || oldId.includes('\\') || oldId.includes('..')) continue;
      // ローカルフォルダのリネーム・統合
      const oldLocalDir = path.join(KURIMA_DIR, oldId);
      const newLocalDir = path.join(KURIMA_DIR, posId);
      if (fs.existsSync(oldLocalDir)) {
        if (mergeMoveDir(oldLocalDir, newLocalDir)) {
          console.log(`🔁 [自動リネーム] ローカルフォルダを移行しました: ${oldId} → ${posId}`);
        }
      }
      // 直下のカバー画像もリネーム
      for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
        const oldFile = path.join(KURIMA_DIR, `${oldId}.${ext}`);
        const newFile = path.join(KURIMA_DIR, `${posId}.${ext}`);
        if (fs.existsSync(oldFile) && !fs.existsSync(newFile)) {
          try {
            fs.renameSync(oldFile, newFile);
            console.log(`🔁 [自動リネーム] カバー画像を移行しました: ${oldId}.${ext} → ${posId}.${ext}`);
          } catch (_) {}
        }
      }
      // Google Drive 側のフォルダもリネーム・統合
      for (const driveRoot of GDRIVE_ROOTS) {
        try {
          if (!fs.existsSync(driveRoot)) continue;
          const oldDriveDir = path.join(driveRoot, oldId);
          const newDriveDir = path.join(driveRoot, posId);
          if (fs.existsSync(oldDriveDir)) {
            if (mergeMoveDir(oldDriveDir, newDriveDir)) {
              console.log(`🔁 [自動リネーム] Google Driveフォルダを移行しました: ${oldId} → ${posId}`);
            }
          }
        } catch (_) {}
      }
    }
  }

  // 1.8 Google Driveからローカル images/kurima/<ID>/raw への同期を実行
  try {
    const driveSynced = syncDriveToLocal();
    if (driveSynced > 0) {
      console.log(`📥 Google Driveから ${driveSynced} 件のRAW写真をローカル同期しました`);
    }
  } catch (e) {
    // Gドライブ未マウント時はスキップ
  }

  // 2. OMOAIで仮登録・着工された作品IDの受け皿フォルダを作成（ローカル＋Drive）
  for (const posId of remoteProductKeys) {
    const itemFolder = path.join(KURIMA_DIR, posId);
    let created = false;
    if (!fs.existsSync(itemFolder)) {
      fs.mkdirSync(itemFolder, { recursive: true });
      created = true;
    }
    const rawFolder = path.join(itemFolder, 'raw');
    const studioFolder = path.join(itemFolder, 'studio');
    if (!fs.existsSync(rawFolder)) fs.mkdirSync(rawFolder, { recursive: true });
    if (!fs.existsSync(studioFolder)) fs.mkdirSync(studioFolder, { recursive: true });

    // Google Drive側（images/kurima がマウントされている場合）にも受け皿 raw フォルダを準備
    try {
      const primaryDriveRoot = GDRIVE_ROOTS[0];
      if (fs.existsSync(primaryDriveRoot)) {
        const driveRaw = path.join(primaryDriveRoot, posId, 'raw');
        if (!fs.existsSync(driveRaw)) fs.mkdirSync(driveRaw, { recursive: true });
      }
    } catch (_) {}

    // 手動アップロード・差し替えされたDataURL画像がFirestoreにあればローカルカバー画像・サブ画像として完全同期
    const candidates = [];
    const mainDataUrl = worksMaster[posId]?.image || customProducts[posId]?.image || '';
    if (typeof mainDataUrl === 'string' && mainDataUrl.startsWith('data:image/')) {
      candidates.push({ type: 'main', data: mainDataUrl });
    }
    const subList = worksMaster[posId]?.images || customProducts[posId]?.images || [];
    if (Array.isArray(subList)) {
      subList.forEach((s, sIdx) => {
        if (typeof s === 'string' && s.startsWith('data:image/')) {
          candidates.push({ type: 'sub_' + sIdx, data: s });
        }
      });
    }

    candidates.forEach(c => {
      const match = c.data.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
      if (match) {
        const rawExt = match[1].toLowerCase();
        const ext = rawExt.includes('png') ? 'png' : (rawExt.includes('webp') ? 'webp' : 'jpg');
        const buf = Buffer.from(match[2], 'base64');
        if (c.type === 'main') {
          const directFile = path.join(KURIMA_DIR, `${posId}.${ext}`);
          const itemFolderFile = path.join(itemFolder, `${posId}.${ext}`);
          const existingSize = fs.existsSync(directFile) ? fs.statSync(directFile).size : -1;
          if (existingSize !== buf.length) {
            fs.writeFileSync(directFile, buf);
            fs.writeFileSync(itemFolderFile, buf);
            console.log(`   🖼️ 手動追加・差し替えのカバー画像をローカル同期: images/kurima/${posId}.${ext}`);
          }
        } else {
          const subFile = path.join(itemFolder, `${posId}_${c.type}.${ext}`);
          const existingSize = fs.existsSync(subFile) ? fs.statSync(subFile).size : -1;
          if (existingSize !== buf.length) {
            fs.writeFileSync(subFile, buf);
            console.log(`   🖼️ サブ画像をローカル同期: images/kurima/${posId}/${posId}_${c.type}.${ext}`);
          }
        }
      }
    });

    // クラウド即時保存された cloudimg:// 画像もローカル studio フォルダへバックアップ同期
    const cloudRefs = new Set();
    const scanCloudRefs = (val) => {
      if (!val) return;
      if (typeof val === 'string' && val.startsWith('cloudimg://')) {
        cloudRefs.add(val.slice('cloudimg://'.length).trim());
      } else if (Array.isArray(val)) {
        val.forEach(scanCloudRefs);
      }
    };
    scanCloudRefs(worksMaster[posId]?.image);
    scanCloudRefs(worksMaster[posId]?.images);
    scanCloudRefs(worksMaster[posId]?.uploadedImages);
    scanCloudRefs(worksMaster[posId]?.catalogGroupImage);
    scanCloudRefs(worksMaster[posId]?.catalogGroupImages);
    scanCloudRefs(customProducts[posId]?.image);
    scanCloudRefs(customProducts[posId]?.images);
    if (Array.isArray(worksMaster[posId]?.variants)) {
      worksMaster[posId].variants.forEach(v => {
        scanCloudRefs(v?.image);
        scanCloudRefs(v?.images);
      });
    }
    for (const docId of cloudRefs) {
      if (!docId || docId.includes('/') || docId.includes('..')) continue;
      const alreadyExists = ['webp', 'jpg', 'png'].some(ext => fs.existsSync(path.join(studioFolder, `${docId}.${ext}`)));
      if (alreadyExists) continue;
      const imgDoc = await fetchJson(`${FIRESTORE_BASE}/${encodeURIComponent(docId)}`);
      const decoded = decodeFirestoreDoc(imgDoc);
      const dUrl = decoded?.dataUrl;
      if (typeof dUrl === 'string' && dUrl.startsWith('data:image/')) {
        const m = dUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
        if (m) {
          const rawExt = m[1].toLowerCase();
          const ext = rawExt.includes('png') ? 'png' : (rawExt.includes('webp') ? 'webp' : 'jpg');
          const outPath = path.join(studioFolder, `${docId}.${ext}`);
          fs.writeFileSync(outPath, Buffer.from(m[2], 'base64'));
          console.log(`   ☁️ クラウドUP画像をローカル同期: images/kurima/${posId}/studio/${docId}.${ext}`);
        }
      }
    }

    if (created) {
      const name = worksMaster[posId]?.name || customProducts[posId]?.name || posId;
      console.log(`   📁 新規受け皿フォルダを自動作成: images/kurima/${posId}/ (作品名: ${name})`);
    }
  }

  // 3. data.js を読み込み、未登録の新作を一括検出
  console.log('\n🔍 2. 未登録の新作をスキャン中...');
  if (!fs.existsSync(DATA_JS_PATH)) {
    console.error('❌ data.js が見つかりません');
    return;
  }

  let dataJsContent = fs.readFileSync(DATA_JS_PATH, 'utf8');

  // kurima ディレクトリ内の全作品フォルダをチェック
  const subDirs = fs.readdirSync(KURIMA_DIR).filter(f => {
    if (f.startsWith('dev_') || f.startsWith('.')) return false;
    const full = path.join(KURIMA_DIR, f);
    return fs.statSync(full).isDirectory();
  });

  const newlyAdded = [];

  for (const posId of subDirs) {
    const wm = worksMaster[posId] || {};
    const cp = customProducts[posId] || {};

    // 制作中・発掘中・調整中・封印中の作品は受け皿フォルダ＆アセット同期のみ行い、公開図鑑（MASTER_PRODUCTS）には自動追加しない
    if (isWorkInDev(wm, cp)) {
      continue;
    }

    const name = wm.name || cp.name || posId.replace(/_/g, ' ');
    const desc = wm.desc || cp.desc || wm.features || '';

    // 既に data.js に登録されているか確認
    // 1) 画像パスやIDとして含まれているか
    const existsPathPattern = new RegExp(`['"]images/kurima/${escapeRegex(posId)}(?:\\.[a-zA-Z0-9]+|/)`, 'i');
    const idPattern = new RegExp(`['"]${escapeRegex(posId)}['"]`, 'i');
    
    // 2) 作品名で既に登録されているか
    const namePattern = name ? new RegExp(`name:\\s*['"]${escapeRegex(name)}['"]`, 'i') : null;

    if (existsPathPattern.test(dataJsContent) || idPattern.test(dataJsContent) || (namePattern && namePattern.test(dataJsContent))) {
      continue; // 既に登録済みなら安全のためスキップ
    }

    const itemFolder = path.join(KURIMA_DIR, posId);
    
    // 直下ファイル、studio内、raw内を走査
    const directFiles = fs.existsSync(itemFolder) ? fs.readdirSync(itemFolder).filter(f => {
      const full = path.join(itemFolder, f);
      return !fs.statSync(full).isDirectory() && isImageOrMedia(f);
    }).map(f => `images/kurima/${posId}/${f}`) : [];

    const studioDir = path.join(itemFolder, 'studio');
    const studioFiles = fs.existsSync(studioDir) ? fs.readdirSync(studioDir).filter(isImageOrMedia).map(f => `images/kurima/${posId}/studio/${f}`) : [];

    const rawDir = path.join(itemFolder, 'raw');
    const rawFiles = fs.existsSync(rawDir) ? fs.readdirSync(rawDir).filter(isImageOrMedia).map(f => `images/kurima/${posId}/raw/${f}`) : [];

    // カバー画像（メイン画像）の決定: studio > direct （※RAW写真は未処理のため絶対に公開カバーに自動設定しない）
    let mainImgRel = '';
    const directPng = path.join(KURIMA_DIR, `${posId}.png`);
    const directJpg = path.join(KURIMA_DIR, `${posId}.jpg`);
    if (fs.existsSync(directPng)) {
      mainImgRel = `images/kurima/${posId}.png`;
    } else if (fs.existsSync(directJpg)) {
      mainImgRel = `images/kurima/${posId}.jpg`;
    } else if (studioFiles.length > 0) {
      mainImgRel = studioFiles[0];
    } else if (directFiles.length > 0) {
      mainImgRel = directFiles[0];
    } else {
      mainImgRel = '';
    }

    // 公開用のサブ画像リスト（スタジオフォルダ内の画像は候補プールWORK_FOLDER_ASSETS用とし、ユーザーがPOSで明示選択する前に勝手に全画像を data.js の公開 images に自動登録しない）
    const subImgPaths = directFiles.length > 0 ? directFiles : [];

    const imagesCode = subImgPaths.length > 0
      ? `\n    images: [\n${subImgPaths.map(p => `      '${p}',`).join('\n')}\n    ],`
      : '';

    const safeName = String(name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n');
    const safeDesc = String(desc || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n');

    const newEntry = `  {
    id: '${posId}',
    image: '${mainImgRel}',${imagesCode}
    name: '${safeName}',
    desc: '${safeDesc}',
  },
`;
    // MASTER_PRODUCTS の先頭に安全に挿入
    const marker = 'const MASTER_PRODUCTS = [';
    const mIdx = dataJsContent.indexOf(marker);
    if (mIdx !== -1) {
      const insertAt = mIdx + marker.length;
      dataJsContent = dataJsContent.slice(0, insertAt) + '\n' + newEntry + dataJsContent.slice(insertAt);
      newlyAdded.push(`✨ ${name} (${posId}) - サブ画像: ${subImgPaths.length}枚`);
    }
  }

  // 4. ローカル内の全作品フォルダの raw / studio 画像アセット辞書を更新（サブフォルダ・直下画像も再帰スキャン！）
  const workAssets = {};
  for (const posId of subDirs) {
    const itemFolder = path.join(KURIMA_DIR, posId);
    const rawDir = path.join(itemFolder, 'raw');
    const studioDir = path.join(itemFolder, 'studio');
    const rawFiles = collectMediaRecursive(rawDir, `images/kurima/${posId}/raw`);
    const studioFiles = collectMediaRecursive(studioDir, `images/kurima/${posId}/studio`);

    // 作品フォルダ直下に置かれた画像も studio 候補として拾う（raw / studio 以外の任意のサブフォルダも含む）
    const directEntries = fs.existsSync(itemFolder)
      ? fs.readdirSync(itemFolder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'ja'))
      : [];
    for (const entry of directEntries) {
      if (entry.name.startsWith('.') || entry.name === 'raw' || entry.name === 'studio') continue;
      const full = path.join(itemFolder, entry.name);
      const rel = `images/kurima/${posId}/${entry.name}`;
      if (entry.isDirectory()) {
        const nested = collectMediaRecursive(full, rel);
        nested.forEach(p => { if (!studioFiles.includes(p)) studioFiles.push(p); });
      } else if (isImageOrMedia(entry.name)) {
        if (!studioFiles.includes(rel)) studioFiles.push(rel);
      }
    }

    if (rawFiles.length > 0 || studioFiles.length > 0) {
      workAssets[posId] = { raw: rawFiles, studio: studioFiles };
    }
  }

  const assetsMarker = '// === WORK_FOLDER_ASSETS_START ===';
  const assetsEndMarker = '// === WORK_FOLDER_ASSETS_END ===';
  const assetsBlock = `${assetsMarker}\nwindow.WORK_FOLDER_ASSETS = ${JSON.stringify(workAssets, null, 2)};\n${assetsEndMarker}`;

  if (dataJsContent.includes(assetsMarker) && dataJsContent.includes(assetsEndMarker)) {
    const aStart = dataJsContent.indexOf(assetsMarker);
    const aEnd = dataJsContent.indexOf(assetsEndMarker) + assetsEndMarker.length;
    dataJsContent = dataJsContent.slice(0, aStart) + assetsBlock + dataJsContent.slice(aEnd);
  } else {
    dataJsContent = dataJsContent.trimEnd() + '\n\n' + assetsBlock + '\n';
  }

  fs.writeFileSync(DATA_JS_PATH, dataJsContent, 'utf8');

  if (newlyAdded.length > 0) {
    console.log(`\n💾 data.js に新作を一括本登録しました！（${newlyAdded.length}作品）`);
    newlyAdded.forEach(msg => console.log(`   ${msg}`));
  } else {
    console.log('\n✅ 新規に本登録する作品はありませんでした（すべて最新です）。');
  }
  console.log(`📸 ローカル画像アセット（raw / studio）を data.js へ同期しました。`);

  console.log('\n========================================================');
  console.log('🎉 処理が完了しました！');
  console.log('========================================================\n');
}

function escapeRegex(string) {
  return string.replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');
}

main().catch(err => {
  console.error('❌ エラー:', err);
});
