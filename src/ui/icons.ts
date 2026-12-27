/** 全站線性 SVG 圖示（24×24、stroke=currentColor、1.6px），取代系統 Unicode 符號與 Emoji。 */

const PATHS: Record<string, string> = {
  star: '<path d="M12 2.5l2.95 6.1 6.7.9-4.9 4.7 1.2 6.7L12 18.4 6.05 21l1.2-6.7L2.35 9.6l6.7-.9L12 2.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  sun: '<circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2v3.2M12 18.8V22M2 12h3.2M18.8 12H22M4.2 4.2l2.3 2.3M17.5 17.5l2.3 2.3M19.8 4.2l-2.3 2.3M6.5 17.5l-2.3 2.3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  moon: '<path d="M20 14.6A8.5 8.5 0 1 1 9.4 4a7 7 0 0 0 10.6 10.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  sfxOn: '<path d="M4 10v4h4l5 4V6l-5 4H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M16.5 9.5a3.6 3.6 0 0 1 0 5M19 7a7 7 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  sfxOff: '<path d="M4 10v4h4l5 4V6l-5 4H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M17 10l5 5M22 10l-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  reroll: '<path d="M4 9a8 8 0 0 1 14.3-3.3M20 15a8 8 0 0 1-14.3 3.3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M18.5 2.5v3.6h-3.6M5.5 21.5v-3.6h3.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  help: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9.6 9.4a2.6 2.6 0 0 1 5 .9c0 1.7-2.1 2.1-2.5 3.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="17" r="0.4" fill="currentColor" stroke="currentColor" stroke-width="1.4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  cash: '<circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  heart: '<path d="M12 20s-6.8-4.6-9.3-9.4C1.4 7.6 4 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.6 1.1-1.5 2.7-2.6 4.7-2.6 3.3 0 5.9 3.1 4.6 6.1C18.8 15.4 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  brain: '<path d="M12 5a4 4 0 0 0-4 4 4 4 0 0 0-2.3 3.6A4 4 0 0 0 8 16a4 4 0 0 0 4 3.5M12 5a4 4 0 0 1 4 4 4 4 0 0 1 2.3 3.6A4 4 0 0 1 16 16a4 4 0 0 1-4 3.5M12 5v14.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  megaphone: '<path d="M4 10.5v3a1 1 0 0 0 1 1h2l2.5 4h2l-2-4 9 3.2a1 1 0 0 0 1.3-1.3L16.5 4.8a1 1 0 0 0-1.4-.7L9 7H5a1 1 0 0 0-1 1z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>',
  gem: '<path d="M7 4h10l4 6-9 11L3 10l4-6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 10h18M9.5 4L8 10l4 11M14.5 4L16 10l-4 11" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
  codex: '<path d="M5 4h14a1 1 0 0 1 1 1v15l-4-2.2L12 20l-4-2.2L4 20V5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 8.5h6M9 12h6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  print: '<path d="M7 8V3h10v5M7 17H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  download: '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 19h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  scroll: '<path d="M7 4h13v13a3 3 0 0 1-3 3H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 9h7M10 13h7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
  info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="8" r="0.4" fill="currentColor" stroke="currentColor" stroke-width="1.3"/>',
  briefcase: '<rect x="3" y="8" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  people: '<circle cx="8.5" cy="8.5" r="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.5 19.5a5 5 0 0 1 10 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="16" cy="9.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M15.5 14.6a4.2 4.2 0 0 1 5 3.9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  karmaWheel: '<circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 3.4v4M12 16.6v4M3.4 12h4M16.6 12h4M5.9 5.9l2.8 2.8M15.3 15.3l2.8 2.8M18.1 5.9l-2.8 2.8M8.7 15.3l-2.8 2.8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
  feather: '<path d="M20 4c-6 0-12 5-13.5 13.5L20 4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 17C10 12 14 9 18 6.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>'
};

export type IconName = keyof typeof PATHS;

/** 建立 SVG 圖示元素（離線內嵌，零外部請求）。color 走 currentColor。 */
export function icon(name: IconName, size = 20): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = PATHS[name];
  return svg;
}

/** 帶圖示的按鈕內容： icon + 文字（文字仍走 textContent 防 XSS）。 */
export function withIcon(btn: HTMLElement, name: IconName, text: string, iconSize = 18): void {
  const label = document.createElement('span');
  label.textContent = text;
  btn.replaceChildren(icon(name, iconSize), label);
}
