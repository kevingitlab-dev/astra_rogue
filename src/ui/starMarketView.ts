import type { GameState, Relic, StatKey } from '../types/game';
import {
  DEFAULT_MAX_RELIC_SLOTS,
  STAT_LABEL,
  buyMarketOffer,
  getMarketPriceMultiplier,
  getRelicById,
  getRelicSellValue,
  refreshStarMarket,
  sellRelic,
  standardRelicIds
} from '../engine/gameEngine';
import { ARCHETYPE_META } from '../data/relics';
import { sfxMarketBuy } from '../audio/synthSfx';
import { mountLockedModal } from './modalFocus';
import { showToast } from './toast';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const RARITY_LABEL: Record<string, string> = {
  COMMON: '尋常', RARE: '稀有', EPIC: '史詩', AWAKENED: '覺醒'
};

/** 滿 5 格標準信物時彈出的替換確認窗（星市購買與 Boss 獎勵共用）。 */
export function openRelicSwapModal(
  state: GameState,
  incomingRelic: Relic,
  onReplace: (oldRelicId: string) => void,
  onCancel?: () => void
): void {
  const overlay = el('div', 'draft-overlay');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '信物槽位已滿：替換信物');

  const panel = el('div', 'draft-panel swap-panel');
  panel.appendChild(el('div', 'draft-kicker', '信物已滿（5 / 5）'));
  panel.appendChild(el('h2', 'draft-title', `選擇一件舊信物替換「${incomingRelic.name}」`));
  panel.appendChild(el('p', 'draft-sub', `${incomingRelic.icon} ${incomingRelic.name}：${incomingRelic.description}（覺醒遺物不佔槽位）`));

  const list = el('div', 'swap-list');
  let lock: ReturnType<typeof mountLockedModal> | null = null;
  const close = () => {
    overlay.classList.remove('visible');
    lock?.release();
    window.setTimeout(() => overlay.remove(), 200);
  };

  for (const id of standardRelicIds(state)) {
    const relic = getRelicById(id);
    if (!relic) continue;
    const btn = el('button', `swap-card rarity-${relic.rarity.toLowerCase()}`);
    btn.type = 'button';
    btn.append(
      el('div', 'swap-card-icon', relic.icon),
      el('div', 'swap-card-name', relic.name),
      el('div', 'swap-card-desc', relic.description),
      el('span', 'swap-card-cta', '棄置並替換')
    );
    btn.addEventListener('click', () => {
      close();
      onReplace(id);
    });
    list.appendChild(btn);
  }
  panel.appendChild(list);

  const cancelBtn = el('button', 'btn btn-ghost swap-cancel', '取消（保留原信物）');
  cancelBtn.type = 'button';
  cancelBtn.addEventListener('click', () => {
    close();
    onCancel?.();
  });
  panel.appendChild(cancelBtn);

  overlay.appendChild(panel);
  lock = mountLockedModal(overlay, {
    activeClass: 'visible',
    onEscape: () => {
      close();
      onCancel?.();
    }
  });
}

export interface StarMarketCallbacks {
  onMutated: () => void;
  onLeave: () => void;
}

export function renderStarMarket(section: HTMLElement, state: GameState, callbacks: StarMarketCallbacks): void {
  const market = state.marketState;
  if (!market) {
    section.appendChild(el('p', 'empty-hint', '星市已收攤。'));
    return;
  }

  const unit = state.currencyUnit;
  const maxSlots = state.maxRelicSlots ?? DEFAULT_MAX_RELIC_SLOTS;
  const stdIds = standardRelicIds(state);
  const priceMult = getMarketPriceMultiplier(state);

  const wrap = el('div', 'market-panel');

  // 頂部標題與資訊
  const head = el('div', 'market-head');
  const titleGroup = el('div', 'market-title-group');
  titleGroup.append(
    el('div', 'market-kicker', market.source === 'MANDATORY' ? '流年關鍵星市・整裝出發' : '化祿宮・星市商機'),
    el('h2', 'market-title', '流年星市')
  );
  const badges = el('div', 'market-badges');
  badges.appendChild(el('span', 'market-cash-pill', `目前資金：${Math.round(state.resources.CASH)}${unit}`));
  if (priceMult < 0.99) badges.appendChild(el('span', 'market-mod-pill is-discount', '紫府武相(3/3)：商品 8 折'));
  if ((state.ascensionLevel ?? 0) >= 4) badges.appendChild(el('span', 'market-mod-pill is-markup', '天劫【銀根緊縮】：售價 +20%'));
  titleGroup.appendChild(badges);

  const topActions = el('div', 'market-top-actions');
  const refreshBtn = el('button', 'btn btn-ghost btn-small', `刷新貨架（-${market.refreshCostCash}${unit}）`);
  refreshBtn.type = 'button';
  refreshBtn.disabled = state.resources.CASH < market.refreshCostCash;
  refreshBtn.addEventListener('click', () => {
    const res = refreshStarMarket(state);
    if (res.ok) sfxMarketBuy();
    showToast(res.message, { variant: res.ok ? 'success' : 'warn' });
    callbacks.onMutated();
  });
  const leaveBtn = el('button', 'btn btn-primary btn-small', '離開星市 →');
  leaveBtn.type = 'button';
  leaveBtn.addEventListener('click', () => callbacks.onLeave());
  topActions.append(refreshBtn, leaveBtn);

  head.append(titleGroup, topActions);
  wrap.appendChild(head);

  // 5 格商品貨架
  const grid = el('div', 'market-grid');
  for (const offer of market.offers) {
    const card = el('div', `market-card${offer.sold ? ' is-sold' : ''}`);
    const canAfford = state.resources.CASH >= offer.priceCash;

    if (offer.kind === 'RELIC' && offer.relicId) {
      const relic = getRelicById(offer.relicId);
      if (relic) {
        card.classList.add(`rarity-${relic.rarity.toLowerCase()}`);
        card.appendChild(el('div', 'market-card-icon', relic.icon));
        card.appendChild(el('div', 'market-card-name', relic.name));
        card.appendChild(el('div', `relic-detail-rarity rarity-text-${relic.rarity.toLowerCase()}`, `${RARITY_LABEL[relic.rarity] ?? relic.rarity}信物`));
        if (relic.archetypes && relic.archetypes.length > 0) {
          const archRow = el('div', 'market-arch-row');
          for (const a of relic.archetypes) {
            archRow.appendChild(el('span', 'arch-mini-tag', ARCHETYPE_META[a].shortName));
          }
          card.appendChild(archRow);
        }
        card.appendChild(el('p', 'market-card-desc', relic.description));
        const buyBtn = el('button', 'btn btn-primary btn-small market-buy-btn', offer.sold ? '已售出' : `購買（${offer.priceCash}${unit}）`);
        buyBtn.type = 'button';
        buyBtn.disabled = offer.sold || !canAfford;
        buyBtn.addEventListener('click', () => {
          if (stdIds.length >= maxSlots) {
            openRelicSwapModal(state, relic, (oldId) => {
              const res = buyMarketOffer(state, offer.id, { replaceRelicId: oldId });
              if (res.ok) sfxMarketBuy();
              showToast(res.message, { variant: res.ok ? 'success' : 'warn' });
              callbacks.onMutated();
            });
            return;
          }
          const res = buyMarketOffer(state, offer.id);
          if (res.ok) sfxMarketBuy();
          showToast(res.message, { variant: res.ok ? 'success' : 'warn' });
          callbacks.onMutated();
        });
        card.appendChild(buyBtn);
      }
    } else if (offer.kind === 'STAT_TRAIN') {
      card.classList.add('market-card-service');
      card.appendChild(el('div', 'market-card-icon', '⭐'));
      card.appendChild(el('div', 'market-card-name', offer.label));
      card.appendChild(el('p', 'market-card-desc', offer.description));
      const statSel = document.createElement('select');
      statSel.className = 'text-input market-stat-select';
      statSel.setAttribute('aria-label', '選擇修煉屬性');
      (['DEC', 'FIN', 'SOC', 'WIL', 'LUK'] as StatKey[]).forEach(k => {
        const opt = document.createElement('option');
        opt.value = k;
        opt.textContent = `${STAT_LABEL[k]}（目前 ${state.stats[k]} → ${Math.min(95, state.stats[k] + 4)}）`;
        statSel.appendChild(opt);
      });
      card.appendChild(statSel);
      const buyBtn = el(
        'button',
        'btn btn-accent btn-small market-buy-btn',
        offer.sold ? '本年已修煉' : `修煉（${offer.priceCash}${unit}）`
      );
      buyBtn.type = 'button';
      buyBtn.disabled = offer.sold || !canAfford;
      buyBtn.addEventListener('click', () => {
        const res = buyMarketOffer(state, offer.id, { statKey: statSel.value as StatKey });
        if (res.ok) sfxMarketBuy();
        showToast(res.message, { variant: res.ok ? 'success' : 'warn' });
        callbacks.onMutated();
      });
      card.appendChild(buyBtn);
    } else {
      const iconMap: Record<string, string> = { HEAL_HP: '💊', HEAL_SAN: '🍵', BUY_REROLL: '🔄' };
      card.classList.add('market-card-service');
      card.appendChild(el('div', 'market-card-icon', iconMap[offer.kind] ?? '🎁'));
      card.appendChild(el('div', 'market-card-name', offer.label));
      card.appendChild(el('p', 'market-card-desc', offer.description));
      const buyBtn = el('button', 'btn btn-accent btn-small market-buy-btn', offer.sold ? '已售出' : `購買（${offer.priceCash}${unit}）`);
      buyBtn.type = 'button';
      buyBtn.disabled = offer.sold || !canAfford;
      buyBtn.addEventListener('click', () => {
        const res = buyMarketOffer(state, offer.id);
        if (res.ok) sfxMarketBuy();
        showToast(res.message, { variant: res.ok ? 'success' : 'warn' });
        callbacks.onMutated();
      });
      card.appendChild(buyBtn);
    }
    grid.appendChild(card);
  }
  wrap.appendChild(grid);

  // 出售既有信物管理區
  const sellBox = el('div', 'market-sell-box');
  sellBox.appendChild(el('h3', 'market-sell-title', `持有信物管理（${stdIds.length} / ${maxSlots} 格・可半價變賣）`));
  if (stdIds.length === 0) {
    sellBox.appendChild(el('p', 'market-sell-empty', '目前沒有可出售的標準信物。'));
  } else {
    const sellRow = el('div', 'market-sell-row');
    for (const id of stdIds) {
      const relic = getRelicById(id);
      if (!relic) continue;
      const val = getRelicSellValue(relic);
      const pill = el('div', `market-sell-item rarity-${relic.rarity.toLowerCase()}`);
      pill.append(el('span', 'sell-item-name', `${relic.icon} ${relic.name}`));
      const sellBtn = el('button', 'btn btn-ghost btn-small sell-btn', `出售 +${val}${unit}`);
      sellBtn.type = 'button';
      sellBtn.addEventListener('click', () => {
        const res = sellRelic(state, id);
        if (res.ok) sfxMarketBuy();
        showToast(res.message, { variant: res.ok ? 'info' : 'warn' });
        callbacks.onMutated();
      });
      pill.appendChild(sellBtn);
      sellRow.appendChild(pill);
    }
    sellBox.appendChild(sellRow);
  }
  wrap.appendChild(sellBox);

  section.appendChild(wrap);
}
