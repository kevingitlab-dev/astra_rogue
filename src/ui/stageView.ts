import type { EventChoice, GameState, ResourceKey, StatKey } from '../types/game';
import { EVENTS_PER_YEAR, TOTAL_YEARS, getEffectiveStats, explainRate, STAT_LABEL } from '../engine/gameEngine';
import { getRelic } from '../data/relics';
import { playCardFlip } from '../audio/synthSfx';
import { icon, withIcon, type IconName } from './icons';
import { openRelicPopover } from './relicPopover';
import { showToast } from './toast';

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

const CATEGORY_META: Record<string, { label: string; iconName: IconName; tone: string }> = {
  CAREER: { label: '事業線', iconName: 'briefcase', tone: 'cat-career' },
  WEALTH: { label: '財富線', iconName: 'cash', tone: 'cat-wealth' },
  RELATIONSHIP: { label: '人和線', iconName: 'people', tone: 'cat-relationship' },
  HEALTH: { label: '身心線', iconName: 'heart', tone: 'cat-health' },
  KARMA_TRIAL: { label: '化忌試煉', iconName: 'karmaWheel', tone: 'cat-karma' },
  BLACK_SWAN: { label: '黑天鵝', iconName: 'feather', tone: 'cat-swan' }
};

const STYLE_CLASS: Record<string, string> = {
  '穩健': 'style-steady', '豪賭': 'style-gamble', '巧思': 'style-clever',
  '人情': 'style-people', '硬剛': 'style-hard', '秘策': 'style-secret'
};

const RESOURCE_META: Record<ResourceKey, { iconName: IconName; label: string; zero: string }> = {
  CASH: { iconName: 'cash', label: '資金', zero: '資金歸零兩年將破產結算（連兩年 CASH < -100 直接出局）。' },
  HP: { iconName: 'heart', label: '健康', zero: '健康歸零即倒下——「過勞 VIP 病房常客」提前落幕。' },
  SAN: { iconName: 'brain', label: '心智', zero: '心智歸零即崩潰——「社畜燃盡・原地躺平」提前落幕。' },
  REP: { iconName: 'megaphone', label: '聲望', zero: '聲望歸零不會死亡，但你將再無人為你背書——結局評級大打折扣。' }
};

function signed(n: number): string {
  return n >= 0 ? `+${n}` : String(n);
}

function statChip(key: StatKey, breakdown: { base: number; relicBonus: number; yearBonus: number; total: number; mirrored: boolean }): HTMLSpanElement {
  const chip = el('span', `hud-chip stat-${key.toLowerCase()}`);
  const delta = breakdown.total - breakdown.base;
  chip.title = `${STAT_LABEL[key]}：基礎 ${breakdown.base}・流年 ${signed(breakdown.yearBonus)}・遺物 ${signed(breakdown.relicBonus)}${breakdown.mirrored ? '・鏡像適應 ×0.8' : ''}＝ ${breakdown.total}`;
  chip.appendChild(el('span', 'hud-chip-label', STAT_LABEL[key]));
  chip.appendChild(el('span', 'hud-chip-value', String(Math.round(breakdown.total))));
  if (delta !== 0) {
    chip.appendChild(el('span', `hud-chip-delta ${delta > 0 ? 'delta-up' : 'delta-down'}`, `(${signed(delta)})`));
  }
  return chip;
}

function resourceChip(key: ResourceKey, value: number, unit: string): HTMLButtonElement {
  const meta = RESOURCE_META[key];
  const chip = el('button', `resource-chip res-${key.toLowerCase()}`);
  chip.type = 'button';
  chip.title = meta.zero;
  chip.append(icon(meta.iconName, 17), el('span', 'resource-label', meta.label), el('span', 'resource-value', `${Math.round(value)}${key === 'CASH' ? unit : ''}`));
  if (Math.round(value) < 0) chip.classList.add('resource-negative');
  chip.addEventListener('click', () => showToast(meta.zero, { variant: 'info', durationMs: 5000 }));
  return chip;
}

function renderHud(hud: HTMLElement, state: GameState): void {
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

  // 五維（顯示有效值＝面板＋流年＋遺物）
  const effective = getEffectiveStats(state);
  const stats = el('div', 'hud-stats');
  (['DEC', 'FIN', 'SOC', 'WIL', 'LUK'] as StatKey[]).forEach(key => stats.appendChild(statChip(key, effective[key])));

  const resources = el('div', 'hud-resources');
  resources.appendChild(resourceChip('CASH', state.resources.CASH, state.currencyUnit));
  resources.appendChild(resourceChip('HP', state.resources.HP, ''));
  resources.appendChild(resourceChip('SAN', state.resources.SAN, ''));
  resources.appendChild(resourceChip('REP', state.resources.REP, ''));

  // 本年進度圓點
  const right = el('div', 'hud-right');
  const dots = el('div', 'year-dots');
  dots.setAttribute('aria-label', '本年進度');
  for (let i = 0; i < EVENTS_PER_YEAR; i++) {
    dots.appendChild(el('span', `year-dot${i < state.eventsCompletedThisYear ? ' filled' : ''}`));
  }
  right.appendChild(dots);

  hud.append(yearBlock, horo, stats, resources, right);

  if (state.karmaAwakened) {
    hud.appendChild(el('div', 'karma-awaken-badge', '化忌已覺醒 — 命運之手開始鬆動'));
  }
  if (state.relicIds.length > 0) {
    const relicRow = el('div', 'relic-row');
    for (const id of state.relicIds) {
      const relic = getRelic(id);
      if (!relic) continue;
      const chip = el('button', `relic-chip relic-chip-btn rarity-${relic.rarity.toLowerCase()}`, `${relic.icon} ${relic.name}`);
      chip.type = 'button';
      chip.setAttribute('aria-label', `查看遺物：${relic.name}`);
      chip.addEventListener('click', () => openRelicPopover(id, chip));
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
      modRow.appendChild(el('span', `mod-chip ${value >= 0 ? 'mod-up' : 'mod-down'}`, `${STAT_LABEL[key]} ${value >= 0 ? '+' : ''}${value}`));
    }
    card.appendChild(modRow);
  }

  const btn = el('button', 'btn btn-primary btn-large', '展開本年命運 →');
  btn.type = 'button';
  btn.addEventListener('click', callbacks.onBeginYear);
  card.appendChild(btn);
  section.appendChild(card);
}

function winRateClass(rate: number): string {
  if (rate >= 70) return 'rate-high';
  if (rate >= 45) return 'rate-mid';
  return 'rate-low';
}

function rateBreakdownText(state: GameState, choice: EventChoice): string {
  const d = explainRate(state, choice);
  if (!d || !choice.checkStat) return '確定結果';
  const eff = getEffectiveStats(state)[choice.checkStat];
  const pieces = [`面板 ${eff.base}`];
  if (eff.yearBonus) pieces.push(`流年 ${signed(eff.yearBonus)}`);
  if (eff.relicBonus) pieces.push(`遺物 ${signed(eff.relicBonus)}`);
  if (eff.mirrored) pieces.push('鏡像適應 ×0.8');
  const trait = d.traitPart ? `＋天賦 ${d.traitPart}` : '';
  return `有效${STAT_LABEL[choice.checkStat]} ${d.effStat}（${pieces.join('・')}）→ 60 ${signed(d.statPart)}${trait} ＝ 勝率 ${d.successRate}%`;
}

function renderEventCard(section: HTMLElement, state: GameState, aiEnabled: boolean, callbacks: StageCallbacks): void {
  const event = state.currentEvent;
  if (!event) {
    section.appendChild(el('p', 'empty-hint', '本年事件抽取完畢。'));
    return;
  }

  const meta = CATEGORY_META[event.category] ?? { label: '命運抉擇', iconName: 'scroll' as IconName, tone: 'cat-daily' };

  // 操作列（重抽天機移到這裡，保持頂欄單排清爽）
  const actions = el('div', 'stage-actions');
  const reroll = el('button', 'btn btn-ghost btn-icon reroll-btn', '');
  reroll.type = 'button';
  reroll.disabled = state.rerollsLeft <= 0;
  reroll.title = state.rerollsLeft > 0 ? '消耗 1 次重抽天機，重新抽取事件' : '本局重抽次數已用盡';
  withIcon(reroll, 'reroll', `重抽天機 ×${state.rerollsLeft}`, 17);
  reroll.addEventListener('click', callbacks.onReroll);
  actions.appendChild(reroll);
  section.appendChild(actions);

  const card = el('article', `event-card category-${event.category.toLowerCase().replace('_', '-')}`);

  // 分類情境插圖（純 CSS 漸層＋SVG 紋章，無外部圖片）
  const art = el('div', `event-art ${meta.tone}`);
  art.setAttribute('aria-hidden', 'true');
  art.appendChild(icon(meta.iconName, 84));
  card.appendChild(art);

  const cardHead = el('div', 'event-head');
  const catBadge = el('span', 'event-category');
  catBadge.append(icon(meta.iconName, 14), el('span', undefined, meta.label));
  cardHead.appendChild(catBadge);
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
    const metaRow = el('div', 'choice-meta');
    if (choice.checkStat) {
      metaRow.appendChild(el('span', 'choice-stat', `檢定 ${STAT_LABEL[choice.checkStat]}・難度 ${choice.difficulty ?? 60}`));
      const rate = explainRate(state, choice);
      if (rate) {
        metaRow.appendChild(el('span', `choice-rate ${winRateClass(rate.successRate)}`, `勝率 ${rate.successRate}%`));
      }
    } else {
      metaRow.appendChild(el('span', 'choice-stat choice-certain', '確定結果'));
    }
    if (hidden) metaRow.appendChild(el('span', 'choice-relic-tag', '遺物加持'));
    btn.appendChild(metaRow);
    if (choice.checkStat) {
      btn.appendChild(el('div', 'choice-rate-breakdown', rateBreakdownText(state, choice)));
    }
    btn.addEventListener('click', () => { playCardFlip(); callbacks.onChoice(choice); });
    choiceList.appendChild(btn);
  }
  card.appendChild(choiceList);

  if (aiEnabled) {
    const free = el('div', 'free-action');
    free.appendChild(el('label', 'field-label', '自由破格行動（AI 說書人即時裁判）'));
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
  renderHud(hud, state);
  container.appendChild(hud);

  const section = el('section', 'stage-body');
  if (state.phase === 'YEAR_INTRO') {
    renderYearIntro(section, state, callbacks);
  } else {
    renderEventCard(section, state, aiEnabled, callbacks);
  }
  container.appendChild(section);
}
