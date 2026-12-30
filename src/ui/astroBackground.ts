/** 低干擾純 SVG/CSS 動態背景層：十二宮星圖同心圓與微弱星塵（pointer-events: none; z-index: 0）。 */

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [
    Math.round((cx + Math.cos(rad) * r) * 100) / 100,
    Math.round((cy + Math.sin(rad) * r) * 100) / 100
  ];
}

function buildOuterRingSvg(): string {
  const cx = 450;
  const cy = 450;
  const ticks: string[] = [];
  for (let i = 0; i < 72; i++) {
    const angle = i * 5;
    const isMajor = i % 6 === 0;
    const r1 = isMajor ? 392 : 408;
    const r2 = 424;
    const [x1, y1] = polar(cx, cy, r1, angle);
    const [x2, y2] = polar(cx, cy, r2, angle);
    ticks.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="${isMajor ? 1.4 : 0.7}" stroke-opacity="${isMajor ? 0.55 : 0.28}"/>`);
  }

  const spokes: string[] = [];
  const labels: string[] = [];
  for (let i = 0; i < 12; i++) {
    const angle = i * 30;
    const [x1, y1] = polar(cx, cy, 240, angle);
    const [x2, y2] = polar(cx, cy, 390, angle);
    spokes.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="0.8" stroke-opacity="0.22" stroke-dasharray="4 6"/>`);

    const [lx, ly] = polar(cx, cy, 366, angle + 15);
    labels.push(`<text x="${lx}" y="${ly}" fill="currentColor" fill-opacity="0.45" font-size="18" text-anchor="middle" dominant-baseline="central" font-family="serif">${BRANCHES[i]}</text>`);
  }

  const stars: string[] = [];
  for (let i = 0; i < 24; i++) {
    const angle = (i * 53 + 11) % 360;
    const r = 270 + ((i * 37) % 140);
    const [sx, sy] = polar(cx, cy, r, angle);
    const sr = 1.2 + (i % 3) * 0.8;
    stars.push(`<circle cx="${sx}" cy="${sy}" r="${sr}" fill="currentColor" fill-opacity="${0.25 + (i % 4) * 0.1}"/>`);
  }

  return `<svg viewBox="0 0 900 900" class="astro-ring astro-ring-outer" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="${cx}" cy="${cy}" r="424" fill="none" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.32"/>
    <circle cx="${cx}" cy="${cy}" r="390" fill="none" stroke="currentColor" stroke-width="0.9" stroke-opacity="0.26"/>
    <circle cx="${cx}" cy="${cy}" r="340" fill="none" stroke="currentColor" stroke-width="0.8" stroke-opacity="0.2"/>
    ${ticks.join('')}
    ${spokes.join('')}
    ${labels.join('')}
    ${stars.join('')}
  </svg>`;
}

function buildInnerRingSvg(): string {
  const cx = 450;
  const cy = 450;
  const polyPts: string[] = [];
  const nodes: string[] = [];
  for (let i = 0; i < 12; i++) {
    const [x, y] = polar(cx, cy, 232, i * 30);
    polyPts.push(`${x},${y}`);
    nodes.push(`<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 3.2 : 2}" fill="currentColor" fill-opacity="0.4"/>`);
  }
  const innerStarPts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 156 : 74;
    const [x, y] = polar(cx, cy, r, i * 45);
    innerStarPts.push(`${x},${y}`);
  }

  return `<svg viewBox="0 0 900 900" class="astro-ring astro-ring-inner" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="${cx}" cy="${cy}" r="244" fill="none" stroke="currentColor" stroke-width="1.1" stroke-opacity="0.3" stroke-dasharray="10 6"/>
    <polygon points="${polyPts.join(' ')}" fill="none" stroke="currentColor" stroke-width="0.8" stroke-opacity="0.22"/>
    <polygon points="${innerStarPts.join(' ')}" fill="none" stroke="currentColor" stroke-width="0.9" stroke-opacity="0.22"/>
    <circle cx="${cx}" cy="${cy}" r="110" fill="none" stroke="currentColor" stroke-width="0.8" stroke-opacity="0.2"/>
    <circle cx="${cx}" cy="${cy}" r="36" fill="none" stroke="currentColor" stroke-width="1" stroke-opacity="0.28"/>
    ${nodes.join('')}
  </svg>`;
}

function buildStardust(): string {
  const dots: string[] = [];
  for (let i = 0; i < 36; i++) {
    const left = (i * 29 + 7) % 100;
    const top = (i * 43 + 13) % 100;
    const size = 1.5 + (i % 3) * 1.1;
    const delay = ((i * 0.7) % 6).toFixed(1);
    const dur = (4.5 + (i % 4) * 1.4).toFixed(1);
    dots.push(`<span class="astro-dust" style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;animation-delay:${delay}s;animation-duration:${dur}s"></span>`);
  }
  return dots.join('');
}

/** 初始化一次全局動態背景層（防重複掛載）。 */
export function ensureAstroBackground(): void {
  if (document.querySelector('.astro-bg')) return;
  const layer = document.createElement('div');
  layer.className = 'astro-bg no-print';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `<div class="astro-bg-center">${buildOuterRingSvg()}${buildInnerRingSvg()}</div>${buildStardust()}`;
  document.body.prepend(layer);
}
