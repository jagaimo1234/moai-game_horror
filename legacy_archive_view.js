/**
 * 過去アーカイブ（2022〜2024 統括管理表）専用ビュー
 * - 既存のPOSデータ（event_config / works_master / custom_products / sales_* / inventory_*）とは完全分離
 * - レジ画面（register.html）やお品書き（catalog.html）には一切影響しません
 * - 読み込み優先順: Firestore (settings/legacy_sales_archive) -> ローカル同梱JSON (./legacy_sales_archive.json)
 */

const FIRESTORE_DOC_ID = 'legacy_sales_archive';

let archiveData = null;
let loadedSource = ''; // 'firestore' | 'local'
let activeSubTab = 'allworks'; // 'allworks' | 'summary' | 'events' | 'works' | 'sales'
let expandedAllWorkKey = null;
let filters = {
  eventYear: 'all',
  eventType: 'all',
  workSearch: '',
  workCat: 'all',
  workSort: 'sales_desc', // 'sales_desc' | 'qty_desc' | 'date_asc' | 'date_desc'
  allWorkMode: 'merged', // 'merged' | 'raw'
  allWorkSource: 'all', // 'all' | 'live' | 'legacy'
  allWorkYear: 'all',
  allWorkCat: 'all',
  allWorkSort: 'qty_desc', // 'qty_desc' | 'sales_desc' | 'avg_desc' | 'last_desc' | 'first_asc'
  allWorkSearch: '',
  salesYear: 'all',
  salesEvent: 'all',
  salesSearch: '',
  salesLimit: 100,
};
let firebaseCtx = null;

const LIVE_EVENT_OVERRIDES = {
  kurima: { name: 'クリエーターズマーケット vol.54', date: '2026-05-05' },
  designfesta: { name: 'デザインフェスタ vol.63', date: '2026-05-23' },
  hmj: { name: "HandMade In Japan Fes' 2026 夏", date: '2026-07-11' },
  designfesta64: { name: 'デザインフェスタ vol.64', date: '2026-11-14' },
  sapporo2026: { name: 'サッポロ モノ ヴィレッジ 2026 秋', date: '2026-11-22' },
  osakahmj20261212: { name: "HandMade In Japan Fes' 大阪 2026", date: '2026-12-12' },
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function yen(n) {
  return '¥' + Math.round(Number(n || 0)).toLocaleString('ja-JP');
}

function getLivePosTotals() {
  const cache = window.exhibitionSalesCache || {};
  let totalSales = 0;
  let totalQty = 0;
  let eventCount = 0;
  const seen = new Set();
  Object.entries(cache).forEach(([k, v]) => {
    if (!v || k.startsWith('legacy_')) return;
    if (k === 'designfesta_63' || k === 'designfesta63') return;
    if (seen.has(k)) return;
    seen.add(k);
    const s = Number(v.totalSales || 0);
    const q = Number(v.totalQty || 0);
    if (s > 0 || q > 0) {
      totalSales += s;
      totalQty += q;
      eventCount += 1;
    }
  });
  return { totalSales, totalQty, eventCount };
}

/**
 * 作品名寄せ（表記ゆれ・新作/訳あり・旧コード名・英名を同一作品に統合）
 */
function normalizeWorkIdentity(rawName, rawCategory = '') {
  const orig = String(rawName || '').replace(/\n/g, ' ').replace(/\u3000/g, ' ').replace(/\s+/g, ' ').trim();
  const s = orig
    .replace(/^[『「【\[\(]?(新作|訳ありモアイ|訳あり|再販|限定|受注生産|送料無料|\d+%OFF)[』」】\]\)]*\s*/gi, '')
    .replace(/[『「【](.+?)[』」】]/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const low = s.toLowerCase();

  // --- おすわりモアイ系 ---
  if (/ニットおすわり/.test(s)) return { name: 'ニットおすわりモアイペン立て', category: 'モアイペン立て' };
  if (/おすわり.*ドット.*キーホルダー/.test(s)) return { name: 'おすわりドットキーホルダー', category: 'キーホルダー・小物' };
  if (/ミニ.*おすわり|おすわり.*キーホルダー/.test(s)) return { name: 'ミニおすわりモアイのキーホルダー', category: 'キーホルダー・小物' };
  if (/おすわり/.test(s)) return { name: 'おすわりモアイペン立て', category: 'モアイペン立て' };

  // --- ポジティブ / ペン立て新作系 ---
  if (/ポジティブ.*ハチマキ/.test(s)) return { name: 'ポジティブモアイペン立て ハチマキSP', category: 'モアイペン立て' };
  if (/ポジティブ/.test(s)) return { name: 'ポジティブモアイペン立て', category: 'モアイペン立て' };
  if (/ぬか喜び/.test(s)) return { name: 'ぬか喜びモアイペン立て', category: 'モアイペン立て' };
  if (/手応えを掴んだ/.test(s)) return { name: '手応えを掴んだモアイペン立て', category: 'モアイペン立て' };
  if (/マッチョ.*ペン立て/.test(s)) return { name: 'マッチョなモアイペン立て', category: 'モアイペン立て' };
  if (/まちょい|メガネスタンド/.test(s)) return { name: 'まちょい モアイなメガネスタンド', category: 'その他・雑貨' };
  if (/まっちょ.*キーホルダー/.test(s)) return { name: 'まっちょモアイキーホルダー', category: 'キーホルダー・小物' };

  // --- モアイロボ系 ---
  if (/カートリッジ.*キーホルダー|ヨーグルトラン/.test(s)) return { name: 'モアイロボ ヨーグルトランEX キーホルダー', category: 'キーホルダー・小物' };
  if (/mark\s*2.*専用スタンド|専用スタンド/.test(s)) return { name: 'モアイロボMark2専用スタンド', category: 'モアイロボ系' };
  if (/mark\s*2.*gold|exゴールド/i.test(s)) return { name: 'ヨーグルト好きモアイロボ mark2 EXゴールド', category: 'モアイロボ系' };
  if (/mark\s*2.*trio/i.test(s)) return { name: 'MOAI ROBO MARK 2 - TRIO EDITION -', category: 'モアイロボ系' };
  if (/mark\s*2.*blue/i.test(s)) return { name: 'MOAI ROBO MARK 2 blue edition', category: 'モアイロボ系' };
  if (/mark\s*2.*pink/i.test(s)) return { name: 'MOAI ROBO MARK 2 pink edition', category: 'モアイロボ系' };
  if (/mark\s*2.*怪しく光る/i.test(s)) return { name: 'モアイロボmark2 怪しく光るver.', category: 'モアイロボ系' };
  if (/mark\s*2/i.test(s)) return { name: 'MOAI ROBO MARK 2', category: 'モアイロボ系' };
  if (/yogurt\s*lover|ヨーグルト好きモアイロボ|ヨーグルトロボ|ヨーグルトモアイ/i.test(s)) return { name: 'ヨーグルト好きモアイロボ', category: 'モアイロボ系' };
  if (/strawmilk|いちごミルク/i.test(s)) return { name: 'いちごミルク好きモアイロボ', category: 'モアイロボ系' };
  if (/のみだくれ|飲みだくれ/.test(s)) return { name: 'のみだくれモアイロボ', category: 'モアイロボ系' };
  if (/レッド.*ロボ|レッドモアイ/.test(s)) return { name: 'レッドモアイロボ', category: 'モアイロボ系' };
  if (/モブモアイロボ/.test(s)) return { name: 'モブモアイロボ', category: 'モアイロボ系' };
  if (/^モアイロボ$/.test(s)) return { name: 'モアイロボ', category: 'モアイロボ系' };

  // --- お香立て系 ---
  if (/半グレ/.test(s)) return { name: '半グレリーゼント番長', category: 'モアイお香立て' };
  if (/リーゼント|ﾘｰｾﾞﾝﾄ/.test(s)) return { name: 'モアイお香立て「リーゼント番長」', category: 'モアイお香立て' };
  if (/寝起き/.test(s)) return { name: '寝起きモアイ', category: 'モアイお香立て' };
  if (/にっこり/.test(s)) return { name: 'モアイお香立て「にっこりくん」', category: 'モアイお香立て' };
  if (/moaioko:ryo|お香.*ryo|ryo.*お香/i.test(s)) return { name: 'モアイお香立て「RYO」', category: 'モアイお香立て' };
  if (/moaioko:kazu|お香.*kazu|kazu.*お香/i.test(s)) return { name: 'モアイお香立て「KAZU」', category: 'モアイお香立て' };
  if (/moaioko:takeshi|お香.*takeshi|takeshi.*お香|たけし.*お香/i.test(s)) return { name: 'モアイお香立て「takeshi」', category: 'モアイお香立て' };
  if (/moaioko:muki|お香.*muki|ムキ.*お香/i.test(s)) return { name: 'モアイお香立て「MUKI」', category: 'モアイお香立て' };
  if (/moaioko:syogi/i.test(s)) return { name: 'モアイお香立て「SYOGI」', category: 'モアイお香立て' };

  // --- 定番ペン立て系 ---
  if (/ミニ.*ペン.*ryo|ミニモアイペン立てryo/i.test(s)) return { name: 'ミニモアイペン立て RYO', category: 'モアイペン立て' };
  if (/ペン立て.*ryo|モアイペン立て\s*ryo|^モアイペン立て$/i.test(s)) return { name: 'モアイペン立て RYO', category: 'モアイペン立て' };
  if (/ペン立て.*kazu|モアイペン立て\s*kazu/i.test(s)) return { name: 'モアイペン立て KAZU', category: 'モアイペン立て' };

  // --- 置物・インテリア・一輪挿し系 ---
  if (/考えるモアイ/.test(s)) return { name: '考えるモアイ', category: '置物・インテリア' };
  if (/内省/.test(s)) return { name: '内省するモアイ', category: '置物・インテリア' };
  if (/黄昏/.test(s)) return { name: '黄昏れモアイ', category: '置物・インテリア' };
  if (/ヘッドホン.*一輪挿し/.test(s)) return { name: 'ヘッドホンモアイ一輪挿し', category: '一輪挿し・プカ男' };
  if (/ボロノイ.*一輪挿し/.test(s)) return { name: 'ボロノイモアイ一輪挿し', category: '一輪挿し・プカ男' };
  if (/モアイ一輪挿し/.test(s)) return { name: 'モアイ一輪挿し', category: '一輪挿し・プカ男' };
  if (/プカ男/.test(s)) return { name: 'プカ男', category: '一輪挿し・プカ男' };
  if (/ゲーミング.*ムキ|ゲーミングモアイ/.test(s)) return { name: 'ゲーミングモアイ（ライト）', category: '照明・ランプ' };

  // --- お香皿・クッキー型・その他 ---
  if (/住む島/.test(s)) return { name: s.replace(/ﾓｱｲ/g, 'モアイ'), category: 'お香皿（島）' };
  if (/クッキー/.test(s)) return { name: s, category: 'クッキー型・型' };
  if (/キーホルダー/.test(s)) return { name: s, category: 'キーホルダー・小物' };

  // Fallback category inference
  let cat = rawCategory || '';
  if (!cat) {
    if (/ペン立て/.test(s)) cat = 'モアイペン立て';
    else if (/お香|moaioko/i.test(s)) cat = 'モアイお香立て';
    else if (/ロボ|robo/i.test(s)) cat = 'モアイロボ系';
    else if (/一輪挿し|プカ/.test(s)) cat = '一輪挿し・プカ男';
    else if (/ライト|ランプ/.test(s)) cat = '照明・ランプ';
    else if (/キーホルダー/.test(s)) cat = 'キーホルダー・小物';
    else cat = 'その他・雑貨';
  }
  return { name: s || orig || '不明な作品', category: cat };
}

function buildAllPeriodWorksDataset(data) {
  const unifiedRows = [];

  // 1. Legacy Archive Sales (2022-2026 events + EC)
  (data.sales || []).forEach(s => {
    const qty = Number(s.qty || 0);
    const amt = Number(s.amount || 0);
    if (qty <= 0 && amt <= 0) return;
    unifiedRows.push({
      source: 'legacy',
      year: String(s.year || (s.date ? s.date.slice(0, 4) : '')),
      date: s.date || '',
      eventKey: s.eventKey || '',
      eventName: s.eventName || '不明な販路',
      rawName: String(s.workName || '不明な作品').trim(),
      rawCategory: s.category || '',
      qty,
      amount: amt,
    });
  });

  // 2. Live POS Sales (2026 events from exhibitionSalesCache)
  const cache = window.exhibitionSalesCache || {};
  const allEvs = (window.getAllEvents && firebaseCtx?.eventConfigData)
    ? window.getAllEvents(firebaseCtx.eventConfigData)
    : {};
  const plans = window.exhibitionPlansData || {};
  const seenKeys = new Set();

  Object.entries(cache).forEach(([k, v]) => {
    if (!v || k.startsWith('legacy_')) return;
    if (k === 'designfesta_63' || k === 'designfesta63') return;
    if (seenKeys.has(k)) return;
    seenKeys.add(k);
    if (!v.items || v.items.length === 0) return;

    const ov = LIVE_EVENT_OVERRIDES[k];
    const evName = ov ? ov.name : (allEvs[k]?.label || plans[k]?.name || k);
    const fallbackDate = ov ? ov.date : (allEvs[k]?.date || plans[k]?.date || '');

    v.items.forEach(it => {
      const qty = Number(it.qty || 0);
      const amt = Number(it.amount || 0);
      if (qty <= 0 && amt <= 0) return;
      const d = (it.date && it.date !== '不明な日付') ? it.date : fallbackDate;
      unifiedRows.push({
        source: 'live',
        year: d ? d.slice(0, 4) : '2026',
        date: d,
        eventKey: k,
        eventName: evName,
        rawName: String(it.name || it.id || '不明な作品').replace(/\n/g, ' ').trim(),
        rawCategory: '',
        qty,
        amount: amt,
      });
    });
  });

  return unifiedRows;
}

function renderAllWorksAnalyticsTab(data) {
  const allRows = buildAllPeriodWorksDataset(data);

  // Filter rows by source & year first
  const filteredRows = allRows.filter(r => {
    if (filters.allWorkSource !== 'all' && r.source !== filters.allWorkSource) return false;
    if (filters.allWorkYear !== 'all' && r.year !== filters.allWorkYear) return false;
    return true;
  });

  // Aggregate by work key (merged or raw)
  const workMap = new Map();
  filteredRows.forEach(r => {
    const norm = normalizeWorkIdentity(r.rawName, r.rawCategory);
    const key = filters.allWorkMode === 'merged' ? norm.name : r.rawName;
    const cat = filters.allWorkMode === 'merged' ? norm.category : (r.rawCategory || norm.category);

    if (!workMap.has(key)) {
      workMap.set(key, {
        key,
        name: key,
        category: cat,
        totalQty: 0,
        totalSales: 0,
        legacyQty: 0,
        legacySales: 0,
        liveQty: 0,
        liveSales: 0,
        firstDate: '',
        lastDate: '',
        rawVariants: new Map(), // rawName -> { qty, sales, source }
        eventsMap: new Map(), // eventKey||eventName -> { eventName, date, source, qty, sales }
      });
    }
    const w = workMap.get(key);
    w.totalQty += r.qty;
    w.totalSales += r.amount;
    if (r.source === 'live') {
      w.liveQty += r.qty;
      w.liveSales += r.amount;
    } else {
      w.legacyQty += r.qty;
      w.legacySales += r.amount;
    }
    if (r.date) {
      if (!w.firstDate || r.date < w.firstDate) w.firstDate = r.date;
      if (!w.lastDate || r.date > w.lastDate) w.lastDate = r.date;
    }

    // Track raw variants
    const vKey = r.rawName;
    if (!w.rawVariants.has(vKey)) w.rawVariants.set(vKey, { name: vKey, qty: 0, sales: 0 });
    const vObj = w.rawVariants.get(vKey);
    vObj.qty += r.qty;
    vObj.sales += r.amount;

    // Track per-event breakdown
    const eKey = `${r.source}::${r.eventKey || r.eventName}`;
    if (!w.eventsMap.has(eKey)) {
      w.eventsMap.set(eKey, {
        eventName: r.eventName,
        date: r.date || '',
        source: r.source,
        qty: 0,
        sales: 0,
      });
    }
    const eObj = w.eventsMap.get(eKey);
    eObj.qty += r.qty;
    eObj.sales += r.amount;
    if (r.date && (!eObj.date || r.date < eObj.date)) eObj.date = r.date;
  });

  let works = Array.from(workMap.values());
  const allCats = ['all', ...Array.from(new Set(works.map(w => w.category))).sort()];

  // Category & search filter
  const q = filters.allWorkSearch.trim().toLowerCase();
  works = works.filter(w => {
    if (filters.allWorkCat !== 'all' && w.category !== filters.allWorkCat) return false;
    if (q) {
      const hitName = w.name.toLowerCase().includes(q);
      const hitCat = w.category.toLowerCase().includes(q);
      const hitVar = Array.from(w.rawVariants.keys()).some(vn => vn.toLowerCase().includes(q));
      if (!hitName && !hitCat && !hitVar) return false;
    }
    return true;
  });

  // Sort
  works.sort((a, b) => {
    if (filters.allWorkSort === 'qty_desc') return b.totalQty - a.totalQty || b.totalSales - a.totalSales;
    if (filters.allWorkSort === 'sales_desc') return b.totalSales - a.totalSales || b.totalQty - a.totalQty;
    if (filters.allWorkSort === 'avg_desc') {
      const aa = a.totalQty ? a.totalSales / a.totalQty : 0;
      const bb = b.totalQty ? b.totalSales / b.totalQty : 0;
      return bb - aa;
    }
    if (filters.allWorkSort === 'last_desc') return (b.lastDate || '0000').localeCompare(a.lastDate || '0000');
    if (filters.allWorkSort === 'first_asc') return (a.firstDate || '9999').localeCompare(b.firstDate || '9999');
    return 0;
  });

  const sumQty = works.reduce((acc, w) => acc + w.totalQty, 0);
  const sumSales = works.reduce((acc, w) => acc + w.totalSales, 0);
  const sumLegacyQty = works.reduce((acc, w) => acc + w.legacyQty, 0);
  const sumLiveQty = works.reduce((acc, w) => acc + w.liveQty, 0);
  const topWork = works[0];

  // Category summary (by qty)
  const catMap = {};
  works.forEach(w => {
    if (!catMap[w.category]) catMap[w.category] = { qty: 0, sales: 0, count: 0 };
    catMap[w.category].qty += w.totalQty;
    catMap[w.category].sales += w.totalSales;
    catMap[w.category].count += 1;
  });
  const catEntries = Object.entries(catMap).sort((a, b) => b[1].qty - a[1].qty);
  const maxCatQty = Math.max(...catEntries.map(e => e[1].qty), 1);

  // Top 15 horizontal stacked bar chart (Blue = Legacy, Green = Live 2026)
  const top15 = works.slice(0, 15);
  const maxTopVal = Math.max(...top15.map(w => filters.allWorkSort === 'sales_desc' ? w.totalSales : w.totalQty), 1);
  const isSalesBar = filters.allWorkSort === 'sales_desc';

  const top15Html = top15.map((w, idx) => {
    const val = isSalesBar ? w.totalSales : w.totalQty;
    const legVal = isSalesBar ? w.legacySales : w.legacyQty;
    const liveVal = isSalesBar ? w.liveSales : w.liveQty;
    const legPct = Math.round((legVal / maxTopVal) * 100);
    const livePct = Math.round((liveVal / maxTopVal) * 100);
    const sharePct = sumQty ? (w.totalQty / sumQty * 100).toFixed(1) : '0.0';
    const rankColor = idx === 0 ? '#fbbf24' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#f59e0b' : '#64748b';
    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
    return `
      <div onclick="window.__legacyToggleAllWork('${esc(encodeURIComponent(w.key))}')" style="cursor:pointer; padding:5px 6px; border-radius:6px; transition:background 0.15s;" onmouseover="this.style.background='rgba(255,255,255,0.04)'" onmouseout="this.style.background='transparent'">
        <div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px; margin-bottom:3px; font-size:12px;">
          <div style="display:flex; align-items:center; gap:6px; min-width:0;">
            <span style="font-weight:800; color:${rankColor}; min-width:24px;">${medal}</span>
            <span style="font-weight:700; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(w.name)}</span>
            <span style="font-size:10px; color:#94a3b8; background:rgba(255,255,255,0.06); padding:1px 5px; border-radius:4px; white-space:nowrap;">${esc(w.category)}</span>
          </div>
          <div style="white-space:nowrap; display:flex; align-items:baseline; gap:8px;">
            <span style="font-weight:800; color:#38bdf8; font-size:13px;">${w.totalQty.toLocaleString()}個</span>
            <span style="font-size:11px; color:#94a3b8;">(${sharePct}%)</span>
            <span style="font-size:11px; color:#cbd5e1; min-width:68px; text-align:right;">${yen(w.totalSales)}</span>
          </div>
        </div>
        <div style="height:10px; background:rgba(255,255,255,0.06); border-radius:999px; overflow:hidden; display:flex;">
          ${legPct > 0 ? `<div style="width:${legPct}%; height:100%; background:linear-gradient(90deg, #38bdf8, #818cf8);" title="過去アーカイブ: ${w.legacyQty}個 (${yen(w.legacySales)})"></div>` : ''}
          ${livePct > 0 ? `<div style="width:${livePct}%; height:100%; background:linear-gradient(90deg, #10b981, #34d399);" title="現行POS(2026): ${w.liveQty}個 (${yen(w.liveSales)})"></div>` : ''}
        </div>
      </div>
    `;
  }).join('');

  const catHtml = catEntries.map(([cat, v]) => {
    const wPct = Math.max(3, Math.round((v.qty / maxCatQty) * 100));
    const share = sumQty ? (v.qty / sumQty * 100).toFixed(1) : '0.0';
    return `
      <div onclick="window.__legacySetFilter('allWorkCat', '${esc(cat)}')" style="cursor:pointer; margin-bottom:8px;">
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:3px;">
          <span style="font-weight:600; color:#e2e8f0;">${esc(cat)} <span style="color:#64748b; font-size:10px;">(${v.count}種)</span></span>
          <span style="white-space:nowrap;">
            <strong style="color:#34d399;">${v.qty.toLocaleString()}個</strong>
            <span style="color:#94a3b8; font-size:11px;"> (${share}% / ${yen(v.sales)})</span>
          </span>
        </div>
        <div style="height:7px; background:rgba(255,255,255,0.06); border-radius:999px; overflow:hidden;">
          <div style="width:${wPct}%; height:100%; background:linear-gradient(90deg, #34d399, #38bdf8); border-radius:999px;"></div>
        </div>
      </div>
    `;
  }).join('');

  // Table rows with click-to-expand drilldown
  const tableRows = works.map((w, idx) => {
    const encKey = encodeURIComponent(w.key);
    const isExpanded = expandedAllWorkKey === w.key;
    const avg = w.totalQty ? Math.round(w.totalSales / w.totalQty) : 0;
    const share = sumQty ? (w.totalQty / sumQty * 100).toFixed(1) : '0.0';
    const variantCount = w.rawVariants.size;
    const eventCount = w.eventsMap.size;

    let detailRow = '';
    if (isExpanded) {
      const variants = Array.from(w.rawVariants.values()).sort((a, b) => b.qty - a.qty);
      const evs = Array.from(w.eventsMap.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      detailRow = `
        <tr style="background:rgba(15,23,42,0.75); border-bottom:1px solid rgba(56,189,248,0.25);">
          <td colspan="9" style="padding:12px 16px;">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:14px;">
              <div>
                <div style="font-size:11px; font-weight:bold; color:#7dd3fc; margin-bottom:6px;">
                  🎪 イベント・販路別の販売履歴（${evs.length}件 / 新しい順）
                </div>
                <div style="max-height:220px; overflow-y:auto; background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.08); border-radius:8px;">
                  <table style="width:100%; border-collapse:collapse; font-size:11px;">
                    <tbody>
                      ${evs.map(e => `
                        <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                          <td style="padding:5px 8px; color:#94a3b8; white-space:nowrap;">${esc(e.date || '-')}</td>
                          <td style="padding:5px 6px;">
                            <span style="font-size:9px; padding:1px 5px; border-radius:4px; font-weight:bold; background:${e.source === 'live' ? 'rgba(16,185,129,0.18)' : 'rgba(56,189,248,0.15)'}; color:${e.source === 'live' ? '#34d399' : '#7dd3fc'};">
                              ${e.source === 'live' ? '現行POS' : '過去'}
                            </span>
                          </td>
                          <td style="padding:5px 8px; color:#e2e8f0; font-weight:600;">${esc(e.eventName)}</td>
                          <td style="padding:5px 8px; text-align:right; color:#38bdf8; font-weight:bold; white-space:nowrap;">${e.qty}個</td>
                          <td style="padding:5px 8px; text-align:right; color:#f8fafc; white-space:nowrap;">${yen(e.sales)}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
              <div>
                <div style="font-size:11px; font-weight:bold; color:#c4b5fd; margin-bottom:6px;">
                  🏷️ 合算に含まれる元の表記（${variants.length}表記）
                </div>
                <div style="max-height:220px; overflow-y:auto; background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.08); border-radius:8px;">
                  <table style="width:100%; border-collapse:collapse; font-size:11px;">
                    <tbody>
                      ${variants.map(v => `
                        <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                          <td style="padding:5px 8px; color:#e2e8f0;">${esc(v.name)}</td>
                          <td style="padding:5px 8px; text-align:right; color:#38bdf8; font-weight:bold; white-space:nowrap;">${v.qty}個</td>
                          <td style="padding:5px 8px; text-align:right; color:#cbd5e1; white-space:nowrap;">${yen(v.sales)}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </td>
        </tr>
      `;
    }

    return `
      <tr onclick="window.__legacyToggleAllWork('${esc(encKey)}')" style="cursor:pointer; border-bottom:1px solid rgba(255,255,255,0.06); background:${isExpanded ? 'rgba(56,189,248,0.08)' : 'transparent'};" onmouseover="if(!${isExpanded})this.style.background='rgba(255,255,255,0.03)'" onmouseout="if(!${isExpanded})this.style.background='transparent'">
        <td style="padding:6px 8px; text-align:center; color:#94a3b8; font-weight:700; width:36px;">${idx + 1}</td>
        <td style="padding:6px 8px; font-weight:700; color:#f8fafc;">
          <span style="color:#64748b; font-size:10px; margin-right:5px;">${isExpanded ? '▼' : '▶'}</span>
          ${esc(w.name)}
          ${filters.allWorkMode === 'merged' && variantCount > 1 ? `<span style="font-size:10px; color:#a78bfa; background:rgba(167,139,250,0.14); padding:1px 5px; border-radius:4px; margin-left:6px;">${variantCount}表記統合</span>` : ''}
        </td>
        <td style="padding:6px 8px; font-size:11px; color:#cbd5e1; white-space:nowrap;">${esc(w.category)}</td>
        <td style="padding:6px 8px; text-align:right; font-weight:800; color:#38bdf8; white-space:nowrap; font-size:13px;">${w.totalQty.toLocaleString()}個</td>
        <td style="padding:6px 8px; text-align:right; font-size:11px; white-space:nowrap;">
          <span style="color:#7dd3fc;">${w.legacyQty}</span>
          <span style="color:#475569;"> / </span>
          <span style="color:#34d399;">${w.liveQty}</span>
        </td>
        <td style="padding:6px 8px; text-align:right; font-weight:700; color:#f8fafc; white-space:nowrap;">${yen(w.totalSales)}</td>
        <td style="padding:6px 8px; text-align:right; color:#cbd5e1; white-space:nowrap;">${yen(avg)}</td>
        <td style="padding:6px 8px; text-align:right; color:#94a3b8; font-size:11px; white-space:nowrap;">${share}%</td>
        <td style="padding:6px 8px; font-size:11px; color:#94a3b8; white-space:nowrap;">${esc(w.firstDate || '-')} 〜 ${esc(w.lastDate || '-')} <span style="color:#64748b;">(${eventCount}販路)</span></td>
      </tr>
      ${detailRow}
    `;
  }).join('');

  const modeBtn = (m, label) => {
    const active = filters.allWorkMode === m;
    return `<button onclick="window.__legacySetFilter('allWorkMode', '${m}')" style="background:${active ? '#8b5cf6' : 'rgba(255,255,255,0.06)'}; color:${active ? '#fff' : '#cbd5e1'}; border:1px solid ${active ? '#a78bfa' : 'var(--border)'}; padding:5px 11px; border-radius:6px; font-size:11px; font-weight:bold; cursor:pointer;">${label}</button>`;
  };

  return `
    <!-- Controls -->
    <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:14px; background:rgba(255,255,255,0.03); border:1px solid var(--border); padding:10px 12px; border-radius:10px;">
      <div style="display:flex; gap:4px; align-items:center;">
        ${modeBtn('merged', '🧩 名寄せ合算')}
        ${modeBtn('raw', '📝 元の表記のまま')}
      </div>
      <select onchange="window.__legacySetFilter('allWorkSource', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:5px 9px; border-radius:6px; font-size:12px;">
        <option value="all" ${filters.allWorkSource === 'all' ? 'selected' : ''}>対象: すべて (過去＋現行POS)</option>
        <option value="live" ${filters.allWorkSource === 'live' ? 'selected' : ''}>対象: 現行POSのみ (2026)</option>
        <option value="legacy" ${filters.allWorkSource === 'legacy' ? 'selected' : ''}>対象: 過去アーカイブのみ</option>
      </select>
      <select onchange="window.__legacySetFilter('allWorkYear', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:5px 9px; border-radius:6px; font-size:12px;">
        <option value="all" ${filters.allWorkYear === 'all' ? 'selected' : ''}>年度: 全期間</option>
        <option value="2022" ${filters.allWorkYear === '2022' ? 'selected' : ''}>2022年</option>
        <option value="2023" ${filters.allWorkYear === '2023' ? 'selected' : ''}>2023年</option>
        <option value="2024" ${filters.allWorkYear === '2024' ? 'selected' : ''}>2024年</option>
        <option value="2025" ${filters.allWorkYear === '2025' ? 'selected' : ''}>2025年</option>
        <option value="2026" ${filters.allWorkYear === '2026' ? 'selected' : ''}>2026年</option>
      </select>
      <select onchange="window.__legacySetFilter('allWorkCat', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:5px 9px; border-radius:6px; font-size:12px;">
        ${allCats.map(c => `<option value="${esc(c)}" ${filters.allWorkCat === c ? 'selected' : ''}>カテゴリ: ${c === 'all' ? 'すべて' : esc(c)}</option>`).join('')}
      </select>
      <select onchange="window.__legacySetFilter('allWorkSort', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:5px 9px; border-radius:6px; font-size:12px;">
        <option value="qty_desc" ${filters.allWorkSort === 'qty_desc' ? 'selected' : ''}>並び順: 販売個数が多い順</option>
        <option value="sales_desc" ${filters.allWorkSort === 'sales_desc' ? 'selected' : ''}>並び順: 売上高が高い順</option>
        <option value="avg_desc" ${filters.allWorkSort === 'avg_desc' ? 'selected' : ''}>並び順: 平均単価が高い順</option>
        <option value="last_desc" ${filters.allWorkSort === 'last_desc' ? 'selected' : ''}>並び順: 最終販売日が新しい順</option>
        <option value="first_asc" ${filters.allWorkSort === 'first_asc' ? 'selected' : ''}>並び順: 初売日が古い順</option>
      </select>
      <input type="text" value="${esc(filters.allWorkSearch)}" oninput="window.__legacySetFilter('allWorkSearch', this.value)" placeholder="🔍 作品名で検索..." style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:5px 10px; border-radius:6px; font-size:12px; min-width:160px;">
    </div>

    <!-- Mini KPI Strip -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:10px; margin-bottom:16px;">
      <div style="background:rgba(56,189,248,0.07); border:1px solid rgba(56,189,248,0.25); border-radius:10px; padding:11px 14px;">
        <div style="font-size:11px; color:#7dd3fc;">🗿 絞り込み累計 販売個数</div>
        <div style="font-size:22px; font-weight:800; color:#f8fafc; margin-top:2px;">${sumQty.toLocaleString()} <span style="font-size:12px; font-weight:normal;">個</span></div>
        <div style="font-size:11px; color:#94a3b8;">過去 ${sumLegacyQty.toLocaleString()}個 ＋ 現行POS ${sumLiveQty.toLocaleString()}個</div>
      </div>
      <div style="background:rgba(52,211,153,0.07); border:1px solid rgba(52,211,153,0.25); border-radius:10px; padding:11px 14px;">
        <div style="font-size:11px; color:#6ee7b7;">💰 絞り込み累計 売上高</div>
        <div style="font-size:22px; font-weight:800; color:#f8fafc; margin-top:2px;">${yen(sumSales)}</div>
        <div style="font-size:11px; color:#94a3b8;">平均単価 ${sumQty ? yen(sumSales / sumQty) : '-'} ／ ${works.length}作品</div>
      </div>
      <div style="background:rgba(251,191,36,0.07); border:1px solid rgba(251,191,36,0.28); border-radius:10px; padding:11px 14px;">
        <div style="font-size:11px; color:#fcd34d;">👑 最多販売作品（現在の絞込）</div>
        <div style="font-size:15px; font-weight:800; color:#fef08a; margin-top:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${topWork ? esc(topWork.name) : ''}">${topWork ? esc(topWork.name) : '-'}</div>
        <div style="font-size:11px; color:#cbd5e1;">${topWork ? `${topWork.totalQty.toLocaleString()}個 (${yen(topWork.totalSales)})` : '-'}</div>
      </div>
    </div>

    <!-- Charts: TOP 15 + Category Share -->
    <div style="display:grid; grid-template-columns:minmax(0, 1.55fr) minmax(260px, 1fr); gap:14px; margin-bottom:16px;">
      <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border); border-radius:12px; padding:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <h3 style="margin:0; font-size:14px;">🏆 累計販売ランキング TOP 15</h3>
          <div style="font-size:11px; color:#94a3b8; display:flex; gap:10px; align-items:center;">
            <span><span style="display:inline-block; width:9px; height:9px; border-radius:2px; background:#38bdf8; margin-right:3px;"></span>過去アーカイブ</span>
            <span><span style="display:inline-block; width:9px; height:9px; border-radius:2px; background:#34d399; margin-right:3px;"></span>現行POS(2026)</span>
          </div>
        </div>
        ${top15Html || '<div style="padding:20px; text-align:center; color:#64748b;">データがありません</div>'}
      </div>

      <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border); border-radius:12px; padding:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h3 style="margin:0; font-size:14px;">🗿 カテゴリ別 販売個数</h3>
          ${filters.allWorkCat !== 'all' ? `<button onclick="window.__legacySetFilter('allWorkCat', 'all')" style="background:rgba(255,255,255,0.08); border:1px solid var(--border); color:#e2e8f0; padding:2px 7px; border-radius:5px; font-size:10px; cursor:pointer;">絞込解除</button>` : ''}
        </div>
        ${catHtml || '<div style="padding:20px; text-align:center; color:#64748b;">データがありません</div>'}
      </div>
    </div>

    <!-- Full Works Table -->
    <div style="font-size:11px; color:#94a3b8; margin-bottom:6px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
      <span>💡 作品行をクリックすると「イベント・販路別の販売履歴」と「合算された元の表記」を展開して確認できます。</span>
      <span>表示中: ${works.length}作品 ／ 合計 ${sumQty.toLocaleString()}個 (${yen(sumSales)})</span>
    </div>
    <div style="overflow-x:auto; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:10px;">
      <table style="width:100%; border-collapse:collapse; font-size:12px; line-height:1.35;">
        <thead>
          <tr style="background:rgba(255,255,255,0.06); color:#94a3b8; font-size:11px; text-align:left;">
            <th style="padding:7px 8px; text-align:center;">順位</th>
            <th style="padding:7px 8px;">作品名</th>
            <th style="padding:7px 8px;">カテゴリ</th>
            <th style="padding:7px 8px; text-align:right;">累計個数</th>
            <th style="padding:7px 8px; text-align:right;" title="過去アーカイブ / 現行POS(2026)">内訳(過/現)</th>
            <th style="padding:7px 8px; text-align:right;">累計売上</th>
            <th style="padding:7px 8px; text-align:right;">平均単価</th>
            <th style="padding:7px 8px; text-align:right;">構成比</th>
            <th style="padding:7px 8px;">販売期間</th>
          </tr>
        </thead>
        <tbody>${tableRows || '<tr><td colspan="9" style="padding:20px; text-align:center; color:#64748b;">一致する作品がありません</td></tr>'}</tbody>
      </table>
    </div>
  `;
}

async function loadArchiveData(ctx, forceReload = false) {
  if (archiveData && !forceReload) return archiveData;

  if (!ctx?.auth?.currentUser) {
    throw new Error('AUTH_REQUIRED');
  }

  // 1. Use authenticated Firestore live cache if already loaded by pos.html
  if (window.legacyArchiveCache && !forceReload) {
    archiveData = window.legacyArchiveCache;
    loadedSource = 'firestore';
    return archiveData;
  }

  // 2. Read strictly from private Firestore (settings/legacy_sales_archive) — NEVER from public static JSON
  if (ctx?.db && ctx?.doc && ctx?.getDoc) {
    const snap = await ctx.getDoc(ctx.doc(ctx.db, 'settings', FIRESTORE_DOC_ID));
    if (snap.exists()) {
      const d = snap.data();
      if (d && d.payloadJson) {
        archiveData = JSON.parse(d.payloadJson);
        window.legacyArchiveCache = archiveData;
        loadedSource = 'firestore';
        return archiveData;
      }
    }
    archiveData = null;
    loadedSource = 'empty';
    return null;
  }

  throw new Error('Firebase接続が初期化されていません');
}

async function uploadLocalJsonToFirestore(file) {
  if (!file) return;
  if (!firebaseCtx?.db || !firebaseCtx?.doc || !firebaseCtx?.setDoc) {
    alert('Firebase接続が初期化されていません。');
    return;
  }
  if (!firebaseCtx.auth?.currentUser) {
    alert('Firestoreへ保存するには管理者Googleアカウントでログインしてください。');
    return;
  }
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || !parsed.summary || !Array.isArray(parsed.sales)) {
      alert('❌ 選択されたファイルは有効な legacy_sales_archive.json ではありません。');
      return;
    }
    const compactJson = JSON.stringify(parsed);
    const byteSize = new Blob([compactJson]).size;
    if (byteSize > 1020000) {
      alert(`❌ ファイルサイズ (${Math.round(byteSize / 1024)}KB) がFirestoreの上限(1MB)を超えています。`);
      return;
    }
    const ref = firebaseCtx.doc(firebaseCtx.db, 'settings', FIRESTORE_DOC_ID);
    await firebaseCtx.setDoc(ref, {
      schemaVersion: parsed.schemaVersion || 1,
      source: parsed.source || 'toukatsu_2022_2026',
      sourceSpreadsheetId: parsed.sourceSpreadsheetId || '',
      sourceSpreadsheetUrl: parsed.sourceSpreadsheetUrl || '',
      generatedAt: parsed.generatedAt || new Date().toISOString(),
      syncedAt: new Date().toISOString(),
      totalSales: parsed.summary.totalSales,
      totalQty: parsed.summary.totalQty,
      eventCount: parsed.summary.eventCount,
      workCount: parsed.summary.workCount,
      periodStart: parsed.summary.periodStart,
      periodEnd: parsed.summary.periodEnd,
      payloadJson: compactJson,
    });
    archiveData = parsed;
    window.legacyArchiveCache = parsed;
    loadedSource = 'firestore';
    alert(`✅ 非公開Firestore (settings/legacy_sales_archive) に安全に保存しました！\n（${Math.round(byteSize / 1024)}KB / 管理者ログイン時のみ閲覧可能）`);
    renderLegacyArchive();
    if (typeof window.renderExhibitions === 'function') window.renderExhibitions();
  } catch (err) {
    console.error('[LegacyArchive] Upload failed:', err);
    if (String(err.code || err.message).includes('permission-denied')) {
      alert('🔒 権限エラー：Firestoreの書き込み権限がある管理者アカウントでログインしてください。');
    } else {
      alert('❌ アップロードに失敗しました: ' + err.message);
    }
  }
}

async function syncArchiveToFirestore() {
  if (!firebaseCtx?.db || !firebaseCtx?.doc || !firebaseCtx?.setDoc) {
    alert('Firebase接続が初期化されていません。');
    return;
  }
  if (!firebaseCtx.auth?.currentUser) {
    alert('Firestoreへ保存するにはGoogleアカウントでログインしてください。');
    return;
  }
  if (!archiveData) return;

  const btn = document.getElementById('legacy-sync-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '☁️ 保存中...';
  }

  try {
    const ref = firebaseCtx.doc(firebaseCtx.db, 'settings', FIRESTORE_DOC_ID);
    await firebaseCtx.setDoc(ref, {
      schemaVersion: archiveData.schemaVersion || 1,
      source: archiveData.source || 'toukatsu_2022_2024',
      sourceSpreadsheetId: archiveData.sourceSpreadsheetId || '',
      sourceSpreadsheetUrl: archiveData.sourceSpreadsheetUrl || '',
      generatedAt: archiveData.generatedAt || new Date().toISOString(),
      syncedAt: new Date().toISOString(),
      totalSales: archiveData.summary.totalSales,
      totalQty: archiveData.summary.totalQty,
      eventCount: archiveData.summary.eventCount,
      workCount: archiveData.summary.workCount,
      periodStart: archiveData.summary.periodStart,
      periodEnd: archiveData.summary.periodEnd,
      payloadJson: JSON.stringify(archiveData),
    });
    loadedSource = 'firestore';
    alert('✅ 過去アーカイブをFirestore (settings/legacy_sales_archive) に安全に保存しました！\n既存のレジ・在庫・お品書き・現行イベントデータには一切影響ありません。');
    renderLegacyArchive();
  } catch (err) {
    console.error('[LegacyArchive] Firestore sync failed:', err);
    alert('❌ Firestoreへの保存に失敗しました: ' + err.message);
    if (btn) {
      btn.disabled = false;
      btn.textContent = '☁️ Firestoreに保存（初回同期）';
    }
  }
}

function detectEventSeries(name) {
  const s = String(name || '');
  if (/デザインフェスタ|デザフェス|design\s*festa/i.test(s)) return 'デザインフェスタ';
  if (/クリエーターズマーケット|クリマ|creators\s*market/i.test(s)) return 'クリエーターズマーケット';
  if (/金沢ハンドメイドマルシェ/i.test(s)) return '金沢ハンドメイドマルシェ';
  if (/東京ハンドメイドマルシェ/i.test(s)) return '東京ハンドメイドマルシェ';
  if (/ヨコハマハンドメイドマルシェ|横浜ハンドメイド/i.test(s)) return 'ヨコハマハンドメイドマルシェ';
  return '';
}

function getLiveEventsList() {
  const cache = window.exhibitionSalesCache || {};
  const allEvs = (window.getAllEvents && firebaseCtx?.eventConfigData)
    ? window.getAllEvents(firebaseCtx.eventConfigData)
    : {};
  const plans = window.exhibitionPlansData || {};
  const list = [];
  Object.entries(cache).forEach(([k, v]) => {
    if (!v || k.startsWith('legacy_')) return;
    const sales = Number(v.totalSales || 0);
    const qty = Number(v.totalQty || 0);
    if (sales <= 0 && qty <= 0) return;
    const label = allEvs[k]?.label || plans[k]?.name || k;
    const date = allEvs[k]?.date || plans[k]?.date || '';
    list.push({
      eventKey: k,
      name: label,
      series: detectEventSeries(label),
      startDate: date,
      salesTotal: sales,
      salesQty: qty,
      source: '現行POS',
    });
  });
  return list;
}

function renderSeriesComparisonBlock(data) {
  const targetSeries = ['デザインフェスタ', 'クリエーターズマーケット', '金沢ハンドメイドマルシェ', '東京ハンドメイドマルシェ', 'ヨコハマハンドメイドマルシェ'];
  const liveList = getLiveEventsList();

  const cards = targetSeries.map(seriesName => {
    const legRows = data.events
      .filter(e => (e.series || detectEventSeries(e.name)) === seriesName)
      .map(e => ({ name: e.name, date: e.startDate || '', sales: e.salesTotal, qty: e.salesQty, source: '過去' }));
    const curRows = liveList
      .filter(e => e.series === seriesName)
      .map(e => ({ name: e.name, date: e.startDate || '', sales: e.salesTotal, qty: e.salesQty, source: '現行POS' }));

    const combined = [...legRows, ...curRows].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    if (combined.length === 0) return '';
    const maxS = Math.max(...combined.map(r => r.sales), 1);

    const rowsHtml = combined.map(r => {
      const avg = r.qty ? Math.round(r.sales / r.qty) : 0;
      const w = Math.max(4, Math.round(r.sales / maxS * 100));
      const badge = r.source === '現行POS'
        ? `<span style="background:rgba(52,211,153,0.2); color:#34d399; padding:1px 6px; border-radius:4px; font-size:10px; font-weight:bold;">現行POS</span>`
        : `<span style="background:rgba(56,189,248,0.15); color:#7dd3fc; padding:1px 6px; border-radius:4px; font-size:10px;">過去</span>`;
      const barCol = r.source === '現行POS' ? '#34d399' : '#38bdf8';
      return `
        <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
          <td style="padding:7px 8px; white-space:nowrap;">${badge}</td>
          <td style="padding:7px 8px; font-weight:600;">${esc(r.name)}</td>
          <td style="padding:7px 8px; font-size:11px; color:#94a3b8; white-space:nowrap;">${esc(r.date || '-')}</td>
          <td style="padding:7px 8px; text-align:right; font-weight:bold;">${yen(r.sales)}</td>
          <td style="padding:7px 8px; text-align:right; font-size:12px;">${r.qty}点</td>
          <td style="padding:7px 8px; text-align:right; font-size:12px; color:#cbd5e1;">${yen(avg)}</td>
          <td style="padding:7px 8px; width:26%;">
            <div style="background:rgba(255,255,255,0.06); border-radius:4px; height:9px; overflow:hidden;">
              <div style="width:${w}%; height:100%; background:${barCol}; border-radius:4px;"></div>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <div style="background:rgba(255,255,255,0.025); border:1px solid var(--border); border-radius:10px; padding:14px;">
        <div style="font-weight:bold; font-size:14px; margin-bottom:8px; color:#f8fafc;">🎪 ${esc(seriesName)}（${combined.length}回）</div>
        <table style="width:100%; border-collapse:collapse; font-size:12px;">
          <thead>
            <tr style="color:#94a3b8; font-size:11px; text-align:left;">
              <th style="padding:5px 8px;">区分</th>
              <th style="padding:5px 8px;">開催回（正式名称）</th>
              <th style="padding:5px 8px;">開催日</th>
              <th style="padding:5px 8px; text-align:right;">売上</th>
              <th style="padding:5px 8px; text-align:right;">点数</th>
              <th style="padding:5px 8px; text-align:right;">単価</th>
              <th style="padding:5px 8px;">推移</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }).filter(Boolean).join('');

  return `
    <div style="margin-top:16px;">
      <h3 style="margin:0 0 10px 0; font-size:15px;">📈 イベントシリーズ別 開催回推移（過去アーカイブ ＋ 現行POS 横断比較）</h3>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(460px, 1fr)); gap:14px;">
        ${cards}
      </div>
    </div>
  `;
}

function renderSummaryTab(data) {
  const { sales, events, works } = data;
  const totalSales = data.summary.totalSales;
  const bizList = Array.isArray(data.otherBusinessSales) ? data.otherBusinessSales : [];
  const bizTotal = bizList.reduce((acc, b) => acc + Number(b.amount || 0), 0);

  // Yearly (Full combined: Legacy Archive + Live POS + Other Business)
  const byYear = {};
  const ensureY = (y) => {
    if (!byYear[y]) byYear[y] = { legacySales: 0, liveSales: 0, bizSales: 0, qty: 0, sales: 0 };
  };
  sales.forEach(s => {
    const y = String(s.year || '不明');
    ensureY(y);
    byYear[y].legacySales += s.amount;
    byYear[y].sales += s.amount;
    byYear[y].qty += s.qty;
  });
  const liveCache = window.exhibitionSalesCache || {};
  const liveSeen = new Set();
  Object.entries(liveCache).forEach(([k, v]) => {
    if (!v || k.startsWith('legacy_') || k === 'designfesta_63' || k === 'designfesta63') return;
    if (liveSeen.has(k)) return;
    liveSeen.add(k);
    const amt = Number(v.totalSales || 0);
    const q = Number(v.totalQty || 0);
    if (amt <= 0 && q <= 0) return;
    const ov = LIVE_EVENT_OVERRIDES[k];
    const dStr = ov ? ov.date : '';
    const y = dStr ? dStr.slice(0, 4) : '2026';
    ensureY(y);
    byYear[y].liveSales += amt;
    byYear[y].sales += amt;
    byYear[y].qty += q;
  });
  bizList.forEach(b => {
    const y = String(b.year || (b.date ? b.date.slice(0, 4) : '不明'));
    ensureY(y);
    const amt = Number(b.amount || 0);
    byYear[y].bizSales += amt;
    byYear[y].sales += amt;
  });
  const allGrandSales = Object.values(byYear).reduce((acc, v) => acc + v.sales, 0);

  // Channel type (Legacy + Live POS + Business)
  const byType = {};
  sales.forEach(s => {
    const t = s.typeLabel || 'その他';
    if (!byType[t]) byType[t] = { sales: 0, qty: 0 };
    byType[t].sales += s.amount;
    byType[t].qty += s.qty;
  });
  const liveTotals = getLivePosTotals();
  if (liveTotals.totalSales > 0) {
    if (!byType['対面イベント']) byType['対面イベント'] = { sales: 0, qty: 0 };
    byType['対面イベント'].sales += liveTotals.totalSales;
    byType['対面イベント'].qty += liveTotals.totalQty;
  }
  if (bizTotal > 0) {
    byType['法人・業務委託（作品外）'] = { sales: bizTotal, qty: 0 };
  }

  // Category (Moai archive works)
  const byCat = {};
  sales.forEach(s => {
    const c = s.category || 'その他';
    if (!byCat[c]) byCat[c] = { sales: 0, qty: 0 };
    byCat[c].sales += s.amount;
    byCat[c].qty += s.qty;
  });

  const barRow = (label, amt, qty, maxAmt, color = '#38bdf8', denom = totalSales) => {
    const pct = denom ? (amt / denom * 100).toFixed(1) : '0.0';
    const width = maxAmt ? Math.max(2, Math.round(amt / maxAmt * 100)) : 0;
    const avg = qty ? Math.round(amt / qty) : 0;
    return `
      <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
        <td style="padding:8px 10px; font-weight:600; white-space:nowrap;">${esc(label)}</td>
        <td style="padding:8px 10px; text-align:right; font-weight:bold; color:#f8fafc; white-space:nowrap;">${yen(amt)}</td>
        <td style="padding:8px 10px; text-align:right; color:#94a3b8; font-size:12px;">${pct}%</td>
        <td style="padding:8px 10px; text-align:right; white-space:nowrap;">${qty ? qty.toLocaleString() + '点' : '-'}</td>
        <td style="padding:8px 10px; text-align:right; color:#cbd5e1; white-space:nowrap;">${qty ? yen(avg) : '-'}</td>
        <td style="padding:8px 10px; width:28%;">
          <div style="background:rgba(255,255,255,0.06); border-radius:4px; height:10px; overflow:hidden;">
            <div style="width:${width}%; height:100%; background:${color}; border-radius:4px;"></div>
          </div>
        </td>
      </tr>
    `;
  };

  const yearEntries = Object.entries(byYear).sort((a, b) => a[0].localeCompare(b[0]));
  const maxYear = Math.max(...yearEntries.map(e => e[1].sales), 1);

  const yearRowsHtml = yearEntries.map(([y, v], idx) => {
    const pct = allGrandSales ? (v.sales / allGrandSales * 100).toFixed(1) : '0.0';
    const legW = Math.round(v.legacySales / maxYear * 100);
    const liveW = Math.round(v.liveSales / maxYear * 100);
    const bizW = Math.round(v.bizSales / maxYear * 100);
    const moaiSales = v.legacySales + v.liveSales;
    const avg = v.qty ? Math.round(moaiSales / v.qty) : 0;

    let yoyBadge = '';
    if (idx > 0) {
      const prev = yearEntries[idx - 1][1].sales;
      if (prev > 0) {
        const diffPct = Math.round(((v.sales - prev) / prev) * 100);
        const isUp = diffPct >= 0;
        const c = isUp ? '#34d399' : '#f87171';
        yoyBadge = `<span style="margin-left:6px; font-size:10px; font-weight:700; color:${c};">${isUp ? '+' : ''}${diffPct}%</span>`;
      }
    }

    const parts = [];
    if (v.liveSales > 0) parts.push(`現行POS ${yen(v.liveSales)}`);
    if (v.legacySales > 0 && (v.liveSales > 0 || v.bizSales > 0)) parts.push(`過去/EC ${yen(v.legacySales)}`);
    if (v.bizSales > 0) parts.push(`法人業務 ${yen(v.bizSales)}`);
    const subNote = parts.length > 0 ? `<div style="font-size:10px; color:#94a3b8; font-weight:normal; margin-top:2px;">${parts.join(' ＋ ')}</div>` : '';

    return `
      <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
        <td style="padding:8px 10px; font-weight:700; white-space:nowrap;">${esc(y)}年${yoyBadge}${subNote}</td>
        <td style="padding:8px 10px; text-align:right; font-weight:800; color:#f8fafc; white-space:nowrap;">${yen(v.sales)}</td>
        <td style="padding:8px 10px; text-align:right; color:#94a3b8; font-size:12px;">${pct}%</td>
        <td style="padding:8px 10px; text-align:right; white-space:nowrap;">${v.qty.toLocaleString()}点</td>
        <td style="padding:8px 10px; text-align:right; color:#cbd5e1; white-space:nowrap;">${v.qty ? yen(avg) : '-'}</td>
        <td style="padding:8px 10px; width:26%;">
          <div style="background:rgba(255,255,255,0.06); border-radius:4px; height:10px; overflow:hidden; display:flex;">
            ${legW > 0 ? `<div style="width:${legW}%; height:100%; background:#38bdf8;" title="過去アーカイブ/EC: ${yen(v.legacySales)}"></div>` : ''}
            ${liveW > 0 ? `<div style="width:${liveW}%; height:100%; background:#34d399;" title="現行POS: ${yen(v.liveSales)}"></div>` : ''}
            ${bizW > 0 ? `<div style="width:${bizW}%; height:100%; background:#f59e0b;" title="法人・業務委託: ${yen(v.bizSales)}"></div>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');

  const typeEntries = Object.entries(byType).sort((a, b) => b[1].sales - a[1].sales);
  const maxType = Math.max(...typeEntries.map(e => e[1].sales), 1);

  const catEntries = Object.entries(byCat).sort((a, b) => b[1].sales - a[1].sales);
  const maxCat = Math.max(...catEntries.map(e => e[1].sales), 1);

  const tableHead = `
    <thead>
      <tr style="background:rgba(255,255,255,0.05); color:#94a3b8; font-size:11px; text-align:left;">
        <th style="padding:8px 10px;">区分</th>
        <th style="padding:8px 10px; text-align:right;">売上高</th>
        <th style="padding:8px 10px; text-align:right;">構成比</th>
        <th style="padding:8px 10px; text-align:right;">点数</th>
        <th style="padding:8px 10px; text-align:right;">平均単価</th>
        <th style="padding:8px 10px;">割合</th>
      </tr>
    </thead>
  `;

  const bizSectionHtml = bizList.length > 0 ? `
    <div style="background:rgba(245,158,11,0.06); border:1px solid rgba(245,158,11,0.3); border-radius:12px; padding:16px; margin-top:16px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <h3 style="margin:0; font-size:15px; color:#fcd34d;">💼 法人・業務委託 売上履歴（モアイ作品外）</h3>
        <span style="font-size:11px; color:#fde68a; background:rgba(245,158,11,0.15); padding:3px 9px; border-radius:999px;">
          合計 ${yen(bizTotal)}（${bizList.length}件）※モアイ作品数・ランキング・3Dモニュメントには非計上
        </span>
      </div>
      <div style="overflow-x:auto;">
        <table style="width:100%; border-collapse:collapse; font-size:12px;">
          <thead>
            <tr style="background:rgba(255,255,255,0.05); color:#94a3b8; font-size:11px; text-align:left;">
              <th style="padding:7px 10px;">請求日</th>
              <th style="padding:7px 10px;">取引先</th>
              <th style="padding:7px 10px;">内容</th>
              <th style="padding:7px 10px; text-align:right;">税抜</th>
              <th style="padding:7px 10px; text-align:right;">消費税</th>
              <th style="padding:7px 10px; text-align:right;">請求金額(税込)</th>
              <th style="padding:7px 10px;">備考</th>
            </tr>
          </thead>
          <tbody>
            ${bizList.map(b => `
              <tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
                <td style="padding:7px 10px; white-space:nowrap; color:#cbd5e1;">${esc(b.date)}</td>
                <td style="padding:7px 10px; font-weight:700; color:#fef3c7; white-space:nowrap;">${esc(b.client)}</td>
                <td style="padding:7px 10px; color:#f8fafc;">${esc(b.title)}</td>
                <td style="padding:7px 10px; text-align:right; color:#cbd5e1; white-space:nowrap;">${yen(b.subtotal)}</td>
                <td style="padding:7px 10px; text-align:right; color:#94a3b8; white-space:nowrap;">${yen(b.tax)}</td>
                <td style="padding:7px 10px; text-align:right; font-weight:800; color:#fbbf24; white-space:nowrap;">${yen(b.amount)}</td>
                <td style="padding:7px 10px; font-size:11px; color:#94a3b8;">${esc(b.note || '-')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  ` : '';

  return `
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(400px, 1fr)); gap:16px;">
      <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border); border-radius:12px; padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
          <h3 style="margin:0; font-size:15px;">📅 年度別売上推移（全事業合算）</h3>
          <div style="font-size:10px; color:#94a3b8; display:flex; gap:8px;">
            <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#38bdf8;margin-right:3px;"></span>過去/EC</span>
            <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#34d399;margin-right:3px;"></span>現行POS</span>
            <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#f59e0b;margin-right:3px;"></span>法人業務</span>
          </div>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:13px;">
          ${tableHead}
          <tbody>${yearRowsHtml}</tbody>
        </table>
      </div>

      <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border); border-radius:12px; padding:16px;">
        <h3 style="margin:0 0 12px 0; font-size:15px;">🛍️ 販路形態別サマリー（全事業合算）</h3>
        <table style="width:100%; border-collapse:collapse; font-size:13px;">
          ${tableHead}
          <tbody>${typeEntries.map(([t, v]) => barRow(t, v.sales, v.qty, maxType, t.includes('法人') ? '#f59e0b' : '#a78bfa', allGrandSales)).join('')}</tbody>
        </table>
      </div>
    </div>

    ${bizSectionHtml}

    <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border); border-radius:12px; padding:16px; margin-top:16px;">
      <h3 style="margin:0 0 12px 0; font-size:15px;">🗿 カテゴリ別売上サマリー（過去アーカイブ・モアイ作品）</h3>
      <table style="width:100%; border-collapse:collapse; font-size:13px;">
        ${tableHead}
        <tbody>${catEntries.map(([c, v]) => barRow(c, v.sales, v.qty, maxCat, '#34d399', totalSales)).join('')}</tbody>
      </table>
    </div>

    ${renderSeriesComparisonBlock(data)}
  `;
}

function renderEventsTab(data) {
  const years = ['all', '2022', '2023', '2024', '2025', '2026', '複数年'];
  const types = ['all', '対面イベント', 'EC・フリマ', '委託販売', '直接・ゲスト', 'オーダー'];

  const filtered = data.events.filter(ev => {
    if (filters.eventYear !== 'all' && ev.year !== filters.eventYear) return false;
    if (filters.eventType !== 'all' && ev.typeLabel !== filters.eventType) return false;
    return true;
  }).sort((a, b) => b.salesTotal - a.salesTotal);

  const rows = filtered.map(ev => {
    const avg = ev.salesQty ? Math.round(ev.salesTotal / ev.salesQty) : 0;
    const perDay = ev.days ? Math.round(ev.salesTotal / ev.days) : null;
    const rate = ev.targetSales ? Math.round(ev.salesTotal / ev.targetSales * 100) + '%' : '-';
    const rateColor = ev.targetSales && ev.salesTotal >= ev.targetSales ? '#34d399' : '#fbbf24';
    return `
      <tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
        <td style="padding:7px 8px; font-size:11px; color:#94a3b8; white-space:nowrap;">${esc(ev.startDate || '-')}</td>
        <td style="padding:7px 8px;"><span style="background:rgba(56,189,248,0.15); color:#7dd3fc; padding:2px 6px; border-radius:4px; font-size:10px; white-space:nowrap;">${esc(ev.typeLabel)}</span></td>
        <td style="padding:7px 8px; font-weight:600;">${esc(ev.name)}</td>
        <td style="padding:7px 8px; text-align:center; font-size:11px; color:#e2e8f0; white-space:nowrap;">${ev.days ? ev.days + '日' : '-'}</td>
        <td style="padding:7px 8px; font-size:11px; color:#cbd5e1; white-space:nowrap;">${esc(ev.area)}</td>
        <td style="padding:7px 8px; text-align:right; font-weight:bold; color:#f8fafc; white-space:nowrap;">${yen(ev.salesTotal)}</td>
        <td style="padding:7px 8px; text-align:right; color:#fcd34d; font-size:11px; white-space:nowrap;">${perDay ? yen(perDay) + '/日' : '-'}</td>
        <td style="padding:7px 8px; text-align:right; color:#94a3b8; white-space:nowrap;">${ev.targetSales ? yen(ev.targetSales) : '-'}</td>
        <td style="padding:7px 8px; text-align:right; font-weight:600; color:${ev.targetSales ? rateColor : '#64748b'}; white-space:nowrap;">${rate}</td>
        <td style="padding:7px 8px; text-align:right; white-space:nowrap;">${ev.salesQty}点</td>
        <td style="padding:7px 8px; text-align:right; white-space:nowrap;">${yen(avg)}</td>
        <td style="padding:7px 8px; text-align:center; white-space:nowrap;">
          <button onclick="window.__legacyJumpToEvent('${esc(ev.eventKey)}')" style="background:rgba(255,255,255,0.08); border:1px solid var(--border); color:#e2e8f0; padding:3px 8px; border-radius:6px; font-size:11px; cursor:pointer;">明細</button>
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:12px;">
      <select onchange="window.__legacySetFilter('eventYear', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:6px 10px; border-radius:6px; font-size:12px;">
        ${years.map(y => `<option value="${y}" ${filters.eventYear === y ? 'selected' : ''}>年度: ${y === 'all' ? 'すべて' : y}</option>`).join('')}
      </select>
      <select onchange="window.__legacySetFilter('eventType', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:6px 10px; border-radius:6px; font-size:12px;">
        ${types.map(t => `<option value="${t}" ${filters.eventType === t ? 'selected' : ''}>形態: ${t === 'all' ? 'すべて' : t}</option>`).join('')}
      </select>
      <span style="font-size:12px; color:#94a3b8; margin-left:auto;">表示中: ${filtered.length}件 / 合計 ${yen(filtered.reduce((a, b) => a + b.salesTotal, 0))}</span>
    </div>
    <div style="overflow-x:auto; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:12px;">
      <table style="width:100%; border-collapse:collapse; font-size:13px;">
        <thead>
          <tr style="background:rgba(255,255,255,0.06); color:#94a3b8; font-size:11px; text-align:left;">
            <th style="padding:8px 8px;">開催・開始日</th>
            <th style="padding:8px 8px;">形態</th>
            <th style="padding:8px 8px;">イベント・販路名</th>
            <th style="padding:8px 8px; text-align:center;">日数</th>
            <th style="padding:8px 8px;">エリア</th>
            <th style="padding:8px 8px; text-align:right;">実績売上</th>
            <th style="padding:8px 8px; text-align:right;">日商</th>
            <th style="padding:8px 8px; text-align:right;">目標売上</th>
            <th style="padding:8px 8px; text-align:right;">達成率</th>
            <th style="padding:8px 8px; text-align:right;">点数</th>
            <th style="padding:8px 8px; text-align:right;">平均単価</th>
            <th style="padding:8px 8px; text-align:center;">操作</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderWorksTab(data) {
  const cats = ['all', ...Array.from(new Set(data.works.map(w => w.category)))];
  const q = filters.workSearch.trim().toLowerCase();

  const filtered = data.works.filter(w => {
    if (filters.workCat !== 'all' && w.category !== filters.workCat) return false;
    if (q && !(w.name.toLowerCase().includes(q) || (w.tempName || '').toLowerCase().includes(q) || (w.note || '').toLowerCase().includes(q))) return false;
    return true;
  });

  filtered.sort((a, b) => {
    if (filters.workSort === 'sales_desc') return b.salesTotal - a.salesTotal || b.salesQty - a.salesQty;
    if (filters.workSort === 'qty_desc') return b.salesQty - a.salesQty || b.salesTotal - a.salesTotal;
    if (filters.workSort === 'date_asc') return (a.effectiveDate || '9999').localeCompare(b.effectiveDate || '9999');
    if (filters.workSort === 'date_desc') return (b.effectiveDate || '0000').localeCompare(a.effectiveDate || '0000');
    return 0;
  });

  const rows = filtered.map(w => {
    const avg = w.salesQty ? Math.round(w.salesTotal / w.salesQty) : 0;
    const dateBadge = w.regDate
      ? `<span style="color:#34d399; font-weight:600;">${esc(w.regDate)}</span> <span style="font-size:10px; color:#64748b;">(登録)</span>`
      : (w.firstSaleDate
        ? `<span style="color:#38bdf8;">${esc(w.firstSaleDate)}</span> <span style="font-size:10px; color:#64748b;">(初売)</span>`
        : `<span style="color:#64748b;">-</span>`);

    const stColor = w.status === '継続' ? '#34d399' : (w.status === '停止' || w.status === '中断' ? '#f87171' : '#fbbf24');
    return `
      <tr style="border-bottom:1px solid rgba(255,255,255,0.06); height:auto;">
        <td style="padding:5px 8px; font-weight:600; line-height:1.3; vertical-align:middle;">
          <span>${esc(w.name)}</span>
          ${w.tempName ? `<span style="font-size:10px; color:#94a3b8; margin-left:6px;">(${esc(w.tempName)})</span>` : ''}
        </td>
        <td style="padding:5px 8px; font-size:11px; color:#cbd5e1; white-space:nowrap; vertical-align:middle;">${esc(w.category)}</td>
        <td style="padding:5px 8px; font-size:11px; white-space:nowrap; vertical-align:middle;">${dateBadge}</td>
        <td style="padding:5px 8px; font-size:11px; color:#94a3b8; white-space:nowrap; vertical-align:middle;">${esc(w.lastSaleDate || '-')}</td>
        <td style="padding:5px 8px; text-align:right; font-weight:bold; color:#f8fafc; white-space:nowrap; vertical-align:middle;">${yen(w.salesTotal)}</td>
        <td style="padding:5px 8px; text-align:right; white-space:nowrap; vertical-align:middle;">${w.salesQty}点</td>
        <td style="padding:5px 8px; text-align:right; color:#cbd5e1; white-space:nowrap; vertical-align:middle;">${w.salesQty ? yen(avg) : '-'}</td>
        <td style="padding:5px 8px; font-size:11px; white-space:nowrap; color:${stColor}; vertical-align:middle;">${esc(w.status)}</td>
        <td style="padding:5px 8px; font-size:11px; color:#94a3b8; max-width:190px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; vertical-align:middle;" title="${esc(w.note)}">${esc(w.note || '-')}</td>
      </tr>
    `;
  }).join('');

  return `
    <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
      <input type="text" value="${esc(filters.workSearch)}" oninput="window.__legacySetFilter('workSearch', this.value)" placeholder="🔍 作品名・メモで検索..." style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:5px 10px; border-radius:6px; font-size:12px; min-width:190px;">
      <select onchange="window.__legacySetFilter('workCat', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:5px 10px; border-radius:6px; font-size:12px;">
        ${cats.map(c => `<option value="${esc(c)}" ${filters.workCat === c ? 'selected' : ''}>カテゴリ: ${c === 'all' ? 'すべて' : esc(c)}</option>`).join('')}
      </select>
      <select onchange="window.__legacySetFilter('workSort', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:5px 10px; border-radius:6px; font-size:12px;">
        <option value="sales_desc" ${filters.workSort === 'sales_desc' ? 'selected' : ''}>並び順: 売上高が高い順</option>
        <option value="qty_desc" ${filters.workSort === 'qty_desc' ? 'selected' : ''}>並び順: 販売点数が多い順</option>
        <option value="date_asc" ${filters.workSort === 'date_asc' ? 'selected' : ''}>並び順: 登録日・初売日が古い順</option>
        <option value="date_desc" ${filters.workSort === 'date_desc' ? 'selected' : ''}>並び順: 登録日・初売日が新しい順</option>
      </select>
      <span style="font-size:12px; color:#94a3b8; margin-left:auto;">表示中: ${filtered.length}作品 / 合計 ${yen(filtered.reduce((a, b) => a + b.salesTotal, 0))}</span>
    </div>
    <div style="overflow-x:auto; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:10px;">
      <table style="width:100%; border-collapse:collapse; font-size:12px; line-height:1.3;">
        <thead>
          <tr style="background:rgba(255,255,255,0.06); color:#94a3b8; font-size:11px; text-align:left;">
            <th style="padding:7px 8px;">作品名（スプレッドシート表記）</th>
            <th style="padding:7px 8px;">カテゴリ</th>
            <th style="padding:7px 8px;">登録日 / 初売日</th>
            <th style="padding:7px 8px;">最終販売日</th>
            <th style="padding:7px 8px; text-align:right;">累計売上</th>
            <th style="padding:7px 8px; text-align:right;">点数</th>
            <th style="padding:7px 8px; text-align:right;">平均単価</th>
            <th style="padding:7px 8px;">旧ステータス</th>
            <th style="padding:7px 8px;">メモ（ホバーで全文）</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderSalesTab(data) {
  const q = filters.salesSearch.trim().toLowerCase();
  const filtered = data.sales.filter(s => {
    if (filters.salesYear !== 'all' && String(s.year) !== filters.salesYear) return false;
    if (filters.salesEvent !== 'all' && s.eventKey !== filters.salesEvent) return false;
    if (q && !(s.workName.toLowerCase().includes(q) || s.eventName.toLowerCase().includes(q))) return false;
    return true;
  }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const shown = filtered.slice(0, filters.salesLimit);
  const sumSales = filtered.reduce((a, b) => a + b.amount, 0);

  const rows = shown.map(s => `
    <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
      <td style="padding:7px 10px; font-size:11px; color:#64748b;">${esc(s.txId)}</td>
      <td style="padding:7px 10px; font-size:12px; white-space:nowrap;">${esc(s.date)}</td>
      <td style="padding:7px 10px; font-size:12px;">${esc(s.eventName)}</td>
      <td style="padding:7px 10px; font-weight:600;">${esc(s.workName)}</td>
      <td style="padding:7px 10px; font-size:12px; color:#94a3b8;">${esc(s.category)}</td>
      <td style="padding:7px 10px; text-align:right;">${s.qty}</td>
      <td style="padding:7px 10px; text-align:right; font-weight:bold;">${yen(s.amount)}</td>
    </tr>
  `).join('');

  return `
    <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:12px;">
      <input type="text" value="${esc(filters.salesSearch)}" oninput="window.__legacySetFilter('salesSearch', this.value)" placeholder="🔍 作品名・イベント名で検索..." style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:6px 12px; border-radius:6px; font-size:12px; min-width:190px;">
      <select onchange="window.__legacySetFilter('salesYear', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:6px 10px; border-radius:6px; font-size:12px;">
        <option value="all" ${filters.salesYear === 'all' ? 'selected' : ''}>年度: すべて</option>
        <option value="2022" ${filters.salesYear === '2022' ? 'selected' : ''}>2022年</option>
        <option value="2023" ${filters.salesYear === '2023' ? 'selected' : ''}>2023年</option>
        <option value="2024" ${filters.salesYear === '2024' ? 'selected' : ''}>2024年</option>
        <option value="2025" ${filters.salesYear === '2025' ? 'selected' : ''}>2025年</option>
        <option value="2026" ${filters.salesYear === '2026' ? 'selected' : ''}>2026年</option>
      </select>
      <select onchange="window.__legacySetFilter('salesEvent', this.value)" style="background:#0f172a; color:#fff; border:1px solid var(--border); padding:6px 10px; border-radius:6px; font-size:12px; max-width:240px;">
        <option value="all" ${filters.salesEvent === 'all' ? 'selected' : ''}>イベント・販路: すべて</option>
        ${data.events.map(e => `<option value="${esc(e.eventKey)}" ${filters.salesEvent === e.eventKey ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}
      </select>
      <span style="font-size:12px; color:#94a3b8; margin-left:auto;">一致: ${filtered.length}件 / 合計 ${yen(sumSales)}</span>
    </div>
    <div style="overflow-x:auto; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:12px;">
      <table style="width:100%; border-collapse:collapse; font-size:13px;">
        <thead>
          <tr style="background:rgba(255,255,255,0.06); color:#94a3b8; font-size:11px; text-align:left;">
            <th style="padding:8px 10px;">ID</th>
            <th style="padding:8px 10px;">日付</th>
            <th style="padding:8px 10px;">イベント・販路</th>
            <th style="padding:8px 10px;">作品名</th>
            <th style="padding:8px 10px;">カテゴリ</th>
            <th style="padding:8px 10px; text-align:right;">数量</th>
            <th style="padding:8px 10px; text-align:right;">売上金額</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    ${filtered.length > shown.length ? `
      <div style="text-align:center; margin-top:12px;">
        <button onclick="window.__legacyShowMoreSales()" style="background:rgba(56,189,248,0.15); border:1px solid #38bdf8; color:#7dd3fc; padding:7px 18px; border-radius:8px; cursor:pointer; font-size:12px; font-weight:bold;">
          さらに表示（残り ${filtered.length - shown.length} 件）
        </button>
      </div>
    ` : ''}
  `;
}

function renderLegacyArchive() {
  const container = document.getElementById('legacy-archive-root');
  if (!container || !archiveData) return;

  const leg = archiveData.summary;
  const live = getLivePosTotals();
  const bizList = Array.isArray(archiveData.otherBusinessSales) ? archiveData.otherBusinessSales : [];
  const bizTotal = bizList.reduce((acc, b) => acc + Number(b.amount || 0), 0);
  const moaiGrandSales = leg.totalSales + live.totalSales;
  const grandSales = moaiGrandSales + bizTotal;
  const grandQty = leg.totalQty + live.totalQty;

  const syncBadge = `
    <span style="background:rgba(52,211,153,0.15); border:1px solid #34d399; color:#34d399; padding:4px 10px; border-radius:6px; font-size:11px; font-weight:bold;">🔒 非公開Firestore保護中</span>
    <label style="background:rgba(56,189,248,0.16); border:1px solid #38bdf8; color:#7dd3fc; padding:5px 11px; border-radius:6px; font-size:11px; font-weight:bold; cursor:pointer;">
      📤 JSON更新アップロード
      <input type="file" accept=".json,application/json" style="display:none;" onchange="window.__legacyUploadJson(this.files && this.files[0]); this.value='';">
    </label>
  `;

  const tabBtn = (id, label) => {
    const active = activeSubTab === id;
    return `<button onclick="window.__legacySwitchSubTab('${id}')" style="background:${active ? 'var(--accent, #38bdf8)' : 'rgba(255,255,255,0.06)'}; color:${active ? '#0f172a' : '#e2e8f0'}; border:1px solid ${active ? 'transparent' : 'var(--border)'}; padding:7px 14px; border-radius:8px; font-size:12px; font-weight:bold; cursor:pointer;">${label}</button>`;
  };

  let bodyHtml = '';
  if (activeSubTab === 'allworks') bodyHtml = renderAllWorksAnalyticsTab(archiveData);
  else if (activeSubTab === 'summary') bodyHtml = renderSummaryTab(archiveData);
  else if (activeSubTab === 'events') bodyHtml = renderEventsTab(archiveData);
  else if (activeSubTab === 'works') bodyHtml = renderWorksTab(archiveData);
  else if (activeSubTab === 'sales') bodyHtml = renderSalesTab(archiveData);

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; border-bottom:2px solid var(--border); padding-bottom:14px; margin-bottom:18px;">
      <div>
        <h2 style="margin:0; font-size:20px; display:flex; align-items:center; gap:8px;">
          🕰️ 過去アーカイブ（2022〜2026 統括・イベント・minne記録）
          <span style="font-size:11px; background:rgba(148,163,184,0.15); color:#cbd5e1; padding:3px 8px; border-radius:999px; font-weight:normal;">完全分離・読み取り専用</span>
        </h2>
        <div style="font-size:12px; color:#94a3b8; margin-top:4px;">
          対象期間: ${esc(leg.periodStart)} 〜 ${esc(leg.periodEnd)} ／ 現行のレジ・在庫・お品書きデータとは完全に分離して管理されています（経費・材料は除外）
        </div>
      </div>
      <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        ${syncBadge}
        <a href="${esc(archiveData.sourceSpreadsheetUrl)}" target="_blank" rel="noopener" style="background:rgba(255,255,255,0.07); border:1px solid var(--border); color:#e2e8f0; padding:5px 12px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold;">📊 元スプレッドシートを開く</a>
      </div>
    </div>

    <!-- Grand Total Comparison Cards -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px; margin-bottom:18px;">
      <div style="background:rgba(56,189,248,0.08); border:1px solid rgba(56,189,248,0.3); border-radius:12px; padding:14px;">
        <div style="font-size:11px; color:#7dd3fc; font-weight:bold;">🕰️ 過去アーカイブ（モアイ作品・EC）</div>
        <div style="font-size:22px; font-weight:800; margin:4px 0;">${yen(leg.totalSales)}</div>
        <div style="font-size:11px; color:#cbd5e1;">${leg.totalQty.toLocaleString()}点 ／ 平均単価 ${yen(leg.totalSales / leg.totalQty)} ／ ${leg.eventCount}販路</div>
      </div>
      <div style="background:rgba(52,211,153,0.08); border:1px solid rgba(52,211,153,0.3); border-radius:12px; padding:14px;">
        <div style="font-size:11px; color:#6ee7b7; font-weight:bold;">⚡ 現行POS累計（2026イベント）</div>
        <div style="font-size:22px; font-weight:800; margin:4px 0;">${yen(live.totalSales)}</div>
        <div style="font-size:11px; color:#cbd5e1;">${live.totalQty.toLocaleString()}点 ／ ${live.eventCount}イベント（最新POSデータ）</div>
      </div>
      <div style="background:rgba(245,158,11,0.08); border:1px solid rgba(245,158,11,0.32); border-radius:12px; padding:14px;">
        <div style="font-size:11px; color:#fcd34d; font-weight:bold;">💼 法人・業務委託（モアイ作品外）</div>
        <div style="font-size:22px; font-weight:800; margin:4px 0; color:#fef08a;">${yen(bizTotal)}</div>
        <div style="font-size:11px; color:#fde68a;">${bizList.length}件（ミスミ社）／ 作品数には非計上</div>
      </div>
      <div style="background:linear-gradient(135deg, rgba(167,139,250,0.18), rgba(56,189,248,0.14)); border:1px solid rgba(167,139,250,0.45); border-radius:12px; padding:14px;">
        <div style="font-size:11px; color:#ddd6fe; font-weight:bold;">🏆 kanazawa moataro 総売上（全事業）</div>
        <div style="font-size:22px; font-weight:800; margin:4px 0;">${yen(grandSales)}</div>
        <div style="font-size:11px; color:#e2e8f0;">モアイ作品 ${yen(moaiGrandSales)} (${grandQty.toLocaleString()}点) ＋ 業務委託 ${yen(bizTotal)}</div>
      </div>
    </div>

    <!-- Sub Tabs -->
    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:16px;">
      ${tabBtn('allworks', '🏆 全期間・作品別分析 (2022〜2026)')}
      ${tabBtn('summary', '📊 サマリー')}
      ${tabBtn('events', `🎪 イベント・販路 (${archiveData.events.length})`)}
      ${tabBtn('works', `📦 過去作品＆登録日 (${archiveData.works.length})`)}
      ${tabBtn('sales', `🧾 過去売上明細 (${archiveData.sales.length})`)}
    </div>

    ${bodyHtml}
  `;
}

// Global UI handlers for inline onclick
window.__legacySwitchSubTab = (tab) => {
  activeSubTab = tab;
  renderLegacyArchive();
};
window.__legacySetFilter = (key, val) => {
  filters[key] = val;
  if (key === 'salesYear' || key === 'salesEvent' || key === 'salesSearch') {
    filters.salesLimit = 100;
  }
  renderLegacyArchive();
};
window.__legacyJumpToEvent = (eventKey) => {
  filters.salesEvent = eventKey;
  filters.salesYear = 'all';
  filters.salesSearch = '';
  filters.salesLimit = 200;
  activeSubTab = 'sales';
  renderLegacyArchive();
};
window.__legacyShowMoreSales = () => {
  filters.salesLimit += 200;
  renderLegacyArchive();
};
window.__legacyToggleAllWork = (encKey) => {
  const key = decodeURIComponent(encKey);
  expandedAllWorkKey = (expandedAllWorkKey === key) ? null : key;
  renderLegacyArchive();
};
window.__legacySyncFirestore = () => {
  syncArchiveToFirestore();
};
window.__clearLegacyArchive = () => {
  archiveData = null;
  loadedSource = '';
  delete window.legacyArchiveCache;
  const container = document.getElementById('legacy-archive-root');
  if (container) container.textContent = '';
};
window.__legacyUploadJson = (file) => {
  uploadLocalJsonToFirestore(file);
};
window.__refreshLegacyArchiveIfMounted = () => {
  if (window.legacyArchiveCache) {
    archiveData = window.legacyArchiveCache;
    loadedSource = 'firestore';
  }
  const container = document.getElementById('legacy-archive-root');
  if (container && archiveData && container.offsetParent !== null) {
    renderLegacyArchive();
  }
};

function renderEmptyUploadPrompt(container) {
  container.innerHTML = `
    <div style="max-width:640px; margin:40px auto; background:rgba(56,189,248,0.06); border:1px solid rgba(56,189,248,0.35); border-radius:14px; padding:28px; text-align:center;">
      <div style="font-size:36px; margin-bottom:8px;">🔒</div>
      <h2 style="margin:0 0 8px 0; font-size:18px; color:#f8fafc;">過去アーカイブは非公開Firestore専用モードです</h2>
      <p style="font-size:13px; color:#cbd5e1; line-height:1.6; margin:0 0 18px 0;">
        セキュリティ強化のため、GitHub Pages上の公開JSONは廃止しました。<br>
        まだFirestore（<code>settings/legacy_sales_archive</code>）にデータが入っていないため、<br>
        下のボタンからPC上の <code>legacy_sales_archive.json</code> を1回だけアップロードしてください。<br>
        保存後は<strong>管理者ログイン時のみ</strong>閲覧でき、外部からは一切アクセスできなくなります。
      </p>
      <label style="display:inline-block; background:linear-gradient(135deg,#0284c7,#2563eb); color:#fff; padding:11px 22px; border-radius:10px; font-size:13px; font-weight:bold; cursor:pointer; box-shadow:0 4px 14px rgba(37,99,235,0.35);">
        📤 ローカルの legacy_sales_archive.json を非公開Firestoreへ保存
        <input type="file" accept=".json,application/json" style="display:none;" onchange="window.__legacyUploadJson(this.files && this.files[0]); this.value='';">
      </label>
    </div>
  `;
}

export async function mountLegacyArchive(ctx) {
  firebaseCtx = ctx;
  const container = document.getElementById('legacy-archive-root');
  if (container && !archiveData) {
    container.innerHTML = '<div style="padding:40px; text-align:center; color:#94a3b8;">🔒 非公開Firestoreから過去アーカイブを読み込み中...</div>';
  }
  try {
    const loaded = await loadArchiveData(ctx);
    if (!loaded) {
      if (container) renderEmptyUploadPrompt(container);
      return;
    }
    renderLegacyArchive();
  } catch (err) {
    console.error('[LegacyArchive] Load error:', err);
    if (container) {
      const msg = String(err.code || err.message || '');
      if (msg.includes('permission-denied') || msg === 'AUTH_REQUIRED') {
        container.innerHTML = `<div style="padding:28px; text-align:center; color:#fbbf24;">🔒 非公開データへのアクセス権限がありません。管理者Googleアカウントでログインしてください。</div>`;
      } else {
        container.innerHTML = `<div style="padding:24px; color:#f87171;">❌ 過去アーカイブの読み込みに失敗しました: ${esc(err.message)}</div>`;
      }
    }
  }
}
