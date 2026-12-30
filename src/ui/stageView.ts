import type { EventCard, EventChoice, GameState, ResourceKey, StatKey } from '../types/game';
import {
  EVENTS_PER_YEAR,
  TOTAL_YEARS,
  STAT_LABEL,
  getEffectiveStats,
  explainRate,
  ensureRelicState,
  eventPalaces,
  isBlindModeActive,
  isChoiceVisible,
  isEmptyPalaceEvent,
  isKarmaBondReady,
  matchedDifficultyRules
} from '../engine/gameEngine';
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
  onActivateZiwei: () => void;
  onToggleKarmaBond: () => void;
  onToggleTianjiBlind: () => void;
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
  CASH: { iconName: 'cash', label: '資金', zero: '資金歸零兩年將破產結算（連兩年資金 < -100 直接出局）。' },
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

function relicStatusSuffix(state: GameState, relicId: string): string {
  const rs = ensureRelicState(state);
  const yIdx = state.currentYearIndex;
  switch (relicId) {
    case 'pojun-seal':
      if (rs.pojunBoostYearIndex === yIdx) return ' (下年豪賭+15%)';
      if (rs.pojunBoostYearIndex !== null && yIdx === rs.pojunBoostYearIndex + 1) return ' (豪賭+15%生效中)';
      return '';
    case 'tianliang-talisman':
      return ` (護身×${rs.tianliangCharges})`;
    case 'taiyin-ledger':
      return ` (陰影+${Math.min(24, Math.round(rs.taiyinShadow))}%)`;
    case 'lianzhen-pact':
      if (rs.lianzhenStreak >= 2) return ` (連勝×${rs.lianzhenStreak})`;
      if (rs.lianzhenStreak === 1) return ' (1勝)';
      return '';
    case 'ziwei-edict':
      if (rs.ziweiShiftedYearIndex === yIdx && rs.ziweiShiftedPalace) return ` (${rs.ziweiShiftedPalace}扛忌)`;
      return '';
    case 'broken-abacus':
      if (rs.abacusBoostActiveYearIndex === yIdx) return ' (本年財經+8)';
      if (rs.abacusFinBoostFromYearIndex === yIdx) return ' (下年財經+8)';
      return '';
    case 'tianji-meter':
      return rs.tianjiBlindMode ? ' (盲測中)' : '';
    case 'karma-bond':
      if (rs.karmaBondArmed) return ' (已上膛)';
      if (rs.karmaBacklashDueYearIndex !== null) return ' (反噬倒數)';
      return '';
    default:
      return '';
  }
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
      const status = relicStatusSuffix(state, id);
      const chip = el('button', `relic-chip relic-chip-btn rarity-${relic.rarity.toLowerCase()}`, `${relic.icon} ${relic.name}${status}`);
      chip.type = 'button';
      chip.setAttribute('aria-label', `查看遺物：${relic.name}${status}`);
      chip.addEventListener('click', () => openRelicPopover(id, chip));
      relicRow.appendChild(chip);
    }
    hud.appendChild(relicRow);
  }
}

function renderYearIntro(section: HTMLElement, state: GameState, callbacks: StageCallbacks): void {
  const hs = state.currentHoroscope;
  const rs = ensureRelicState(state);
  const card = el('div', 'year-intro-card');
  card.appendChild(el('div', 'year-intro-kicker', `— 第 ${state.currentYearIndex + 1} 年 —`));
  card.appendChild(el('h2', 'year-intro-title', `${hs.stemBranch}年・${hs.decadalName}`));
  card.appendChild(el('p', 'year-intro-text', hs.yearModifierText));

  const mods = (Object.entries(hs.statModifiers) as Array<[StatKey, number]>).filter(([, value]) => value !== 0);
  const cancelled = hs.cancelledStats ?? [];
  if (mods.length > 0 || cancelled.length > 0) {
    const modRow = el('div', 'year-intro-mods');
    for (const [key, value] of mods) {
      modRow.appendChild(el('span', `mod-chip ${value > 0 ? 'mod-up' : 'mod-down'}`, `${STAT_LABEL[key]} ${value > 0 ? '+' : ''}${value}`));
    }
    for (const key of cancelled) {
      modRow.appendChild(el('span', 'mod-chip mod-neutral', `${STAT_LABEL[key]}・吉凶相抵`));
    }
    card.appendChild(modRow);
  }

  if (state.relicIds.includes('ziwei-edict')) {
    const shiftedHere = rs.ziweiShiftedYearIndex === state.currentYearIndex && rs.ziweiShiftedPalace;
    const edictBtn = el(
      'button',
      `btn year-edict-btn${shiftedHere ? ' is-active' : ' btn-ghost'}`,
      shiftedHere
        ? `💮 已敕令【${rs.ziweiShiftedPalace}】扛下本年流忌（該宮翻車懲罰雙倍）`
        : '💮 啟動紫微敕令：將本年流忌轉移至強勢宮位扛傷'
    );
    edictBtn.type = 'button';
    edictBtn.disabled = Boolean(shiftedHere);
    if (!shiftedHere) {
      edictBtn.addEventListener('click', callbacks.onActivateZiwei);
    }
    card.appendChild(edictBtn);
  }

  const btn = el('button', 'btn btn-primary btn-large', '展開本年命運 →');
  btn.type = 'button';
  btn.addEventListener('click', callbacks.onBeginYear);
  card.appendChild(btn);
  section.appendChild(card);
}

interface OmenMeta {
  label: string;
  approx: string;
  cls: string;
}

function omenForRate(rate: number): OmenMeta {
  if (rate >= 80) return { label: '大吉', approx: '約八九成把握', cls: 'omen-great' };
  if (rate >= 65) return { label: '吉象', approx: '約七成把握', cls: 'omen-good' };
  if (rate >= 50) return { label: '平盤', approx: '約五六成把握', cls: 'omen-even' };
  if (rate >= 35) return { label: '凶險', approx: '約三四成把握', cls: 'omen-risk' };
  return { label: '大凶', approx: '不足三成把握', cls: 'omen-bad' };
}

function rateBreakdownText(state: GameState, choice: EventChoice, event: EventCard): string {
  const d = explainRate(state, choice, event);
  if (!d || !choice.checkStat) return '確定結果';
  const eff = getEffectiveStats(state)[d.checkStat];
  const pieces = [`面板 ${eff.base}`];
  if (eff.yearBonus) pieces.push(`流年 ${signed(eff.yearBonus)}`);
  if (eff.relicBonus) pieces.push(`遺物 ${signed(eff.relicBonus)}`);
  if (eff.mirrored) pieces.push('鏡像適應 ×0.8');
  const trait = d.traitPart ? `＋天賦 ${d.traitPart}` : '';
  const bonus = d.bonusPart ? `＋規則加成 ${signed(d.bonusPart)}` : '';
  const extra = d.notes.length > 0 ? `｜${d.notes.join('・')}` : '';
  return `有效${STAT_LABEL[d.checkStat]} ${d.effStat}（${pieces.join('・')}）→ 基準 60 ${signed(d.statPart)}${trait}${bonus} ＝ 預估勝率 ${d.successRate}%（難度 ${d.difficulty}，大成功 ≤ ${d.critThreshold}）${extra}`;
}

function attachParallaxTilt(card: HTMLElement): void {
  const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reduced) return;

  card.addEventListener('pointermove', (e: PointerEvent) => {
    const rect = card.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const tiltY = Math.max(-2.2, Math.min(2.2, nx * 4.4));
    const tiltX = Math.max(-2.2, Math.min(2.2, -ny * 4.4));
    card.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
    card.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
    card.classList.add('is-tilting');
  });
  card.addEventListener('pointerleave', () => {
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
    card.classList.remove('is-tilting');
  });
}

function renderEventCard(section: HTMLElement, state: GameState, aiEnabled: boolean, callbacks: StageCallbacks): void {
  const event = state.currentEvent;
  if (!event) {
    section.appendChild(el('p', 'empty-hint', '本年事件抽取完畢。'));
    return;
  }

  const rs = ensureRelicState(state);
  const blindMode = isBlindModeActive(state);
  const bondReady = isKarmaBondReady(state);
  const meta = CATEGORY_META[event.category] ?? { label: '命運抉擇', iconName: 'scroll' as IconName, tone: 'cat-daily' };

  // 操作列：重抽天機 + 業力債券簿 / 天機變數儀開關
  const actions = el('div', 'stage-actions');
  if (state.relicIds.includes('karma-bond')) {
    const canBond = state.resources.HP > 15;
    const bondBtn = el('button', `btn btn-ghost btn-icon relic-toggle-btn${bondReady ? ' is-armed' : ''}`, '📕 業力透支（-15 健康・鎖定大成功）');
    bondBtn.type = 'button';
    bondBtn.disabled = !canBond;
    bondBtn.setAttribute('aria-pressed', bondReady ? 'true' : 'false');
    bondBtn.title = canBond ? '下次檢定扣除 15 健康並鎖定 100% 大成功，2 年內必遭業力反噬' : '健康不足 16，無法透支';
    bondBtn.addEventListener('click', callbacks.onToggleKarmaBond);
    actions.appendChild(bondBtn);
  }
  if (state.relicIds.includes('tianji-meter')) {
    const blindBtn = el('button', `btn btn-ghost btn-icon relic-toggle-btn${blindMode ? ' is-blind' : ''}`, '🎛️ 盲測擲骰（大成功 +12%）');
    blindBtn.type = 'button';
    blindBtn.setAttribute('aria-pressed', blindMode ? 'true' : 'false');
    blindBtn.title = '隱藏把握成數與算式詳情，僅看吉凶燈號，大成功門檻放寬 +12%';
    blindBtn.addEventListener('click', callbacks.onToggleTianjiBlind);
    actions.appendChild(blindBtn);
  }
  const reroll = el('button', 'btn btn-ghost btn-icon reroll-btn', '');
  reroll.type = 'button';
  reroll.disabled = state.rerollsLeft <= 0;
  reroll.title = state.rerollsLeft > 0 ? '消耗 1 次重抽天機，重新抽取事件' : '本局重抽次數已用盡';
  withIcon(reroll, 'reroll', `重抽天機 ×${state.rerollsLeft}`, 17);
  reroll.addEventListener('click', callbacks.onReroll);
  actions.appendChild(reroll);
  section.appendChild(actions);

  const card = el('article', `event-card category-${event.category.toLowerCase().replace('_', '-')}`);
  attachParallaxTilt(card);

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

  // 因果鏈幕次與宮位標籤
  const palaces = eventPalaces(event);
  if (event.arcId || palaces.length > 0) {
    const arcBar = el('div', 'event-arc-bar');
    if (event.arcId && event.stage) {
      arcBar.appendChild(el('span', 'event-arc-badge', `因果長線・第 ${event.stage} 幕`));
    }
    for (const p of palaces) {
      arcBar.appendChild(el('span', 'event-palace-tag', p));
    }
    card.appendChild(arcBar);
  }

  // 動態規則／難度提示橫幅
  const bannerNotes: string[] = [];
  for (const rule of matchedDifficultyRules(state, event)) {
    bannerNotes.push(rule.note);
  }
  if (rs.tanlangDoubleCritEventId === event.id) {
    bannerNotes.push('🎲 貪狼博弈生效：本次大成功獎勵 ×2');
  }
  if (state.relicIds.includes('empty-mirror') && isEmptyPalaceEvent(state, event)) {
    bannerNotes.push('🪞 空宮借星鏡生效：改以最高屬性檢定，無勉強達成');
  }
  if (rs.ziweiShiftedYearIndex === state.currentYearIndex && rs.ziweiShiftedPalace && palaces.includes(rs.ziweiShiftedPalace)) {
    bannerNotes.push(`💮 紫微敕令扛傷宮位：${rs.ziweiShiftedPalace}翻車懲罰雙倍`);
  }
  if (bannerNotes.length > 0) {
    const ruleBanner = el('div', 'event-rule-banner');
    for (const text of bannerNotes) {
      ruleBanner.appendChild(el('span', 'event-rule-pill', text));
    }
    card.appendChild(ruleBanner);
  }

  card.appendChild(el('h2', 'event-title', event.title));
  card.appendChild(el('p', 'event-body', event.body));

  const choiceList = el('div', 'choice-list');
  const visibleChoices = event.choices.filter(c => isChoiceVisible(state, c));

  for (const choice of visibleChoices) {
    const isFlagHidden = !!(
      (choice.requireAnyFlags && choice.requireAnyFlags.length > 0) ||
      (choice.requiredFlags && choice.requiredFlags.length > 0)
    );
    const isRelicHidden = !!choice.requiredRelicId;
    const hidden = isFlagHidden || isRelicHidden;

    const item = el('div', 'choice-item');
    const row = el('div', 'choice-row');

    const btn = el('button', `choice-btn ${STYLE_CLASS[choice.styleTag] ?? ''}${hidden ? ' choice-hidden' : ''}`);
    btn.type = 'button';
    const top = el('div', 'choice-top');
    top.append(el('span', 'choice-style', choice.styleTag), el('span', 'choice-label', choice.label));
    btn.appendChild(top);

    const metaRow = el('div', 'choice-meta');
    let drawer: HTMLDivElement | null = null;

    if (choice.checkStat) {
      const rate = explainRate(state, choice, event);
      const statDisplay = rate ? STAT_LABEL[rate.checkStat] : STAT_LABEL[choice.checkStat];
      metaRow.appendChild(el('span', 'choice-stat', `檢定 ${statDisplay}${rate?.mirroredEmpty ? '（借星）' : ''}`));
      if (bondReady) {
        const badge = el('span', 'choice-omen omen-great');
        badge.append(el('span', 'omen-dot'), el('span', undefined, '天命鎖定・必成大成功'));
        metaRow.appendChild(badge);
      } else if (rate) {
        const omen = omenForRate(rate.successRate);
        const badge = el('span', `choice-omen ${omen.cls}`);
        badge.append(
          el('span', 'omen-dot'),
          el('span', undefined, blindMode ? omen.label : `${omen.label}・${omen.approx}`)
        );
        metaRow.appendChild(badge);
      }
      if (!blindMode) {
        drawer = el('div', 'choice-rate-drawer', rateBreakdownText(state, choice, event));
        drawer.hidden = true;
      }
    } else {
      metaRow.appendChild(el('span', 'choice-stat choice-certain', '確定結果'));
    }
    if (isFlagHidden) metaRow.appendChild(el('span', 'choice-relic-tag', '因果解鎖'));
    else if (isRelicHidden) metaRow.appendChild(el('span', 'choice-relic-tag', '遺物加持'));

    btn.appendChild(metaRow);
    btn.addEventListener('click', () => { playCardFlip(); callbacks.onChoice(choice); });
    row.appendChild(btn);

    if (drawer) {
      const infoBtn = el('button', 'choice-info-btn');
      infoBtn.type = 'button';
      infoBtn.setAttribute('aria-expanded', 'false');
      infoBtn.setAttribute('aria-label', `查看「${choice.label}」勝率算式`);
      infoBtn.title = '展開／收合勝率算式';
      infoBtn.appendChild(icon('info', 18));
      const targetDrawer = drawer;
      infoBtn.addEventListener('click', () => {
        const nextOpen = targetDrawer.hidden;
        targetDrawer.hidden = !nextOpen;
        infoBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        infoBtn.classList.toggle('active', nextOpen);
      });
      row.appendChild(infoBtn);
    }

    item.appendChild(row);
    if (drawer) item.appendChild(drawer);
    choiceList.appendChild(item);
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

let cleanupHudScroll: (() => void) | null = null;

export function renderStage(container: HTMLElement, state: GameState, aiEnabled: boolean, callbacks: StageCallbacks): void {
  if (cleanupHudScroll) {
    cleanupHudScroll();
    cleanupHudScroll = null;
  }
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

  let compact = false;
  const syncHudCompact = () => {
    if (!hud.isConnected) {
      if (cleanupHudScroll) {
        cleanupHudScroll();
        cleanupHudScroll = null;
      }
      return;
    }
    const y = window.scrollY;
    if (!compact && y > 76) {
      compact = true;
      hud.classList.add('hud-compact');
    } else if (compact && y < 20) {
      compact = false;
      hud.classList.remove('hud-compact');
    }
  };
  window.addEventListener('scroll', syncHudCompact, { passive: true });
  cleanupHudScroll = () => window.removeEventListener('scroll', syncHudCompact);
  syncHudCompact();
}
