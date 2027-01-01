import type { Relic } from '../types/game';
import { ARCHETYPE_META, getRelic } from '../data/relics';
import { getRelicSellValue, getRelicShopPrice } from '../engine/gameEngine';
import { icon } from './icons';

const RARITY_LABEL: Record<string, string> = {
  COMMON: '尋常', RARE: '稀有', EPIC: '史詩', AWAKENED: '覺醒'
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

let activePopover: HTMLElement | null = null;

function closeActive(): void {
  activePopover?.remove();
  activePopover = null;
  document.removeEventListener('click', onDocClick, true);
  document.removeEventListener('keydown', onKey);
}

function onKey(e: KeyboardEvent): void {
  if (e.key === 'Escape') closeActive();
}
function onDocClick(e: MouseEvent): void {
  if (activePopover && !activePopover.contains(e.target as Node)) closeActive();
}

/** 建立「新遺物卡」（獲得演出／Popover 共用）。 */
export function buildRelicCard(relic: Relic, opts: { compact?: boolean } = {}): HTMLDivElement {
  const card = el('div', `relic-detail-card rarity-${relic.rarity.toLowerCase()}${opts.compact ? ' compact' : ''}`);
  const iconWrap = el('div', 'relic-detail-icon', relic.icon);
  const body = el('div', 'relic-detail-body');
  body.append(
    el('div', 'relic-detail-name', relic.name),
    el('div', `relic-detail-rarity rarity-text-${relic.rarity.toLowerCase()}`, `${RARITY_LABEL[relic.rarity] ?? relic.rarity}信物`)
  );
  if (relic.archetypes && relic.archetypes.length > 0) {
    const archRow = el('div', 'market-arch-row');
    for (const a of relic.archetypes) {
      archRow.appendChild(el('span', 'arch-mini-tag', ARCHETYPE_META[a].shortName));
    }
    body.appendChild(archRow);
  }
  body.appendChild(el('p', 'relic-detail-desc', relic.description));
  if (relic.rarity !== 'AWAKENED') {
    body.appendChild(el('div', 'relic-detail-price', `星市參考價 ${getRelicShopPrice(relic)} ／ 變賣 ${getRelicSellValue(relic)}`));
  }
  card.append(iconWrap, body);
  return card;
}

/** 點擊遺物 Badge → 浮動詳情卡（桌面 Pop-over、手機 Bottom Sheet，純 CSS 控制）。 */
export function openRelicPopover(relicId: string, anchor: HTMLElement): void {
  closeActive();
  const relic = getRelic(relicId);
  if (!relic) return;
  const pop = el('div', 'relic-popover');
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', `遺物：${relic.name}`);
  pop.appendChild(buildRelicCard(relic));
  const closeBtn = el('button', 'relic-popover-close');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', '關閉');
  closeBtn.appendChild(icon('close', 16));
  closeBtn.addEventListener('click', closeActive);
  pop.appendChild(closeBtn);
  document.body.appendChild(pop);
  activePopover = pop;

  const rect = anchor.getBoundingClientRect();
  const isMobile = window.matchMedia('(max-width: 720px)').matches;
  if (isMobile) {
    pop.classList.add('as-sheet');
  } else {
    pop.style.position = 'fixed';
    pop.style.top = `${Math.min(window.innerHeight - 210, rect.bottom + 10)}px`;
    pop.style.left = `${Math.max(12, Math.min(window.innerWidth - 340, rect.left))}px`;
  }

  document.addEventListener('click', onDocClick, true);
  document.addEventListener('keydown', onKey);
}
