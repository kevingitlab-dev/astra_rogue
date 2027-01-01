import type { GameState, Relic } from '../types/game';
import { DEFAULT_MAX_RELIC_SLOTS, addRelic, rollRelicDraft, standardRelicIds } from '../engine/gameEngine';
import { ARCHETYPE_META } from '../data/relics';
import { icon } from './icons';
import { showToast } from './toast';
import { mountLockedModal } from './modalFocus';
import { openRelicSwapModal } from './starMarketView';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const RARITY_LABEL: Record<string, string> = { COMMON: '尋常', RARE: '稀有', EPIC: '史詩', AWAKENED: '覺醒' };

export interface RelicDraftOptions {
  minRarity?: 'RARE' | 'EPIC';
  title?: string;
  subtitle?: string;
}

/** 遺物三選一彈窗（小限試煉全勝獎勵／通用草案，支援滿 5 格替換）。 */
export function openRelicDraft(state: GameState, onDone: (picked: Relic | null) => void, opts: RelicDraftOptions = {}): void {
  const picks = rollRelicDraft(state, 3, { minRarity: opts.minRarity });
  if (picks.length === 0) { onDone(null); return; }

  const overlay = el('div', 'draft-overlay');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', opts.title ?? '星象機緣：遺物三選一');

  const panel = el('div', 'draft-panel');
  const kicker = el('div', 'draft-kicker');
  kicker.appendChild(icon('star', 22));
  kicker.appendChild(el('span', undefined, opts.minRarity === 'RARE' ? '小限凱旋・稀有信物' : '星象機緣'));
  panel.appendChild(kicker);
  panel.appendChild(el('h2', 'draft-title', opts.title ?? '命運遞來三件信物'));
  panel.appendChild(el('p', 'draft-sub', opts.subtitle ?? '挑一件帶走——湊齊同流派兩件或三件即可啟動強大套裝羈絆。'));

  const row = el('div', 'draft-cards');
  let lock: ReturnType<typeof mountLockedModal> | null = null;
  const closeOverlay = () => {
    overlay.classList.remove('visible');
    lock?.release();
    window.setTimeout(() => overlay.remove(), 200);
  };

  for (const relic of picks) {
    const card = el('button', `draft-card rarity-${relic.rarity.toLowerCase()}`);
    card.type = 'button';
    card.appendChild(el('div', 'draft-card-icon', relic.icon));
    card.appendChild(el('div', 'draft-card-name', relic.name));
    card.appendChild(el('div', `relic-detail-rarity rarity-text-${relic.rarity.toLowerCase()}`, `${RARITY_LABEL[relic.rarity] ?? relic.rarity}信物`));
    if (relic.archetypes && relic.archetypes.length > 0) {
      const archRow = el('div', 'market-arch-row');
      for (const a of relic.archetypes) {
        archRow.appendChild(el('span', 'arch-mini-tag', ARCHETYPE_META[a].shortName));
      }
      card.appendChild(archRow);
    }
    card.appendChild(el('p', 'draft-card-desc', relic.description));
    card.appendChild(el('span', 'draft-card-cta', '選擇此物'));
    card.addEventListener('click', () => {
      const maxSlots = state.maxRelicSlots ?? DEFAULT_MAX_RELIC_SLOTS;
      if (relic.rarity !== 'AWAKENED' && standardRelicIds(state).length >= maxSlots) {
        closeOverlay();
        openRelicSwapModal(
          state,
          relic,
          (oldId) => {
            addRelic(state, relic.id, { replaceRelicId: oldId });
            showToast(`已替換並獲得遺物：${relic.name}`, { variant: 'success' });
            onDone(relic);
          },
          () => onDone(null)
        );
        return;
      }
      addRelic(state, relic.id);
      showToast(`已獲得遺物：${relic.name}`, { variant: 'success' });
      closeOverlay();
      onDone(relic);
    });
    row.appendChild(card);
  }
  panel.appendChild(row);
  overlay.appendChild(panel);
  lock = mountLockedModal(overlay, {
    activeClass: 'visible'
  });
}
