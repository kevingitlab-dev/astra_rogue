import type { EndingDefinition, GameState } from '../types/game';
import { pickHighlightYears } from '../engine/gameEngine';
import { getRelic } from '../data/relics';

export type ReportAspect = '9:16' | '16:9';

const GOLD = '#e5c158';
const GOLD_SOFT = '#f5d67a';
const CYAN = '#38bdf8';
const EMERALD = '#34d399';
const ROSE = '#fb7185';
const BG_TOP = '#0b1020';
const BG_MID = '#131b31';
const BG_CARD = '#1c2744';
const TEXT = '#f1f5f9';
const TEXT_DIM = '#94a3b8';

/** 依字元寬度精準換行，確保中文長句絕不溢出畫布。 */
export function wrapCjkText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    if (ch === '\n') { lines.push(current); current = ''; continue; }
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
    } else {
      current = test;
    }
  }
  if (current.length > 0) lines.push(current);
  return lines;
}

function drawWrapped(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines = 99): number {
  const lines = wrapCjkText(ctx, text, maxWidth).slice(0, maxLines);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, BG_TOP);
  g.addColorStop(0.45, BG_MID);
  g.addColorStop(1, BG_TOP);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // 星塵
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 140; i++) {
    const sx = (i * 733 + 191) % w;
    const sy = (i * 389 + 97) % h;
    const r = (i % 3) * 0.7 + 0.6;
    ctx.fillStyle = i % 7 === 0 ? GOLD_SOFT : '#cdd6ff';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // 金色細邊框
  ctx.strokeStyle = 'rgba(229, 193, 88, 0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
}

function drawScenarioBadge(ctx: CanvasRenderingContext2D, x: number, y: number, name: string, width: number): void {
  ctx.save();
  roundRect(ctx, x, y, width, 44, 22);
  ctx.fillStyle = 'rgba(229, 193, 88, 0.16)';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = '600 21px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, x + width / 2, y + 23);
  ctx.restore();
}

const STAT_LABELS: Array<{ key: 'DEC' | 'FIN' | 'SOC' | 'WIL' | 'LUK'; label: string }> = [
  { key: 'DEC', label: '決斷' },
  { key: 'FIN', label: '財經' },
  { key: 'SOC', label: '社交' },
  { key: 'WIL', label: '意志' },
  { key: 'LUK', label: '氣運' }
];

function drawRadar(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, stats: Record<string, number>): void {
  const n = STAT_LABELS.length;
  ctx.save();
  // 網格
  for (let ring = 1; ring <= 4; ring++) {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const r = (radius * ring) / 4;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // 軸線 + 標籤
  ctx.font = '600 19px "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = TEXT;
  for (let i = 0; i < n; i++) {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.stroke();
    const lx = cx + Math.cos(angle) * (radius + 32);
    const ly = cy + Math.sin(angle) * (radius + 22);
    ctx.textAlign = Math.abs(Math.cos(angle)) < 0.3 ? 'center' : (Math.cos(angle) > 0 ? 'left' : 'right');
    ctx.textBaseline = 'middle';
    ctx.fillText(STAT_LABELS[i].label, lx, ly);
  }
  // 數值多邊形
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    const value = Math.max(0, Math.min(100, stats[STAT_LABELS[idx].key] ?? 0)) / 100;
    const px = cx + Math.cos(angle) * radius * value;
    const py = cy + Math.sin(angle) * radius * value;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(229, 193, 88, 0.35)';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function fmtCash(v: number, unit: string): string {
  return `${Math.round(v)}${unit}`;
}

function drawDualLine(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, history: Array<{ year: number; CASH: number; SAN: number }>, unit: string): void {
  ctx.save();
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(11, 16, 32, 0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(229, 193, 88, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = '600 20px "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`十年資產曲線（資金・${unit}）＆ 心智`, x + 18, y + 32);

  const plotX = x + 24, plotY = y + 56, plotW = w - 48, plotH = h - 96;
  if (history.length >= 2) {
    const cashVals = history.map(p => p.CASH);
    const sanVals = history.map(p => p.SAN);
    const cMin = Math.min(...cashVals, 0), cMax = Math.max(...cashVals, 1);
    const cSpan = Math.max(1, cMax - cMin);
    const sMax = 100;
    const px = (i: number) => plotX + (plotW * i) / (history.length - 1);
    // 零線
    const zeroY = plotY + plotH - ((0 - cMin) / cSpan) * plotH;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(plotX, zeroY); ctx.lineTo(plotX + plotW, zeroY); ctx.stroke();
    ctx.setLineDash([]);
    // CASH 線（金色）
    ctx.beginPath();
    cashVals.forEach((v, i) => {
      const py = plotY + plotH - ((v - cMin) / cSpan) * plotH;
      if (i === 0) ctx.moveTo(px(i), py); else ctx.lineTo(px(i), py);
    });
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // SAN 線（青色）
    ctx.beginPath();
    sanVals.forEach((v, i) => {
      const py = plotY + plotH - (Math.max(0, Math.min(sMax, v)) / sMax) * plotH;
      if (i === 0) ctx.moveTo(px(i), py); else ctx.lineTo(px(i), py);
    });
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // 端點標籤
    ctx.font = '600 17px "Microsoft JhengHei", sans-serif';
    const lastX = px(history.length - 1);
    ctx.fillStyle = GOLD;
    ctx.textAlign = 'right';
    ctx.fillText(fmtCash(cashVals[cashVals.length - 1], unit), lastX, plotY + plotH + 22);
    ctx.fillStyle = CYAN;
    ctx.fillText(`心智 ${sanVals[sanVals.length - 1]}`, lastX - 110, plotY + plotH + 22);
    ctx.fillStyle = TEXT_DIM;
    ctx.textAlign = 'left';
    ctx.fillText(String(history[0].year), plotX, plotY + plotH + 22);
  }
  ctx.restore();
}

const TIER_LABEL: Record<string, string> = { CRIT: '大成功', SUCCESS: '成功', PARTIAL: '勉強達成', FAIL: '翻車' };

function drawHighlightCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, hl: { year: number; stemBranch: string; title: string; choiceLabel: string; tier: string; deltaCash: number; deltaRep: number }, unit: string): void {
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = BG_CARD;
  ctx.fill();
  ctx.strokeStyle = 'rgba(229, 193, 88, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // 年份徽章
  roundRect(ctx, x + 14, y + h / 2 - 30, 92, 60, 12);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
  ctx.fill();
  ctx.fillStyle = CYAN;
  ctx.font = '800 24px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(hl.year), x + 14 + 46, y + h / 2 - 8);
  ctx.font = '600 16px "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = TEXT_DIM;
  ctx.fillText(hl.stemBranch, x + 14 + 46, y + h / 2 + 14);
  // 事件標題 + 抉擇
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = TEXT;
  ctx.font = '700 22px "Microsoft JhengHei", sans-serif';
  drawWrapped(ctx, hl.title, x + 124, y + 40, w - 150, 26, 1);
  ctx.fillStyle = TEXT_DIM;
  ctx.font = '400 17px "Microsoft JhengHei", sans-serif';
  drawWrapped(ctx, `你選了「${hl.choiceLabel}」→ ${TIER_LABEL[hl.tier] ?? hl.tier}`, x + 124, y + 68, w - 150, 22, 1);
  ctx.fillStyle = hl.deltaCash >= 0 ? EMERALD : ROSE;
  ctx.font = '600 18px "Microsoft JhengHei", sans-serif';
  const sign = hl.deltaCash >= 0 ? '+' : '';
  const repSign = hl.deltaRep >= 0 ? '+' : '';
  ctx.fillText(`資金 ${sign}${hl.deltaCash}${unit}　聲望 ${repSign}${hl.deltaRep}`, x + 124, y + h - 18);
  ctx.restore();
}

function drawRelicCapsules(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, relicIds: string[]): void {
  ctx.save();
  ctx.font = '400 18px "Apple Color Emoji", "Segoe UI Emoji", "Microsoft JhengHei", sans-serif';
  let cx = x;
  let cy = y;
  const items = relicIds.slice(0, 10);
  if (items.length === 0) {
    ctx.fillStyle = TEXT_DIM;
    ctx.textAlign = 'left';
    ctx.fillText('（此局未收集到遺物）', x, y + 24);
    ctx.restore();
    return;
  }
  for (const id of items) {
    const relic = getRelic(id);
    if (!relic) continue;
    const label = `${relic.icon} ${relic.name}`;
    const tw = ctx.measureText(label).width + 28;
    if (cx + tw > x + w) { cx = x; cy += 44; }
    roundRect(ctx, cx, cy, tw, 36, 18);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#a7f3d0';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx + 14, cy + 19);
    ctx.textBaseline = 'alphabetic';
    cx += tw + 10;
  }
  ctx.restore();
}

function drawQuoteCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ending: EndingDefinition): void {
  ctx.save();
  roundRect(ctx, x, y, w, h, 20);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, 'rgba(229, 193, 88, 0.22)');
  g.addColorStop(1, 'rgba(229, 193, 88, 0.08)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = '800 22px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('命理師的毒舌總評', x + 26, y + 40);
  ctx.fillStyle = TEXT;
  ctx.font = '700 26px "Noto Serif TC", "Microsoft JhengHei", serif';
  const after = drawWrapped(ctx, `「${ending.snarkyQuote}」`, x + 26, y + 82, w - 52, 36, 3);
  ctx.fillStyle = TEXT_DIM;
  ctx.font = '400 16px "Microsoft JhengHei", sans-serif';
  drawWrapped(ctx, ending.subtitle, x + 26, after + 8, w - 52, 22, 2);
  ctx.restore();
}

function drawWatermark(ctx: CanvasRenderingContext2D, w: number, y: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
  ctx.font = '700 22px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASTRA ROGUE · 紫微命盤人生副本', w / 2, y);
  ctx.font = '400 15px "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
  ctx.fillText('本戰報預設不顯示真實生辰八字，僅供命盤娛樂參考', w / 2, y + 28);
  ctx.restore();
}

function drawTitleBlock(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, rank: string, ending: EndingDefinition, state: GameState, alignCenter: boolean): void {
  ctx.save();
  ctx.textAlign = alignCenter ? 'center' : 'left';
  const rankColor = rank === 'SSS' ? '#ffd700' : rank === 'S' ? GOLD : rank === 'HIDDEN' ? '#c084fc' : rank === 'A' ? CYAN : rank === 'B' ? EMERALD : ROSE;
  ctx.fillStyle = rankColor;
  ctx.font = '900 84px "Microsoft JhengHei", sans-serif';
  ctx.fillText(rank, x + (alignCenter ? w / 2 : 0), y);
  ctx.fillStyle = TEXT;
  ctx.font = '800 44px "Noto Serif TC", "Microsoft JhengHei", serif';
  drawWrapped(ctx, ending.title, alignCenter ? x + w / 2 : x, y + 56, w, 52, 2);
  const starText = state.profile.lifePalaceStars.length > 0 ? state.profile.lifePalaceStars.join('・') : '空宮借星';
  ctx.fillStyle = GOLD;
  ctx.font = '600 24px "Microsoft JhengHei", sans-serif';
  const tags = `${state.profile.nickname}　｜　${starText}　｜　${state.profile.fiveElementsClass}`;
  ctx.fillText(tags, x + (alignCenter ? w / 2 : 0), y + 138);
  if (state.flags.includes('karma_boss_conquered')) {
    const sx = alignCenter ? x + w / 2 + 170 : x + w - 95;
    const sy = y - 18;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.14);
    roundRect(ctx, -68, -26, 136, 52, 8);
    ctx.fillStyle = 'rgba(153, 27, 27, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#f5d896';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 22px "Noto Serif TC", "Microsoft JhengHei", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('逆天改命', 0, 1);
    ctx.restore();
  }
  ctx.restore();
}

const SCENARIO_BADGES: Record<string, string> = {
  'taipei-2027': '台北 2027・科技圈生存實錄',
  'ming-merchant': '大明商海・江南第一掌櫃',
  'cyber-2099': '霓虹九龍 2099・賽博命理師'
};

function renderPortrait(state: GameState, ending: EndingDefinition): HTMLCanvasElement {
  const W = 1080, H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  drawBackground(ctx, W, H);

  // 頂部：徽章 + 稱號（不印出生年月日）
  const badgeText = SCENARIO_BADGES[state.scenarioId] ?? state.scenarioId;
  drawScenarioBadge(ctx, W / 2 - 210, 46, badgeText, 420);
  drawTitleBlock(ctx, 80, 170, W - 160, ending.rank, ending, state, true);

  // 中段：雷達圖（左）＋ 雙折線圖（右）
  drawRadar(ctx, 285, 610, 132, state.stats);
  ctx.fillStyle = TEXT_DIM;
  ctx.font = '600 18px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('五維屬性', 285, 800);
  drawDualLine(ctx, 470, 430, 480, 360, state.historyResources, state.currencyUnit);

  // 高光年份（890..1430）
  ctx.fillStyle = GOLD;
  ctx.font = '800 26px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('三大命運轉折年', 70, 918);
  const highlights = pickHighlightYears(state, 3);
  highlights.forEach((hl, i) => drawHighlightCard(ctx, 70, 940 + i * 122, W - 140, 110, hl, state.currencyUnit));

  // 遺物膠囊列
  ctx.fillStyle = GOLD;
  ctx.font = '800 22px "Microsoft JhengHei", sans-serif';
  ctx.fillText('通關遺物', 70, 1336);
  drawRelicCapsules(ctx, 70, 1350, W - 140, state.relicIds);

  // 毒舌總評金框 + 品牌浮水印
  drawQuoteCard(ctx, 70, 1508, W - 140, 240, ending);
  drawWatermark(ctx, W, 1820);
  return canvas;
}

function renderLandscape(state: GameState, ending: EndingDefinition): HTMLCanvasElement {
  const W = 1200, H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  drawBackground(ctx, W, H);

  // 左欄 x 0..480
  const badgeText = SCENARIO_BADGES[state.scenarioId] ?? state.scenarioId;
  drawScenarioBadge(ctx, 40, 40, badgeText, 380);
  drawTitleBlock(ctx, 40, 150, 400, ending.rank, ending, state, false);
  drawRadar(ctx, 175, 420, 88, state.stats);
  ctx.fillStyle = TEXT_DIM;
  ctx.font = '600 15px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('五維屬性', 175, 540);
  ctx.fillStyle = GOLD;
  ctx.font = '700 17px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('通關遺物', 40, 575);
  drawRelicCapsules(ctx, 40, 585, 400, state.relicIds.slice(0, 6));

  // 分隔線
  ctx.strokeStyle = 'rgba(229, 193, 88, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(490, 36); ctx.lineTo(490, H - 36); ctx.stroke();

  // 右欄 x 500..1200
  drawDualLine(ctx, 505, 36, 655, 215, state.historyResources, state.currencyUnit);
  ctx.fillStyle = GOLD;
  ctx.font = '800 21px "Microsoft JhengHei", sans-serif';
  ctx.fillText('三大命運轉折年', 515, 285);
  const highlights = pickHighlightYears(state, 3);
  highlights.forEach((hl, i) => drawHighlightCard(ctx, 505, 295 + i * 78, 655, 70, hl, state.currencyUnit));
  drawQuoteCard(ctx, 505, 530, 655, 105, ending);
  drawWatermark(ctx, W - 330, H - 8);
  return canvas;
}

/** 繪製 9:16（1080×1920）或 16:9（1200×675）戰報 PNG 畫布。預設不含真實生辰。 */
export function renderReport(state: GameState, ending: EndingDefinition, aspect: ReportAspect = '9:16'): HTMLCanvasElement {
  return aspect === '9:16' ? renderPortrait(state, ending) : renderLandscape(state, ending);
}

export function downloadReport(state: GameState, ending: EndingDefinition, aspect: ReportAspect = '9:16'): void {
  const canvas = renderReport(state, ending, aspect);
  const link = document.createElement('a');
  const safeName = (state.profile.nickname || '旅人').replace(/[^\w一-鿿-]/g, '_');
  link.download = `ASTRA-ROGUE_${safeName}_${ending.rank}_${aspect === '9:16' ? '限動版' : '橫版'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
