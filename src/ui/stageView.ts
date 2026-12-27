import type { EventChoice, GameState, ResourceKey, StatKey } from '../types/game';
import { EVENTS_PER_YEAR, TOTAL_YEARS } from '../engine/gameEngine';
import { getRelic } from '../data/relics';
import { playCardFlip } from '../audio/synthSfx';

export interface StageCallbacks {
  onBeginYear: () => void;
  onChoice: (choice: EventChoice) => void;
  onFreeAction: (text: string) => void;
  onReroll: () => void;
  onOpenCodex: () => void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const CATEGORY_LABEL: Record<string, string> = {
  CAREER: '事業線', WEALTH: '財富線', RELATIONSHIP: '人和線',
  HEALTH: '身心線', KARMA_TRIAL: '化忌試煉', BLACK_SWAN: '黑天鵝'
};

const STYLE_CLASS: Record<string, string> = {
  '穩健': 'style-steady', '豪賭': 'style-gamble', '巧思': 'style-clever',
  '人情': 'style-people', '硬剛': 'style-hard', '秘策': 'style-secret'
};

function statChip(label: string, value: number, tone: string): HTMLSpanElement {
  const chip = el('span', `hud-chip ${tone}`);
  chip.append(el('span', 'hud-chip-label', label), el('span', 'hud-chip-value', String(Math.round(value))));
  return chip;
}

function resourceChip(icon: string, label: string, value: number, unit: string, key: ResourceKey): HTMLSpanElement {
  const chip = el('span', `resource-chip res-${key.toLowerCase()}`);
  chip.title = label;
  const v = Math.round(value);
  chip.append(el('span', 'resource-icon', icon), el('span', 'resource-value', `${v}${key === 'CASH' ? unit : ''}`));
  if (v < 0) chip.classList.add('resource-negative');
  return chip;
}

function renderHud(hud: HTMLElement, state: GameState, callbacks: StageCallbacks): void {
  const hs = state.currentHoroscope;

  // 年份與干支
  const yearBlock = el('div', 'hud-year');
  yearBlock.append(
    el('div', 'hud-year-index', `第 ${state.currentYearIndex + 1} / ${TOTAL_YEARS} 年`),
    el('div', 'hud-stem', `${hs.year}・${hs.stemBranch}（虛歲 ${hs.lunarAge}）`),
    el('div', 'hud-decadal', hs.decadalName)
  );

  // 流年四化條
  const horo = el('div', 'horoscope-bar');
  const badges: Array<[string, string, string]> = [
    ['祿', `${hs.luStar}→${hs.luPalace}`, 'horo-lu'],
    ['權', `${hs.quanStar}→${hs.quanPalace}`, 'horo-quan'],
    ['科', `${hs.keStar}→${hs.kePalace}`, 'horo-ke'],
    ['忌', `${hs.jiStar}→${hs.jiPalace}`, 'horo-ji']
  ];
  for (const [tag, text, cls] of badges) {
    const b = el('span', `horo-badge ${cls}`);
    b.append(el('b', undefined, tag), el('span', undefined, text));
    horo.appendChild(b);
  }
  horo.title = hs.yearModifierText;

  // 五維 + 資源
  const stats = el('div', 'hud-stats');
  ([['DEC', '決斷'], ['FIN', '財經'], ['SOC', '社交'], ['WIL', '意志'], ['LUK', '氣運']] as Array<[StatKey, string]>)
    .forEach(([key, label]) => stats.appendChild(statChip(label, state.stats[key], `stat-${key.toLowerCase()}`)));

  const resources = el('div', 'hud-resources');
  resources.appendChild(resourceChip('💰', '現金', state.resources.CASH, state.currencyUnit, 'CASH'));
  resources.appendChild(resourceChip('❤️', '血量', state.resources.HP, '', 'HP'));
  resources.appendChild(resourceChip('🧠', '心智', state.resources.SAN, '', 'SAN'));
  resources.appendChild(resourceChip('📣', '聲望', state.resources.REP, '', 'REP'));

  // 進度與按鈕
  const right = el('div', 'hud-right');
  const dots = el('div', 'year-dots');
  dots.setAttribute('aria-label', '本年進度');
  for (let i = 0; i < EVENTS_PER_YEAR; i++) {
    const dot = el('span', `year-dot${i < state.eventsCompletedThisYear ? ' filled' : ''}`);
    dots.appendChild(dot);
  }
  const reroll = el('button', 'btn btn-ghost btn-icon', `✦ 重抽 ×${state.rerollsLeft}`);
  reroll.type = 'button';
  reroll.disabled = state.rerollsLeft <= 0;
  reroll.addEventListener('click', callbacks.onReroll);
  const codex = el('button', 'btn btn-ghost btn-icon', '☰ 命運圖鑑');
  codex.type = 'button';
  codex.addEventListener('click', callbacks.onOpenCodex);
  right.append(dots, reroll, codex);

  hud.append(yearBlock, horo, stats, resources, right);

  // 覺醒徽章與遺物列
  if (state.karmaAwakened) {
    const awaken = el('div', 'karma-awaken-badge', '☉ 化忌已覺醒 — 命運之手開始鬆動');
    hud.appendChild(awaken);
  }
  if (state.relicIds.length > 0) {
    const relicRow = el('div', 'relic-row');
    for (const id of state.relicIds) {
      const relic = getRelic(id);
      if (!relic) continue;
      const chip = el('span', `relic-chip rarity-${relic.rarity.toLowerCase()}`, `${relic.icon} ${relic.name}`);
      chip.title = relic.description;
      relicRow.appendChild(chip);
    }
    hud.appendChild(relicRow);
  }
}

function renderYearIntro(section: HTMLElement, state: GameState, callbacks: StageCallbacks): void {
  const hs = state.currentHoroscope;
  const card = el('div', 'year-intro-card');
  card.appendChild(el('div', 'year-intro-kicker', `— 第 ${state.currentYearIndex + 1} 年 —`));
  card.appendChild(el('h2', 'year-intro-title', `${hs.stemBranch}年・${hs.decadalName}`));
  card.appendChild(el('p', 'year-intro-text', hs.yearModifierText));

  const mods = Object.entries(hs.statModifiers) as Array<[StatKey, number]>;
  if (mods.length > 0) {
    const modRow = el('div', 'year-intro-mods');
    for (const [key, value] of mods) {
      const chip = el('span', `mod-chip ${value >= 0 ? 'mod-up' : 'mod-down'}`, `${key} ${value >= 0 ? '+' : ''}${value}`);
      modRow.appendChild(chip);
    }
    card.appendChild(modRow);
  }

  const btn = el('button', 'btn btn-primary btn-large', '展開本年命運 →');
  btn.type = 'button';
  btn.addEventListener('click', callbacks.onBeginYear);
  card.appendChild(btn);
  section.appendChild(card);
}

function renderEventCard(section: HTMLElement, state: GameState, aiEnabled: boolean, callbacks: StageCallbacks): void {
  const event = state.currentEvent;
  if (!event) {
    section.appendChild(el('p', 'empty-hint', '本年事件抽取完畢。'));
    return;
  }

  const card = el('article', `event-card category-${event.category.toLowerCase().replace('_', '-')}`);
  const cardHead = el('div', 'event-head');
  cardHead.appendChild(el('span', 'event-category', CATEGORY_LABEL[event.category] ?? event.category));
  if (event.category === 'KARMA_TRIAL') cardHead.appendChild(el('span', 'trial-badge', '生年化忌的試煉'));
  card.appendChild(cardHead);
  card.appendChild(el('h2', 'event-title', event.title));
  card.appendChild(el('p', 'event-body', event.body));

  const choiceList = el('div', 'choice-list');
  const visibleChoices = event.choices.filter(c => {
    if (c.requiredRelicId && !state.relicIds.includes(c.requiredRelicId)) return false;
    if (c.requiredMinCash !== undefined && state.resources.CASH < c.requiredMinCash) return false;
    return true;
  });
  for (const choice of visibleChoices) {
    const hidden = !!choice.requiredRelicId;
    const btn = el('button', `choice-btn ${STYLE_CLASS[choice.styleTag] ?? ''}${hidden ? ' choice-hidden' : ''}`);
    btn.type = 'button';
    const top = el('div', 'choice-top');
    top.append(el('span', 'choice-style', choice.styleTag), el('span', 'choice-label', choice.label));
    btn.appendChild(top);
    const meta = el('div', 'choice-meta');
    if (choice.checkStat) {
      meta.appendChild(el('span', 'choice-stat', `檢定 ${choice.checkStat}・難度 ${choice.difficulty ?? 60}`));
    } else {
      meta.appendChild(el('span', 'choice-stat choice-certain', '確定結果'));
    }
    if (hidden) meta.appendChild(el('span', 'choice-relic-tag', '✦ 遺物加持'));
    btn.appendChild(meta);
    btn.addEventListener('click', () => { playCardFlip(); callbacks.onChoice(choice); });
    choiceList.appendChild(btn);
  }
  card.appendChild(choiceList);

  if (aiEnabled) {
    const free = el('div', 'free-action');
    free.appendChild(el('label', 'field-label', '✦ 自由破格行動（AI 說書人即時裁判）'));
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'text-input free-action-input';
    input.maxLength = 80;
    input.placeholder = '例：我直接把辭呈拍在 CEO 桌上，要求全員加薪…';
    const submit = el('button', 'btn btn-accent', '擲出破格行動');
    submit.type = 'button';
    submit.addEventListener('click', () => {
      const text = input.value.trim();
      if (text.length < 4) { input.focus(); return; }
      callbacks.onFreeAction(text);
    });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') submit.click(); });
    free.append(input, submit);
    card.appendChild(free);
  }

  section.appendChild(card);
}

export function renderStage(container: HTMLElement, state: GameState, aiEnabled: boolean, callbacks: StageCallbacks): void {
  container.replaceChildren();

  const hud = el('header', 'hud');
  renderHud(hud, state, callbacks);
  container.appendChild(hud);

  const section = el('section', 'stage-body');
  if (state.phase === 'YEAR_INTRO') {
    renderYearIntro(section, state, callbacks);
  } else {
    renderEventCard(section, state, aiEnabled, callbacks);
  }
  container.appendChild(section);
}
