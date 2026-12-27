import type { GameState } from '../types/game';
import { rollRelicDraft, addRelic } from '../engine/gameEngine';
import { icon } from './icons';
import { showToast } from './toast';
import type { Relic } from '../types/game';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const RARITY_LABEL: Record<string, string> = { COMMON: '尋常', RARE: '稀有', EPIC: '史詩', AWAKENED: '覺醒' };

/** 「星象機緣」遺物三選一（第 3／7 年底）。 */
export function openRelicDraft(state: GameState, onDone: (picked: Relic | null) => void): void {
  const picks = rollRelicDraft(state, 3);
  if (picks.length === 0) { onDone(null); return; }

  const overlay = el('div', 'draft-overlay');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '星象機緣：遺物三選一');

  const panel = el('div', 'draft-panel');
  const kicker = el('div', 'draft-kicker');
  kicker.appendChild(icon('star', 22));
  kicker.appendChild(el('span', undefined, '星象機緣'));
  panel.appendChild(kicker);
  panel.appendChild(el('h2', 'draft-title', '命運遞來三件遺物'));
  panel.appendChild(el('p', 'draft-sub', '依你此刻的屬性與資源缺口，挑一件帶走——這是你構築流派的關鍵一步。'));

  const row = el('div', 'draft-cards');
  for (const relic of picks) {
    const card = el('button', `draft-card rarity-${relic.rarity.toLowerCase()}`);
    card.type = 'button';
    card.appendChild(el('div', 'draft-card-icon', relic.icon));
    card.appendChild(el('div', 'draft-card-name', relic.name));
    card.appendChild(el('div', `relic-detail-rarity rarity-text-${relic.rarity.toLowerCase()}`, `${RARITY_LABEL[relic.rarity] ?? relic.rarity}・${relic.rarity}`));
    card.appendChild(el('p', 'draft-card-desc', relic.description));
    card.appendChild(el('span', 'draft-card-cta', '選擇此物'));
    card.addEventListener('click', () => {
      addRelic(state, relic.id);
      showToast(`已獲得遺物：${relic.name}`, { variant: 'success' });
      overlay.classList.remove('visible');
      document.body.classList.remove('no-scroll');
      window.setTimeout(() => overlay.remove(), 200);
      onDone(relic);
    });
    row.appendChild(card);
  }
  panel.appendChild(row);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => overlay.classList.add('visible'));
}
