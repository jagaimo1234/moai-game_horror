/**
 * ====================================================================
 * OMOAI ⇄ POS 新作リアルタイム常駐監視ウォッチャー (scripts/watch_master.js)
 * ====================================================================
 * 
 * 役割:
 *   Firestore を 30秒ごとに自動監視し、ユーザーがスマホやOMOAIで新作を
 *   仮登録・完成宣言した瞬間に【即座（最大30秒以内）】に受け皿フォルダ
 *   `images/kurima/<作品ID>/` を自動生成します。
 */

const { exec } = require('child_process');
const path = require('path');
const http = require('http');
const https = require('https');
const fs = require('fs');
const { syncDriveToLocal } = require('./sync_drive_to_local');

const ROOT_DIR = path.resolve(__dirname, '..');
const KURIMA_DIR = path.join(ROOT_DIR, 'images', 'kurima');
const SYNC_SCRIPT = path.join(__dirname, 'sync_master.js');
const FIRESTORE_URL = 'https://firestore.googleapis.com/v1/projects/moai-catalog/databases/(default)/documents/settings/custom_products';
const BRIDGE_PORT = 3849;

const CHECK_INTERVAL_MS = 30 * 1000; // 30秒ごとにチェック
let kurimaChangeSeq = Date.now(); // ローカルフォルダ変更ごとに即時インクリメント

const WORK_FOLDER_ALIASES = {
  dev_1777653497790: ['mini_osuwari_keychain'],
  osuwari_moai_pen: ['hadagi_osuwari_moai_pen'],
  moai_lure_stand: ['machoi_moai_lure_stand'],
  moai_highleg: ['ハイレグモアイ_master'],
  moai_robo_mk2_gray: ['moai_robo_mk2']
};

const MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.jfif': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime'
};

function scanWorkFolderRecursive(dirAbs, relPrefix, outFiles) {
  let entries = [];
  try {
    entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  } catch (e) {
    return;
  }
  for (const entry of entries) {
    if (!entry.name || entry.name.startsWith('.')) continue;
    const full = path.join(dirAbs, entry.name);
    const rel = `${relPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      const lowerDir = entry.name.toLowerCase();
      if (lowerDir === 'node_modules' || lowerDir === 'thumbs') continue;
      scanWorkFolderRecursive(full, rel, outFiles);
    } else if (entry.isFile()) {
      if (!/\.(jpg|jpeg|png|webp|jfif|gif|bmp)$/i.test(entry.name)) continue;
      let mtimeMs = 0;
      try {
        mtimeMs = Math.round(fs.statSync(full).mtimeMs || 0);
      } catch (e) {}
      outFiles.push({ relPath: rel, mtimeMs });
    }
  }
}

function getLiveWorkImages(workId) {
  const safeId = String(workId || '').trim().replace(/[\\/]/g, '');
  if (!safeId) return { folders: [], studio: [], raw: [], mtimes: {} };

  const candidates = [safeId];
  if (safeId.endsWith('_gray')) candidates.push(safeId.replace(/_gray$/, ''));
  if (WORK_FOLDER_ALIASES[safeId]) {
    WORK_FOLDER_ALIASES[safeId].forEach(a => {
      if (!candidates.includes(a)) candidates.push(a);
    });
  }

  const foundFolders = [];
  const allFiles = [];
  for (const fName of candidates) {
    const absDir = path.join(KURIMA_DIR, fName);
    if (fs.existsSync(absDir) && fs.statSync(absDir).isDirectory()) {
      foundFolders.push(fName);
      scanWorkFolderRecursive(absDir, `images/kurima/${fName}`, allFiles);
    }
  }

  allFiles.sort((a, b) => (b.mtimeMs || 0) - (a.mtimeMs || 0));

  const studio = [];
  const raw = [];
  const mtimes = {};
  for (const item of allFiles) {
    mtimes[item.relPath] = item.mtimeMs;
    const lower = item.relPath.toLowerCase();
    if (lower.includes('/raw/') || lower.includes('_raw_') || lower.includes('_raw.')) {
      raw.push(item.relPath);
    } else {
      studio.push(item.relPath);
    }
  }
  return { folders: foundFolders, studio, raw, mtimes };
}

function setBridgeCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Requested-With');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'no-store');
}

function startLocalKurimaBridgeServer() {
  const server = http.createServer((req, res) => {
    setBridgeCorsHeaders(res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    let reqUrl;
    try {
      reqUrl = new URL(req.url, `http://127.0.0.1:${BRIDGE_PORT}`);
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: 'Bad URL' }));
      return;
    }

    if (reqUrl.pathname === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, seq: kurimaChangeSeq, port: BRIDGE_PORT }));
      return;
    }

    if (reqUrl.pathname === '/api/work-images') {
      const workId = reqUrl.searchParams.get('id') || '';
      const result = getLiveWorkImages(workId);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, id: workId, seq: kurimaChangeSeq, ...result }));
      return;
    }

    if (reqUrl.pathname === '/api/sync-master' && req.method === 'POST') {
      exec(`node "${SYNC_SCRIPT}"`, { cwd: ROOT_DIR }, (err) => {
        kurimaChangeSeq++;
        res.writeHead(err ? 500 : 200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: !err, seq: kurimaChangeSeq, error: err ? err.message : null }));
      });
      return;
    }

    if (reqUrl.pathname === '/local-file') {
      const relParam = (reqUrl.searchParams.get('path') || '').replace(/\\/g, '/').replace(/^\/+/, '');
      if (!relParam.toLowerCase().startsWith('images/kurima/')) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }
      const absTarget = path.resolve(ROOT_DIR, relParam);
      const kurimaRootResolved = path.resolve(KURIMA_DIR) + path.sep;
      if (!absTarget.toLowerCase().startsWith(kurimaRootResolved.toLowerCase())) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(absTarget) || !fs.statSync(absTarget).isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      const ext = path.extname(absTarget).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
      fs.createReadStream(absTarget).pipe(res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: false, error: 'Not found' }));
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`ℹ️ [Kurima Bridge] ポート ${BRIDGE_PORT} は既に起動中です。`);
    } else {
      console.warn('⚠️ [Kurima Bridge] サーバー起動エラー:', err.message);
    }
  });

  server.listen(BRIDGE_PORT, '127.0.0.1', () => {
    console.log(`⚡ [Kurima Bridge] POS直結リアルタイムフォルダ同期サーバー起動: http://127.0.0.1:${BRIDGE_PORT}`);
  });
}

startLocalKurimaBridgeServer();

console.log('🗿 [OMOAI Watcher] 新作マスター常駐監視デーモンを起動しました (30秒間隔)');

function checkAndSync() {
  // 1. Google Drive の images/kurima/<ID>/raw からローカルへ自動同期
  try {
    const driveCount = syncDriveToLocal();
    if (driveCount > 0) {
      console.log(`📥 [OMOAI Watcher] Google Driveから ${driveCount} 件のRAW写真を同期しました`);
      exec(`node "${SYNC_SCRIPT}"`, () => {});
    }
  } catch (e) {
    // Gドライブ未マウント時はスキップ
  }

  // 2. Firestore をチェック
  https.get(FIRESTORE_URL, (res) => {
    res.setEncoding('utf8');
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      if (res.statusCode !== 200) return;
      try {
        const json = JSON.parse(body);
        const fields = json.fields || {};
        const remoteIds = Object.keys(fields).filter(k => k && !k.startsWith('dev_') && !k.startsWith('temp_') && !k.includes('.') && !/^\d+$/.test(k));

        // ローカルに存在しないフォルダ、またはリネーム元の旧フォルダが残っているかチェック
        let hasNew = false;
        for (const id of remoteIds) {
          const folder = path.join(KURIMA_DIR, id);
          if (!fs.existsSync(folder)) {
            hasNew = true;
            console.log(`✨ [OMOAI Watcher] 新規作品を検知しました: ${id} (${fields[id]?.mapValue?.fields?.name?.stringValue || ''})`);
            break;
          }
          const renamedFrom = fields[id]?.mapValue?.fields?.renamedFrom?.stringValue;
          if (renamedFrom && renamedFrom !== id && fs.existsSync(path.join(KURIMA_DIR, renamedFrom))) {
            hasNew = true;
            console.log(`🔁 [OMOAI Watcher] 作品IDリネームを検知しました: ${renamedFrom} → ${id}`);
            break;
          }
        }

        if (hasNew) {
          console.log('🚀 [OMOAI Watcher] sync_master.js を即座に実行します...');
          exec(`node "${SYNC_SCRIPT}"`, (err, stdout, stderr) => {
            if (err) {
              console.error('❌ 同期エラー:', err);
            } else {
              console.log(stdout);
            }
          });
        }
      } catch (e) {
        // 静かに無視
      }
    });
  }).on('error', () => {
    // ネットワーク一時エラーは無視
  });
}

// 起動時に1回実行
checkAndSync();

// 30秒ごとに定期監視
setInterval(checkAndSync, CHECK_INTERVAL_MS);

// ====================================================================
// 3. ローカル images/kurima フォルダのリアルタイムファイル監視 (fs.watch)
//    スタジオ生成画像やRAW画像が配置された瞬間に即検知し、
//    data.js更新 ＆ 自動Gitコミット・プッシュを実行します。
// ====================================================================

let localSyncTimer = null;
let autoGitPushTimer = null;

if (fs.existsSync(KURIMA_DIR)) {
  try {
    fs.watch(KURIMA_DIR, { recursive: true }, (eventType, filename) => {
      if (!filename) return;
      const lower = filename.toLowerCase();
      // 画像または動画ファイルの変更のみ対象
      if (!/\.(jpg|jpeg|png|webp|jfif|gif|bmp|mp4|mov)$/i.test(lower)) return;

      kurimaChangeSeq++;
      console.log(`📸 [OMOAI Watcher] ローカル画像変更を検知: ${filename} (${eventType}) [seq:${kurimaChangeSeq}]`);

      // 1.5秒デバウンスで sync_master.js 実行
      if (localSyncTimer) clearTimeout(localSyncTimer);
      localSyncTimer = setTimeout(() => {
        console.log('⚡ [OMOAI Watcher] sync_master.js を実行してローカルマスターを即時更新します...');
        exec(`node "${SYNC_SCRIPT}"`, (err, stdout) => {
          if (err) console.error('❌ sync_master 実行エラー:', err);
          else console.log('✅ ローカルマスター同期完了');
        });
      }, 1500);

      // 画像配置後、15秒間追加がなければ自動で GitHub にプッシュ（恒久保存）
      if (autoGitPushTimer) clearTimeout(autoGitPushTimer);
      autoGitPushTimer = setTimeout(() => {
        console.log('🚀 [OMOAI Watcher] 画像更新が安定したため、自動で GitHub にプッシュします...');
        const gitCmd = 'git add data.js images/kurima/ && git commit -m "auto(sync): 画像自動同期 (OMOAI Watcher)" && git push origin HEAD:main';
        exec(gitCmd, { cwd: ROOT_DIR }, (err, stdout, stderr) => {
          if (err) {
            console.warn('⚠️ 自動プッシュ保留 (差分なし、またはネットワーク等):', err.message);
          } else {
            console.log('🎉 [OMOAI Watcher] GitHub Pagesへの自動プッシュが完了しました！');
          }
        });
      }, 15 * 1000);
    });
    console.log('👀 [OMOAI Watcher] images/kurima/ のローカル変更監視を開始しました');
  } catch (err) {
    console.warn('⚠️ fs.watch 開始エラー:', err.message);
  }
}
