/** 副本主視覺：純內嵌 SVG 場景插畫（零外部圖片請求、零 CORS 污染）。 */

function svgScene(inner: string): string {
  return `<svg viewBox="0 0 640 220" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>
<linearGradient id="skyA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a1c"/><stop offset="0.62" stop-color="#101f3f"/><stop offset="1" stop-color="#1b2d55"/></linearGradient>
<radialGradient id="glowA" cx="0.5" cy="0.32" r="0.75"><stop offset="0" stop-color="#e5c158" stop-opacity="0.32"/><stop offset="1" stop-color="#e5c158" stop-opacity="0"/></radialGradient>
<linearGradient id="riverA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e5c158" stop-opacity="0.12"/><stop offset="0.5" stop-color="#7dd3fc" stop-opacity="0.3"/><stop offset="1" stop-color="#e5c158" stop-opacity="0.12"/></linearGradient>
</defs><rect width="640" height="220" fill="url(#skyA)"/><rect width="640" height="220" fill="url(#glowA)"/>${inner}</svg>`;
}

const STARS = Array.from({ length: 42 }, (_, i) => {
  const x = (i * 149 + 37) % 640;
  const y = (i * 89 + 23) % 96;
  const r = (i % 3) * 0.55 + 0.7;
  const o = 0.35 + (i % 5) * 0.14;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe9a8" opacity="${o.toFixed(2)}"/>`;
}).join('');

export const SCENARIO_ART: Record<'taipei-2027' | 'ming-merchant' | 'cyber-2099', string> = {
  'taipei-2027': svgScene(`
    ${STARS}
    <line x1="90" y1="18" x2="290" y2="64" stroke="#e5c158" stroke-opacity="0.4" stroke-width="1"/><line x1="290" y1="64" x2="470" y2="26" stroke="#e5c158" stroke-opacity="0.4" stroke-width="1"/><line x1="470" y1="26" x2="590" y2="78" stroke="#e5c158" stroke-opacity="0.4" stroke-width="1"/>
    <polygon points="332,208 344,148 356,148 368,208" fill="#0a1330" stroke="#3b5b8f" stroke-width="1"/>
    <polygon points="336,148 342,118 358,118 364,148" fill="#0a1330" stroke="#3b5b8f" stroke-width="1"/>
    <polygon points="340,118 346,96 354,96 360,118" fill="#0a1330" stroke="#3b5b8f" stroke-width="1"/>
    <rect x="346" y="66" width="8" height="32" fill="#0a1330" stroke="#3b5b8f" stroke-width="1"/>
    <polygon points="350,40 353,66 347,66" fill="#e5c158" opacity="0.9"/>
    <rect x="180" y="120" width="66" height="88" fill="#0b1531" stroke="#31507f" stroke-width="1"/>
    <rect x="420" y="104" width="80" height="104" fill="#0b1531" stroke="#31507f" stroke-width="1"/>
    <rect x="96" y="150" width="58" height="58" fill="#0d1836" stroke="#2b4770" stroke-width="1"/>
    <rect x="522" y="146" width="52" height="62" fill="#0d1836" stroke="#2b4770" stroke-width="1"/>
    ${Array.from({ length: 70 }, (_, i) => {
      const x = [190, 197, 204, 212, 220, 230, 430, 438, 446, 455, 465, 476, 487, 104, 112, 122, 132, 142, 530, 540, 552, 560][i % 22] + (i * 7) % 6;
      const y = [132, 152, 172, 190, 124, 142, 162, 182, 198, 114, 136, 158, 182, 160, 180, 152, 174, 192, 158, 178, 196, 166][i % 22];
      return `<rect x="${x}" y="${y}" width="4" height="5" fill="${i % 4 === 0 ? '#ffd98a' : '#7dd3fc'}" opacity="${0.45 + (i % 3) * 0.25}"/>`;
    }).join('')}
    <path d="M0 208 H640 V220 H0 Z" fill="url(#riverA)"/>`),
  'ming-merchant': svgScene(`
    ${STARS}
    <circle cx="320" cy="66" r="30" fill="none" stroke="#e5c158" stroke-opacity="0.85" stroke-width="1.4"/>
    <circle cx="320" cy="66" r="21" fill="none" stroke="#e5c158" stroke-opacity="0.5" stroke-width="1"/>
    <circle cx="320" cy="66" r="5" fill="#e5c158" opacity="0.85"/>
    <line x1="320" y1="22" x2="320" y2="110" stroke="#e5c158" stroke-opacity="0.5"/><line x1="266" y1="66" x2="374" y2="66" stroke="#e5c158" stroke-opacity="0.5"/><line x1="281" y1="27" x2="359" y2="105" stroke="#e5c158" stroke-opacity="0.3"/><line x1="359" y1="27" x2="281" y2="105" stroke="#e5c158" stroke-opacity="0.3"/>
    <path d="M150 168 L220 150 L400 150 L470 168 Q400 190 320 190 Q240 190 150 168 Z" fill="#131003" stroke="#8a6a1c" stroke-width="1.4"/>
    <path d="M255 150 L268 92 L292 150" fill="#1a1507" stroke="#a16207" stroke-width="1.2"/>
    <path d="M315 150 L330 84 L356 150" fill="#201a08" stroke="#ca8a04" stroke-width="1.2"/>
    <path d="M380 150 L392 104 L414 150" fill="#1a1507" stroke="#a16207" stroke-width="1.2"/>
    <path d="M330 84 L330 60" stroke="#e5c158" stroke-width="1.2"/><circle cx="330" cy="56" r="3" fill="#e5c158"/>
    <path d="M0 196 Q80 188 160 196 T320 196 T480 196 T640 196 V220 H0 Z" fill="#0b1020" stroke="#31507f" stroke-width="1"/>
    <path d="M40 206 H600" stroke="#e5c158" stroke-opacity="0.25" stroke-dasharray="6 10"/>`),
  'cyber-2099': svgScene(`
    ${STARS}
    <polygon points="120,208 132,120 158,120 172,208" fill="#0d0a1e" stroke="#a21caf" stroke-width="1.2"/>
    <polygon points="210,208 224,64 252,64 268,208" fill="#0d0a1e" stroke="#d946ef" stroke-width="1.2"/>
    <polygon points="300,208 312,140 336,140 348,208" fill="#0d0a1e" stroke="#22d3ee" stroke-width="1.2"/>
    <polygon points="392,208 408,88 436,88 452,208" fill="#0d0a1e" stroke="#e879f9" stroke-width="1.2"/>
    <polygon points="492,208 502,132 522,132 532,208" fill="#0d0a1e" stroke="#22d3ee" stroke-width="1.2"/>
    <rect x="232" y="20" width="12" height="46" fill="#f0abfc" opacity="0.85"/>
    <path d="M238 20 L238 4 M232 10 H244" stroke="#f0abfc" stroke-width="1.4"/>
    ${Array.from({ length: 40 }, (_, i) => {
      const x = [132, 143, 152, 160, 224, 234, 244, 255, 312, 322, 330, 408, 418, 428, 438, 502, 511, 519][i % 18];
      const y = [140, 160, 180, 196, 88, 112, 138, 166, 156, 178, 108, 128, 152, 178, 196, 150, 172, 192][i % 18];
      const colors = ['#f0abfc', '#22d3ee', '#e5c158', '#e879f9'];
      return `<rect x="${x}" y="${y}" width="5" height="6" fill="${colors[i % 4]}" opacity="${0.4 + (i % 4) * 0.2}"/>`;
    }).join('')}
    <polygon points="60,208 580,208 640,160 640,220 0,220 0,160" fill="#08061a" opacity="0.55"/>
    <path d="M0 214 H640" stroke="#22d3ee" stroke-opacity="0.35" stroke-dasharray="2 8"/>`)
};
