/**
 * 出店計画：視覚的 売上成長グラフ & シリーズ別成長ロードマップ (Zero-dependency Crisp SVG)
 * - 過去アーカイブ (2022-2024) + 現行POS の実売上を視覚的に表現
 * - 目標売上ライン・前回比成長率・年次ジャンプ・シリーズ別ミニ成長カーブを描画
 */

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

function shortYen(n) {
  const v = Number(n || 0);
  if (v >= 10000) return '¥' + (v / 10000).toFixed(1).replace(/\.0$/, '') + '万';
  if (v >= 1000) return '¥' + Math.round(v / 1000) + 'k';
  return '¥' + Math.round(v);
}

function shortEventLabel(name) {
  let s = String(name || '')
    .replace(/HandMade\s*In\s*Japan\s*Fes'?\s*大阪\s*20(\d{2})/i, '大阪HMJ $1')
    .replace(/HandMade\s*In\s*Japan\s*Fes'?\s*20(\d{2})（東京・夏）/i, 'HMJ $1夏')
    .replace(/HandMade\s*In\s*Japan\s*Fes'?\s*20(\d{2})/i, 'HMJ $1')
    .replace(/デザインフェスタ\s*vol\.?/i, 'DF ')
    .replace(/デザインフェスタ\s*/i, 'DF ')
    .replace(/クリエーターズマーケット\s*vol\.?/i, 'クリマ ')
    .replace(/金沢ハンドメイドマルシェ\s*20(\d{2})/i, '金沢HM $1')
    .replace(/金沢ハンドメイドマルシェ/i, '金沢HM')
    .replace(/東京ハンドメイドマルシェ\s*20(\d{2})/i, '東京HM $1')
    .replace(/ヨコハマハンドメイドマルシェ秋?\s*20(\d{2})/i, '横浜HM $1')
    .replace(/minneのハンドメイドマーケット\s*20(\d{2})/i, 'minneHM $1')
    .replace(/サッポロ\s*モノ\s*ヴィレッジ\s*20(\d{2})\s*/i, 'サッポロ $1')
    .replace(/国際手作設計節\s*20(\d{2}).*/i, '台北 $1')
    .replace(/京都ものづくりPARKマルシェ/i, '京都PARK')
    .replace(/京都ものづくりマルシェ/i, '京都マルシェ')
    .replace(/金沢ビューティーフェスタ\s*20(\d{2})/i, '金沢BF $1')
    .replace(/IKEBUKURO HANDMADE MARKET/i, '池袋HM')
    .trim();
  return s.length > 11 ? s.slice(0, 10) + '…' : s;
}

/**
 * Main Time-Series Sales & Growth Combo Chart (Bars + Trend Line + Target Markers)
 */
function buildTimeSeriesSvg(items, height = 320) {
  if (!items || items.length === 0) return '';

  const padL = 56, padR = 28, padT = 36, padB = 88;
  const colW = Math.max(66, Math.min(96, Math.floor(960 / Math.max(items.length, 1))));
  const plotW = Math.max(540, items.length * colW);
  const svgW = padL + plotW + padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(
    ...items.map(d => Math.max(d.actualSales || 0, d.targetSales || 0)),
    50000
  );
  // Nice rounded ceiling (multiple of 50,000)
  const yMax = Math.ceil(maxVal / 50000) * 50000;

  const yOf = (val) => padT + plotH - (Math.min(val, yMax) / yMax) * plotH;
  const xCenter = (i) => padL + (i + 0.5) * (plotW / items.length);
  const barW = Math.min(34, Math.max(18, (plotW / items.length) * 0.48));

  // Horizontal grid lines (4 steps)
  let gridHtml = '';
  for (let i = 0; i <= 4; i++) {
    const val = (yMax / 4) * i;
    const y = yOf(val);
    gridHtml += `
      <line x1="${padL}" y1="${y}" x2="${svgW - padR}" y2="${y}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="${i === 0 ? '' : '3,4'}" />
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#94a3b8" font-size="10">${shortYen(val)}</text>
    `;
  }

  // Bars + Target markers + Value labels + X labels
  let barsHtml = '';
  const linePts = [];

  items.forEach((d, i) => {
    const cx = xCenter(i);
    const val = d.actualSales || 0;
    const y = yOf(val);
    const barH = Math.max(2, padT + plotH - y);
    const fillId = d.isLegacy ? 'url(#gradLegacy)' : 'url(#gradLive)';
    const valColor = d.isLegacy ? '#7dd3fc' : '#6ee7b7';

    if (val > 0) linePts.push(`${cx},${y}`);

    const tooltip = `${d.name} (${d.date || '日程未定'}${d.days ? ' / ' + d.days + '日間' : ''})\n実績: ${yen(val)} (${d.totalQty}点)` +
      (d.days ? `\n日商: ${yen(val / d.days)}/日` : '') +
      (d.targetSales > 0 ? `\n目標: ${yen(d.targetSales)} (${Math.round(val / d.targetSales * 100)}%)` : '');

    // Bar
    const labelY = (d.targetSales > 0 && Math.abs(yOf(d.targetSales) - (y - 9)) < 12) ? (y - 16) : (y - 9);
    barsHtml += `
      <g>
        <title>${esc(tooltip)}</title>
        <rect x="${cx - barW / 2}" y="${y}" width="${barW}" height="${barH}" rx="5" fill="${fillId}" opacity="0.92" />
        <text x="${cx}" y="${labelY}" text-anchor="middle" fill="${valColor}" font-size="10.5" font-weight="bold">${val > 0 ? shortYen(val) : '予定'}</text>
    `;

    // Target line marker if targetSales > 0
    if (d.targetSales > 0) {
      const ty = yOf(d.targetSales);
      barsHtml += `
        <line x1="${cx - barW / 2 - 5}" y1="${ty}" x2="${cx + barW / 2 + 5}" y2="${ty}" stroke="#fbbf24" stroke-width="2.5" stroke-dasharray="3,2" />
        <circle cx="${cx + barW / 2 + 5}" cy="${ty}" r="2.5" fill="#fbbf24" />
      `;
    }

    // X axis labels (tilted -35 deg for zero overlap even with 20+ events)
    const dtShort = d.date ? d.date.slice(2, 7).replace('-', '/') : '';
    const lx = cx + 4;
    const ly = padT + plotH + 14;
    barsHtml += `
        <g transform="translate(${lx}, ${ly}) rotate(-35)">
          <text x="0" y="0" text-anchor="end" fill="#e2e8f0" font-size="10.5" font-weight="600">${esc(shortEventLabel(d.name))}</text>
          <text x="0" y="13" text-anchor="end" fill="#64748b" font-size="9">${esc(dtShort)}</text>
        </g>
      </g>
    `;
  });

  // Trend polyline connecting actual sales
  let lineHtml = '';
  if (linePts.length >= 2) {
    lineHtml = `
      <polyline points="${linePts.join(' ')}" fill="none" stroke="rgba(251,191,36,0.75)" stroke-width="2" stroke-linejoin="round" />
      ${linePts.map(pt => {
        const [x, y] = pt.split(',');
        return `<circle cx="${x}" cy="${y}" r="3.5" fill="#0f172a" stroke="#fbbf24" stroke-width="2" />`;
      }).join('')}
    `;
  }

  return `
    <div style="overflow-x:auto; background:rgba(15,23,42,0.55); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:12px 10px 4px 10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:0 8px 6px 8px;">
        <div style="font-size:13px; font-weight:bold; color:#f8fafc;">📈 イベント売上 成長推移グラフ（時系列）</div>
        <div style="display:flex; gap:12px; font-size:11px; color:#94a3b8; align-items:center;">
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#38bdf8; margin-right:4px;"></span>過去(2022-24)</span>
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#34d399; margin-right:4px;"></span>現行POS</span>
          <span><span style="display:inline-block; width:14px; height:0; border-top:2.5px dashed #fbbf24; vertical-align:middle; margin-right:4px;"></span>目標ライン</span>
        </div>
      </div>
      <svg width="${svgW}" height="${height}" viewBox="0 0 ${svgW} ${height}" style="display:block; min-width:100%;">
        <defs>
          <linearGradient id="gradLegacy" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" />
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0.7" />
          </linearGradient>
          <linearGradient id="gradLive" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#34d399" />
            <stop offset="100%" stop-color="#059669" stop-opacity="0.8" />
          </linearGradient>
        </defs>
        ${gridHtml}
        ${barsHtml}
        ${lineHtml}
      </svg>
    </div>
  `;
}

/**
 * Yearly Revenue Jump Bar Chart
 */
function buildYearlySvg(items) {
  const byYr = {};
  items.forEach(d => {
    if (d.actualSales <= 0) return;
    const yr = d.date && /^\d{4}/.test(d.date) ? d.date.slice(0, 4) : (d.isLegacy ? '過去' : '2026');
    if (!byYr[yr]) byYr[yr] = { sales: 0, count: 0, qty: 0 };
    byYr[yr].sales += d.actualSales;
    byYr[yr].count += 1;
    byYr[yr].qty += d.totalQty;
  });
  const entries = Object.entries(byYr).sort((a, b) => a[0].localeCompare(b[0]));
  if (entries.length === 0) return '';

  const maxS = Math.max(...entries.map(e => e[1].sales), 10000);

  // Compute overall multiplier & CAGR if >= 2 numeric years
  let headerBadge = '';
  const numEntries = entries.filter(([yr]) => /^\d{4}$/.test(yr));
  if (numEntries.length >= 2) {
    const firstY = Number(numEntries[0][0]);
    const lastY = Number(numEntries[numEntries.length - 1][0]);
    const firstS = numEntries[0][1].sales;
    const lastS = numEntries[numEntries.length - 1][1].sales;
    if (firstS > 0 && lastY > firstY) {
      const mult = (lastS / firstS).toFixed(1);
      const cagr = ((Math.pow(lastS / firstS, 1 / (lastY - firstY)) - 1) * 100).toFixed(0);
      headerBadge = `<span style="font-size:11px; background:rgba(52,211,153,0.16); border:1px solid rgba(52,211,153,0.4); color:#6ee7b7; padding:2px 8px; border-radius:999px; font-weight:bold;">🚀 ${firstY}→${lastY}: ${mult}倍 (年平均 +${cagr}%)</span>`;
    }
  }

  let prevSales = null;
  const rows = entries.map(([yr, v]) => {
    const pct = Math.max(4, Math.round(v.sales / maxS * 100));
    const avg = Math.round(v.sales / v.count);
    const isLatest = yr >= '2025';
    const bg = isLatest
      ? 'linear-gradient(90deg, #34d399, #fbbf24)'
      : 'linear-gradient(90deg, #38bdf8, #818cf8)';

    let yoyHtml = '';
    if (prevSales && prevSales > 0) {
      const diffPct = Math.round(((v.sales - prevSales) / prevSales) * 100);
      const ratio = (v.sales / prevSales).toFixed(2);
      const col = diffPct >= 0 ? '#34d399' : '#f87171';
      const bgCol = diffPct >= 0 ? 'rgba(52,211,153,0.14)' : 'rgba(248,113,113,0.14)';
      const sign = diffPct >= 0 ? '+' : '';
      const icon = diffPct >= 100 ? '🔥' : (diffPct >= 0 ? '📈' : '📉');
      yoyHtml = `<span style="background:${bgCol}; color:${col}; padding:1px 6px; border-radius:4px; font-size:10.5px; font-weight:bold; margin-left:6px;">${icon} 前年比 ${sign}${diffPct}% (${ratio}倍)</span>`;
    }
    prevSales = v.sales;

    return `
      <div style="margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:12px; margin-bottom:3px;">
          <span style="font-weight:bold; color:#f8fafc;">${esc(yr)}年 <span style="font-weight:normal; color:#94a3b8; font-size:11px;">(${v.count}回 / 平均 ${shortYen(avg)})</span>${yoyHtml}</span>
          <span style="font-weight:bold; color:${isLatest ? '#6ee7b7' : '#7dd3fc'};">${yen(v.sales)}</span>
        </div>
        <div style="height:12px; background:rgba(255,255,255,0.06); border-radius:6px; overflow:hidden;">
          <div style="width:${pct}%; height:100%; background:${bg}; border-radius:6px;"></div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div style="background:rgba(15,23,42,0.55); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:14px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
        <div style="font-size:13px; font-weight:bold; color:#f8fafc;">📅 年度別イベント売上推移</div>
        ${headerBadge}
      </div>
      ${rows}
    </div>
  `;
}

/**
 * Series Share Summary Card
 */
function buildSeriesShareCard(items, seriesDefs) {
  const byS = {};
  items.forEach(d => {
    if (d.actualSales <= 0) return;
    if (!byS[d.series]) byS[d.series] = { sales: 0, count: 0, max: 0 };
    byS[d.series].sales += d.actualSales;
    byS[d.series].count += 1;
    byS[d.series].max = Math.max(byS[d.series].max, d.actualSales);
  });
  const total = Object.values(byS).reduce((a, b) => a + b.sales, 0) || 1;
  const entries = seriesDefs
    .filter(def => byS[def.id])
    .map(def => ({ ...def, ...byS[def.id] }))
    .sort((a, b) => b.sales - a.sales);

  if (entries.length === 0) return '';

  const rows = entries.map(e => {
    const pct = Math.round(e.sales / total * 100);
    return `
      <div onclick="window.setExhibitionSeriesFilter('${e.id}')" style="cursor:pointer; margin-bottom:9px;">
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:3px;">
          <span style="color:#e2e8f0; font-weight:600;">${esc(e.label)} <span style="color:#94a3b8; font-weight:normal; font-size:11px;">(${e.count}回 / 最高 ${shortYen(e.max)})</span></span>
          <span style="font-weight:bold; color:#f8fafc;">${yen(e.sales)} <span style="color:#94a3b8; font-size:11px;">(${pct}%)</span></span>
        </div>
        <div style="height:10px; background:rgba(255,255,255,0.06); border-radius:5px; overflow:hidden;">
          <div style="width:${Math.max(3, pct)}%; height:100%; background:linear-gradient(90deg, #a78bfa, #38bdf8); border-radius:5px;"></div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div style="background:rgba(15,23,42,0.55); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:14px;">
      <div style="font-size:13px; font-weight:bold; color:#f8fafc; margin-bottom:12px;">🎪 シリーズ別 累計売上（クリックで絞込）</div>
      ${rows}
    </div>
  `;
}

/**
 * Compact Mini Growth Curve SVG for each Series in Growth Roadmap
 */
function buildSeriesMiniChartSvg(items, height = 160) {
  const real = items.filter(x => x.actualSales > 0 || x.targetSales > 0);
  if (real.length === 0) return '';

  const padL = 48, padR = 24, padT = 26, padB = 42;
  const colW = Math.max(96, Math.min(136, Math.floor(680 / Math.max(items.length, 1))));
  const plotW = Math.max(320, items.length * colW);
  const svgW = padL + plotW + padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(...items.map(d => Math.max(d.actualSales || 0, d.targetSales || 0)), 30000);
  const yMax = Math.ceil(maxVal / 50000) * 50000;
  const yOf = (val) => padT + plotH - (Math.min(val, yMax) / yMax) * plotH;
  const xCenter = (i) => padL + (i + 0.5) * (plotW / items.length);

  let grid = '';
  [0, 0.5, 1].forEach(ratio => {
    const val = yMax * ratio;
    const y = yOf(val);
    grid += `
      <line x1="${padL}" y1="${y}" x2="${svgW - padR}" y2="${y}" stroke="rgba(255,255,255,0.07)" stroke-dasharray="${ratio === 0 ? '' : '3,4'}" />
      <text x="${padL - 6}" y="${y + 3}" text-anchor="end" fill="#64748b" font-size="9.5">${shortYen(val)}</text>
    `;
  });

  const pts = [];
  const areaPts = [];
  let elems = '';

  items.forEach((d, i) => {
    const cx = xCenter(i);
    const val = d.actualSales || 0;
    const y = yOf(val);

    if (val > 0) {
      pts.push({ x: cx, y, d });
      areaPts.push(`${cx},${y}`);
    }

    // Target dashed marker
    if (d.targetSales > 0) {
      const ty = yOf(d.targetSales);
      elems += `
        <line x1="${cx - 18}" y1="${ty}" x2="${cx + 18}" y2="${ty}" stroke="#fbbf24" stroke-width="2" stroke-dasharray="3,2" />
        <text x="${cx + 21}" y="${ty + 3}" fill="#fbbf24" font-size="9">目標${shortYen(d.targetSales)}</text>
      `;
    }

    // X label
    elems += `
      <text x="${cx}" y="${padT + plotH + 15}" text-anchor="middle" fill="#cbd5e1" font-size="10" font-weight="600">${esc(shortEventLabel(d.name))}</text>
      <text x="${cx}" y="${padT + plotH + 27}" text-anchor="middle" fill="#64748b" font-size="9">${esc(d.date ? d.date.slice(0, 7) : '予定')}</text>
    `;
  });

  let curveHtml = '';
  if (pts.length >= 2) {
    const baseY = padT + plotH;
    const polyArea = `${pts[0].x},${baseY} ${areaPts.join(' ')} ${pts[pts.length - 1].x},${baseY}`;
    curveHtml += `<polygon points="${polyArea}" fill="rgba(56,189,248,0.12)" />`;
    curveHtml += `<polyline points="${areaPts.join(' ')}" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linejoin="round" />`;
  }
  pts.forEach(({ x, y, d }) => {
    const col = d.isLegacy ? '#38bdf8' : '#34d399';
    curveHtml += `
      <circle cx="${x}" cy="${y}" r="5" fill="#0f172a" stroke="${col}" stroke-width="2.5" />
      <text x="${x}" y="${y - 9}" text-anchor="middle" fill="${col}" font-size="10.5" font-weight="bold">${shortYen(d.actualSales)}</text>
    `;
  });

  return `
    <div style="overflow-x:auto; margin-bottom:12px; background:rgba(15,23,42,0.5); border:1px solid rgba(255,255,255,0.06); border-radius:10px; padding:6px 8px 2px 8px;">
      <svg width="${svgW}" height="${height}" viewBox="0 0 ${svgW} ${height}" style="display:block; min-width:100%;">
        ${grid}
        ${curveHtml}
        ${elems}
      </svg>
    </div>
  `;
}

export function renderEnhancedSalesChart(container, toolbarHtml, allUnified, seriesDefs, seriesFilter) {
  const realItems = allUnified.filter(d => {
    if (d.actualSales <= 0) return false;
    if (seriesFilter !== 'all' && d.series !== seriesFilter) return false;
    return true;
  });

  if (realItems.length === 0) {
    container.innerHTML = toolbarHtml + '<div style="opacity:0.5; padding:30px; text-align:center;">該当する売上データが存在するイベントがありません。</div>';
    return;
  }

  const totalSales = realItems.reduce((a, b) => a + b.actualSales, 0);
  const totalQty = realItems.reduce((a, b) => a + b.totalQty, 0);
  const avgPerEvent = Math.round(totalSales / realItems.length);
  const best = realItems.reduce((a, b) => (b.actualSales > a.actualSales ? b : a), realItems[0]);
  const first = realItems[0];
  const latest = realItems[realItems.length - 1];
  const growthRatio = first.actualSales > 0 ? (best.actualSales / first.actualSales).toFixed(1) : '-';

  const kpiCards = `
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(185px, 1fr)); gap:10px; margin-bottom:14px;">
      <div style="background:rgba(56,189,248,0.09); border:1px solid rgba(56,189,248,0.3); border-radius:10px; padding:12px;">
        <div style="font-size:11px; color:#7dd3fc; font-weight:bold;">💰 合計売上（${realItems.length}回）</div>
        <div style="font-size:22px; font-weight:800; color:#fff; margin:3px 0;">${yen(totalSales)}</div>
        <div style="font-size:11px; color:#cbd5e1;">累計 ${totalQty.toLocaleString()}点 ／ 1回平均 ${yen(avgPerEvent)}</div>
      </div>
      <div style="background:rgba(52,211,153,0.09); border:1px solid rgba(52,211,153,0.3); border-radius:10px; padding:12px;">
        <div style="font-size:11px; color:#6ee7b7; font-weight:bold;">🏆 過去最高レコード</div>
        <div style="font-size:22px; font-weight:800; color:#fff; margin:3px 0;">${yen(best.actualSales)}</div>
        <div style="font-size:11px; color:#cbd5e1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${esc(best.name)}">${esc(best.name)} (${best.totalQty}点)</div>
      </div>
      <div style="background:rgba(251,191,36,0.09); border:1px solid rgba(251,191,36,0.3); border-radius:10px; padding:12px;">
        <div style="font-size:11px; color:#fcd34d; font-weight:bold;">🚀 初期からの成長倍率</div>
        <div style="font-size:22px; font-weight:800; color:#fff; margin:3px 0;">${growthRatio}倍</div>
        <div style="font-size:11px; color:#cbd5e1;">初回 ${shortYen(first.actualSales)} → 最高 ${shortYen(best.actualSales)}</div>
      </div>
      <div style="background:rgba(167,139,250,0.09); border:1px solid rgba(167,139,250,0.3); border-radius:10px; padding:12px;">
        <div style="font-size:11px; color:#ddd6fe; font-weight:bold;">⚡ 直近イベント実績</div>
        <div style="font-size:22px; font-weight:800; color:#fff; margin:3px 0;">${yen(latest.actualSales)}</div>
        <div style="font-size:11px; color:#cbd5e1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${esc(latest.name)}">${esc(latest.name)}</div>
      </div>
    </div>
  `;

  // Compact detail list below charts
  const detailRows = [...realItems].reverse().map(d => {
    const badge = d.isLegacy
      ? `<span style="background:rgba(56,189,248,0.18); color:#7dd3fc; padding:1px 6px; border-radius:4px; font-size:10px;">過去</span>`
      : `<span style="background:rgba(52,211,153,0.2); color:#34d399; padding:1px 6px; border-radius:4px; font-size:10px;">現行POS</span>`;
    const avg = d.totalQty ? Math.round(d.actualSales / d.totalQty) : 0;
    const perDay = d.days ? Math.round(d.actualSales / d.days) : null;
    const daysPill = d.days ? `<span style="background:rgba(255,255,255,0.08); color:#e2e8f0; padding:1px 6px; border-radius:4px; font-size:10px;">${d.days}日</span>` : '<span style="color:#64748b;">-</span>';
    const rate = d.targetSales > 0 ? Math.round(d.actualSales / d.targetSales * 100) + '%' : '-';
    const rateColor = d.targetSales > 0 && d.actualSales >= d.targetSales ? '#34d399' : '#fbbf24';
    const dailyStr = (d.daily || []).map(day => `${day.label}: ${yen(day.sales)}(${day.qty}点)`).join(' / ');
    return `
      <tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
        <td style="padding:6px 8px; white-space:nowrap;">${badge}</td>
        <td style="padding:6px 8px; font-size:11px; color:#94a3b8; white-space:nowrap;">${esc(d.date || '-')}</td>
        <td style="padding:6px 8px; font-weight:600; color:#f8fafc;">${esc(d.name)}</td>
        <td style="padding:6px 8px; text-align:center; white-space:nowrap;">${daysPill}</td>
        <td style="padding:6px 8px; text-align:right; font-weight:bold; color:${d.isLegacy ? '#7dd3fc' : '#6ee7b7'}; white-space:nowrap;">${yen(d.actualSales)}</td>
        <td style="padding:6px 8px; text-align:right; color:#fcd34d; font-size:11px; white-space:nowrap;">${perDay ? yen(perDay) + '/日' : '-'}</td>
        <td style="padding:6px 8px; text-align:right; color:#94a3b8; white-space:nowrap;">${d.targetSales ? yen(d.targetSales) : '-'}</td>
        <td style="padding:6px 8px; text-align:right; font-weight:bold; color:${d.targetSales ? rateColor : '#64748b'}; white-space:nowrap;">${rate}</td>
        <td style="padding:6px 8px; text-align:right; white-space:nowrap;">${d.totalQty}点</td>
        <td style="padding:6px 8px; text-align:right; color:#cbd5e1; white-space:nowrap;">${yen(avg)}</td>
        <td style="padding:6px 8px; font-size:11px; color:#94a3b8;">${esc(dailyStr || '-')}</td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    ${toolbarHtml}
    ${kpiCards}
    ${buildTimeSeriesSvg(realItems)}
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(340px, 1fr)); gap:14px; margin-top:14px;">
      ${buildYearlySvg(realItems)}
      ${buildSeriesShareCard(allUnified.filter(d => d.actualSales > 0), seriesDefs)}
    </div>
    <div style="margin-top:14px; overflow-x:auto; background:rgba(15,23,42,0.45); border:1px solid rgba(255,255,255,0.08); border-radius:12px;">
      <table style="width:100%; border-collapse:collapse; font-size:12px; line-height:1.35;">
        <thead>
          <tr style="background:rgba(255,255,255,0.06); color:#94a3b8; font-size:11px; text-align:left;">
            <th style="padding:7px 8px;">区分</th>
            <th style="padding:7px 8px;">開催日</th>
            <th style="padding:7px 8px;">イベント名</th>
            <th style="padding:7px 8px; text-align:center;">日数</th>
            <th style="padding:7px 8px; text-align:right;">実売上</th>
            <th style="padding:7px 8px; text-align:right;">日商</th>
            <th style="padding:7px 8px; text-align:right;">目標</th>
            <th style="padding:7px 8px; text-align:right;">達成率</th>
            <th style="padding:7px 8px; text-align:right;">点数</th>
            <th style="padding:7px 8px; text-align:right;">平均単価</th>
            <th style="padding:7px 8px;">日別内訳</th>
          </tr>
        </thead>
        <tbody>${detailRows}</tbody>
      </table>
    </div>
  `;
}

export function renderEnhancedGrowthRoadmap(container, toolbarHtml, allUnified, seriesDefs, seriesFilter) {
  const grouped = {};
  seriesDefs.forEach(d => { grouped[d.id] = { ...d, items: [] }; });
  allUnified.forEach(item => {
    const sid = grouped[item.series] ? item.series : 'other_events';
    grouped[sid].items.push(item);
  });

  let html = toolbarHtml;
  let hasAny = false;

  seriesDefs.forEach(def => {
    if (seriesFilter !== 'all' && seriesFilter !== def.id) return;
    const s = grouped[def.id];
    if (!s || s.items.length === 0) return;
    hasAny = true;

    const realItems = s.items.filter(x => x.actualSales > 0);
    const seriesTotal = realItems.reduce((a, b) => a + b.actualSales, 0);
    const seriesMax = realItems.length ? Math.max(...realItems.map(x => x.actualSales)) : 0;
    const growthSummary = realItems.length >= 2 && realItems[0].actualSales > 0
      ? ` ／ 初回→最高 <b style="color:#fbbf24;">${(seriesMax / realItems[0].actualSales).toFixed(1)}倍</b>`
      : '';

    const miniChart = buildSeriesMiniChartSvg(s.items);

    let stepsHtml = '';
    let prevRealSales = null;

    s.items.forEach((item, idx) => {
      const target = item.targetSales || 0;
      const actual = item.actualSales || 0;
      const hasActual = actual > 0;

      let growthBadge = '';
      if (hasActual && prevRealSales && prevRealSales > 0) {
        const diffPct = Math.round(((actual - prevRealSales) / prevRealSales) * 100);
        const gColor = diffPct >= 0 ? '#34d399' : '#f87171';
        const gSign = diffPct >= 0 ? '+' : '';
        growthBadge = `<div style="font-size:10px; font-weight:bold; color:${gColor}; margin-top:3px;">${diffPct >= 0 ? '📈' : '📉'} 前回比 ${gSign}${diffPct}%</div>`;
      }
      if (hasActual) prevRealSales = actual;

      let statusBadge = '';
      let cardBorder = 'border:1px solid rgba(255,255,255,0.1); background:rgba(255,255,255,0.02);';
      if (hasActual) {
        if (target > 0 && actual >= target) {
          statusBadge = `<span style="color:#34d399; font-weight:bold; font-size:10px;">達成🎉 ${Math.round(actual/target*100)}%</span>`;
          cardBorder = 'border:1px solid rgba(52,211,153,0.45); background:rgba(52,211,153,0.05);';
        } else if (target > 0) {
          statusBadge = `<span style="color:#fbbf24; font-weight:bold; font-size:10px;">${Math.round(actual/target*100)}%</span>`;
          cardBorder = 'border:1px solid rgba(251,191,36,0.35); background:rgba(251,191,36,0.03);';
        } else {
          statusBadge = `<span style="color:#34d399; font-size:10px;">実績確定</span>`;
          cardBorder = item.isLegacy
            ? 'border:1px solid rgba(56,189,248,0.3); background:rgba(56,189,248,0.04);'
            : 'border:1px solid rgba(52,211,153,0.35); background:rgba(52,211,153,0.04);';
        }
      } else {
        statusBadge = `<span style="color:var(--accent); font-weight:bold; font-size:10px;">出店予定</span>`;
        cardBorder = 'border:1.5px solid var(--accent); background:rgba(0,210,255,0.05);';
      }

      const srcPill = item.isLegacy
        ? `<span style="background:rgba(56,189,248,0.18); color:#7dd3fc; padding:1px 5px; border-radius:4px; font-size:9px;">過去</span>`
        : `<span style="background:rgba(52,211,153,0.2); color:#34d399; padding:1px 5px; border-radius:4px; font-size:9px;">現行POS</span>`;
      const daysTag = item.days ? `<span style="background:rgba(255,255,255,0.09); color:#e2e8f0; padding:1px 5px; border-radius:4px; font-size:9px; margin-left:4px;">${item.days}日間</span>` : '';
      const perDayRow = (hasActual && item.days)
        ? `<div style="display:flex; justify-content:space-between;"><span style="color:#94a3b8;">📅 日商</span><span style="font-weight:600; color:#fcd34d;">${yen(actual / item.days)}/日</span></div>`
        : '';

      const progressBar = (target > 0 && hasActual)
        ? `<div style="margin-top:5px; height:5px; background:rgba(255,255,255,0.08); border-radius:3px; overflow:hidden;"><div style="width:${Math.min(100, Math.round(actual/target*100))}%; height:100%; background:${actual >= target ? '#34d399' : '#fbbf24'};"></div></div>`
        : '';

      const actionBtn = item.isLegacy
        ? `<div style="margin-top:6px; font-size:10px; color:#64748b; text-align:center;">アーカイブ (${item.totalQty}点)</div>`
        : `<div style="margin-top:6px;"><button class="btn" onclick="openExhibitionModal('${item.key}')" style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); color:white; font-size:10px; padding:3px 6px; font-weight:bold; border-radius:4px; width:100%; cursor:pointer;">🎯 目標/詳細</button></div>`;

      const connector = idx < s.items.length - 1
        ? `<div style="flex-shrink:0; display:flex; align-items:center; justify-content:center; padding:0 6px; color:rgba(255,255,255,0.25); font-size:16px; font-weight:bold;">→</div>`
        : '';

      stepsHtml += `
        <div style="display:flex; align-items:stretch;">
          <div style="flex-shrink:0; width:178px; ${cardBorder} border-radius:10px; padding:10px; font-size:12px; box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <div>${srcPill}${daysTag}</div>
                <span style="font-size:10px; color:#94a3b8;">${esc(item.date || '日程未定')}</span>
              </div>
              <div style="font-weight:bold; font-size:12px; color:#fff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${esc(item.name)}">${esc(item.name)}</div>
              <div style="margin-top:6px; font-size:11px; line-height:1.5;">
                <div style="display:flex; justify-content:space-between;"><span style="color:#94a3b8;">🎯 目標</span><span style="font-weight:bold; color:var(--accent);">${target > 0 ? yen(target) : '未設定'}</span></div>
                <div style="display:flex; justify-content:space-between;"><span style="color:#94a3b8;">💰 実績</span><span style="font-weight:bold; color:#fff;">${hasActual ? yen(actual) : 'ーーー'}</span></div>
                ${perDayRow}
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:2px;"><span style="color:#94a3b8;">${hasActual ? item.totalQty + '点' : ''}</span>${statusBadge}</div>
              </div>
              ${progressBar}
              ${growthBadge}
            </div>
            ${actionBtn}
          </div>
          ${connector}
        </div>
      `;
    });

    html += `
      <div style="background:rgba(0,0,0,0.2); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:14px 16px; margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <h4 style="margin:0; color:var(--accent); font-size:15px;">${esc(s.title)} <span style="font-size:12px; color:#94a3b8; font-weight:normal;">(${s.items.length}回)</span></h4>
          ${realItems.length > 0 ? `<div style="font-size:12px; color:#cbd5e1;">累計 <b style="color:#fff;">${yen(seriesTotal)}</b> ／ 最高 <b style="color:#34d399;">${yen(seriesMax)}</b>${growthSummary}</div>` : ''}
        </div>
        ${miniChart}
        <div style="display:flex; overflow-x:auto; padding-bottom:6px; align-items:stretch;">
          ${stepsHtml}
        </div>
      </div>
    `;
  });

  if (!hasAny) {
    html += '<div style="opacity:0.5; padding:24px; text-align:center;">該当するシリーズのイベント記録がありません。</div>';
  }
  container.innerHTML = html;
}
