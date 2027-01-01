import type { EventCard, EventChoice, FateWagerType, GameState, PalaceNode, ResourceKey, StatKey } from '../types/game';
import {
  DEFAULT_MAX_RELIC_SLOTS,
  EVENTS_PER_YEAR,
  RESOURCE_LABEL,
  STAT_LABEL,
  TOTAL_YEARS,
  awakenedRelicIds,
  checkChoiceGate,
  ensureRelicState,
  eventPalaces,
  explainRate,
  getActiveSynergies,
  getEffectiveStats,
  getSelectedPalaceNode,
  getWagerAvailability,
  isBlindModeActive,
  isChoiceVisible,
  isEmptyPalaceEvent,
  isKarmaBondReady,
  matchedDifficultyRules,
  standardRelicIds
} from '../engine/gameEngine';
import { getRelic } from '../data/relics';
import { playCardFlip, sfxPalaceSelect, sfxWagerToggle } from '../audio/synthSfx';
import { icon, withIcon, type IconName } from './icons';
import { openRelicPopover } from './relicPopover';
import { renderStarMarket } from './starMarketView';
import { showToast } from './toast';

export interface StageCallbacks {
  onBeginYear: () => void;
  onSelectPalace: (node: PalaceNode) => void;
  onChoice: (choice: EventChoice) => void;
  onFreeAction: (text: string) => void;
  onReroll: () => void;
  onActivateZiwei: () => void;
  onToggleKarmaBond: () => void;
  onToggleTianjiBlind: () => void;
  onSetFateWager: (wagerType: FateWagerType, vitalityTarget?: 'HP' | 'SAN') => void;
  onActivateNatalSkill: () => void;
  onMarketMutated: () => void;
  onLeaveMarket: () => void;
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
  CASH: { iconName: 'cash', label: '資金', zero: '資金連續兩年低於破產門檻將提前結算。' },
  HP: { iconName: 'heart', label: '健康', zero: '健康歸零即倒下——「過勞 VIP 病房常客」提前落幕。' },
  SAN: { iconName: 'brain', label: '心智', zero: '心智歸零即崩潰——提前落幕或觸發隱藏結局。' },
  REP: { iconName: 'megaphone', label: '聲望', zero: '聲望代表人脈與背書，可作為「動用人脈」與門檻資源。' }
};

const MUTAGEN_META: Record<PalaceNode['mutagenType'], { label: string; cls: string }> = {
  LU: { label: '化祿', cls: 'palace-lu' },
  QUAN: { label: '化權', cls: 'palace-quan' },
  KE: { label: '化科', cls: 'palace-ke' },
  JI: { label: '化忌', cls: 'palace-ji' },
  REST: { label: '休整', cls: 'palace-rest' }
};

function signed(n: number): string {
  return n >= 0 ? `+${n}` : String(n);
}

function formatDeltaSummary(delta: Partial<Record<ResourceKey, number>> | undefined, unit: string): string {
  if (!delta) return '無變化';
  const parts: string[] = [];
  for (const k of ['CASH', 'HP', 'SAN', 'REP'] as ResourceKey[]) {
    const v = delta[k];
    if (!v) continue;
    parts.push(`${RESOURCE_LABEL[k]} ${signed(v)}${k === 'CASH' ? unit : ''}`);
  }
  return parts.length > 0 ? parts.join('・') : '無變化';
}

function statChip(key: StatKey, breakdown: { base: number; relicBonus: number; yearBonus: number; total: number; mirrored: boolean }): HTMLSpanElement {
  const chip = el('span', `hud-chip stat-${key.toLowerCase()}`);
  const delta = breakdown.total - breakdown.base;
  chip.title = `${STAT_LABEL[key]}：基礎 ${breakdown.base}・流年 ${signed(breakdown.yearBonus)}・遺物 ${signed(breakdown.relicBonus)}${breakdown.mirrored ? '・屬性借鏡' : ''}＝ ${breakdown.total}`;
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
  chip.addEventListener('click', () => showToast(meta.zero, { variant: 'info', durationMs: 4200 }));
  return chip;
}

function relicStatusSuffix(state: GameState, relicId: string): string {
  const rs = ensureRelicState(state);
  const yIdx = state.currentYearIndex;
  switch (relicId) {
    case 'pojun-seal':
      if (rs.pojunBoostYearIndex === yIdx) return ' (下年豪賭+15%)';
      if (rs.pojunBoostYearIndex !== null && yIdx === rs.pojunBoostYearIndex + 1) return ' (豪賭+15%)';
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
      if (rs.abacusBoostActiveYearIndex === yIdx) return ' (財經+8)';
      if (rs.abacusFinBoostFromYearIndex === yIdx) return ' (下年財經+8)';
      return '';
    case 'tianji-meter':
      return rs.tianjiBlindMode ? ' (盲測)' : '';
    case 'karma-bond':
      if (rs.karmaBondArmed) return ' (上膛)';
      if (rs.karmaBacklashDueYearIndex !== null) return ' (反噬倒數)';
      return '';
    case 'starter-silver-dice':
      return (state.runMetrics?.rerollsUsedThisYear ?? 0) > 0 ? ` (+${state.runMetrics.rerollsUsedThisYear * 6}%)` : '';
    case 'starter-imperial-ledger':
      return ` (${rs.imperialCashSpentCarry}/20)`;
    case 'qisha-blade': {
      const steps = state.resources.HP < 80 ? Math.min(7, Math.floor((80 - state.resources.HP) / 10)) : 0;
      return steps > 0 ? ` (全屬性+${steps * 2})` : '';
    }
    default:
      return '';
  }
}

let manualHudCollapsed = false;

function renderActTimeline(state: GameState): HTMLElement {
  const wrap = el('div', 'act-timeline');
  const yNow = state.currentYearIndex + 1;
  const actText = yNow <= 4 ? '第一幕・立命期' : yNow <= 8 ? '第二幕・大限變局' : '第三幕・終局大劫';
  wrap.appendChild(el('span', 'act-label', actText));
  const track = el('div', 'act-track');
  track.setAttribute('aria-label', '十年三幕進度');
  for (let y = 1; y <= TOTAL_YEARS; y++) {
    const isMarket = y === 2 || y === 5 || y === 8;
    const isMidBoss = y === 4;
    const isFinalBoss = y === 10;
    const dotCls = [
      'act-node',
      y < yNow ? 'is-done' : y === yNow ? 'is-current' : '',
      isMarket ? 'is-market' : '',
      isMidBoss || isFinalBoss ? 'is-boss' : ''
    ].filter(Boolean).join(' ');
    const mark = isFinalBoss ? '劫' : isMidBoss ? '試' : isMarket ? '市' : String(y);
    const node = el('span', dotCls, mark);
    node.title = isFinalBoss ? '第 10 年：終極化忌三連劫' : isMidBoss ? '第 4 年末：小限試煉' : isMarket ? `第 ${y} 年末：強制星市` : `第 ${y} 年`;
    track.appendChild(node);
  }
  wrap.appendChild(track);
  return wrap;
}

function renderHud(hud: HTMLElement, state: GameState): void {
  const hs = state.currentHoroscope;
  const maxSlots = state.maxRelicSlots ?? DEFAULT_MAX_RELIC_SLOTS;
  const stdIds = standardRelicIds(state);
  const awkIds = awakenedRelicIds(state);

  // 年份與干支
  const yearBlock = el('div', 'hud-year');
  const yearRow = el('div', 'hud-year-top');
  yearRow.appendChild(el('span', 'hud-year-index', `第 ${state.currentYearIndex + 1} / ${TOTAL_YEARS} 年`));
  if ((state.ascensionLevel ?? 0) > 0) {
    yearRow.appendChild(el('span', 'hud-asc-pill', `天劫 ${state.ascensionLevel}`));
  }
  yearBlock.append(
    yearRow,
    el('div', 'hud-stem', `${hs.year}・${hs.stemBranch}（虛歲 ${hs.lunarAge}）`),
    el('div', 'hud-decadal', hs.decadalName)
  );

  // 五維
  const effective = getEffectiveStats(state);
  const stats = el('div', 'hud-stats');
  (['DEC', 'FIN', 'SOC', 'WIL', 'LUK'] as StatKey[]).forEach(key => stats.appendChild(statChip(key, effective[key])));

  const resources = el('div', 'hud-resources');
  resources.appendChild(resourceChip('CASH', state.resources.CASH, state.currencyUnit));
  resources.appendChild(resourceChip('HP', state.resources.HP, ''));
  resources.appendChild(resourceChip('SAN', state.resources.SAN, ''));
  resources.appendChild(resourceChip('REP', state.resources.REP, ''));

  // 右側：進度圓點 + 手動收合切換
  const right = el('div', 'hud-right');
  const dots = el('div', 'year-dots');
  dots.setAttribute('aria-label', '本年行動進度');
  dots.title = `本年已完成 ${state.eventsCompletedThisYear} / ${EVENTS_PER_YEAR} 次宮位行動`;
  for (let i = 0; i < EVENTS_PER_YEAR; i++) {
    dots.appendChild(el('span', `year-dot${i < state.eventsCompletedThisYear ? ' filled' : ''}`));
  }
  const collapseBtn = el('button', 'hud-collapse-btn', manualHudCollapsed ? '展開' : '收合');
  collapseBtn.type = 'button';
  collapseBtn.setAttribute('aria-expanded', manualHudCollapsed ? 'false' : 'true');
  collapseBtn.addEventListener('click', () => {
    manualHudCollapsed = !manualHudCollapsed;
    hud.classList.toggle('hud-compact', manualHudCollapsed);
    collapseBtn.textContent = manualHudCollapsed ? '展開' : '收合';
    collapseBtn.setAttribute('aria-expanded', manualHudCollapsed ? 'false' : 'true');
  });
  right.append(dots, collapseBtn);

  // 三幕時間軸 + 流年四化條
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

  // v2.0 狀態膠囊列：流派羈絆 + 業力覺醒進度條 + 本命主動技冷卻
  const metaStrip = el('div', 'hud-v2-strip');

  const synergies = getActiveSynergies(state);
  if (synergies.length > 0) {
    const synWrap = el('div', 'hud-synergy-wrap');
    for (const syn of synergies) {
      const cls = syn.tier === 3 ? 'is-t3' : syn.tier === 2 ? 'is-t2' : 'is-t0';
      const chip = el('button', `synergy-badge ${cls}`, `${syn.shortName} ${syn.count}/3`);
      chip.type = 'button';
      const tip = syn.activeText
        ? `【${syn.name}】生效：${syn.activeText}${syn.nextText ? `（下一階 ${syn.nextText}）` : ''}`
        : `【${syn.name}】${syn.nextText ?? ''}`;
      chip.title = tip;
      chip.addEventListener('click', () => showToast(tip, { variant: syn.tier > 0 ? 'success' : 'info', durationMs: 4500 }));
      synWrap.appendChild(chip);
    }
    metaStrip.appendChild(synWrap);
  }

  const karmaWrap = el('div', `hud-karma-gauge${state.karmaAwakened ? ' is-awakened' : ''}`);
  const gaugeVal = state.karmaAwakened ? 100 : Math.max(0, Math.min(100, state.karmaGauge ?? 0));
  karmaWrap.title = '踏入化忌宮且未翻車 +35 業力；滿 100 觸發化忌覺醒並獲贈覺醒神物';
  karmaWrap.appendChild(el('span', 'karma-gauge-label', state.karmaAwakened ? '業力已覺醒' : `業力 ${gaugeVal}%`));
  const bar = el('span', 'karma-gauge-bar');
  const fill = el('span', 'karma-gauge-fill');
  fill.style.width = `${gaugeVal}%`;
  bar.appendChild(fill);
  karmaWrap.appendChild(bar);
  metaStrip.appendChild(karmaWrap);

  if (state.activeSkill) {
    const sk = state.activeSkill;
    const ready = sk.cooldownRemaining === 0;
    const skBadge = el(
      'span',
      `hud-skill-pill${sk.activeBuffThisEvent ? ' is-active' : ready ? ' is-ready' : ' is-cd'}`,
      sk.activeBuffThisEvent ? `✦ ${sk.name}・生效中` : ready ? `✦ ${sk.name}・就緒` : `✦ ${sk.name}・冷卻 ${sk.cooldownRemaining}年`
    );
    skBadge.title = sk.description;
    metaStrip.appendChild(skBadge);
  }

  // 信物列（標準 X / 5 與覺醒欄分離）
  const relicRow = el('div', 'relic-row');
  relicRow.appendChild(el('span', 'relic-slot-label', `信物 ${stdIds.length}/${maxSlots}`));
  for (const id of stdIds) {
    const relic = getRelic(id);
    if (!relic) continue;
    const status = relicStatusSuffix(state, id);
    const chip = el('button', `relic-chip relic-chip-btn rarity-${relic.rarity.toLowerCase()}`, `${relic.icon} ${relic.name}${status}`);
    chip.type = 'button';
    chip.setAttribute('aria-label', `查看遺物：${relic.name}${status}`);
    chip.addEventListener('click', () => openRelicPopover(id, chip));
    relicRow.appendChild(chip);
  }
  if (awkIds.length > 0) {
    relicRow.appendChild(el('span', 'relic-slot-label is-awakened', '覺醒欄'));
    for (const id of awkIds) {
      const relic = getRelic(id);
      if (!relic) continue;
      const status = relicStatusSuffix(state, id);
      const chip = el('button', `relic-chip relic-chip-btn rarity-awakened`, `${relic.icon} ${relic.name}${status}`);
      chip.type = 'button';
      chip.setAttribute('aria-label', `查看覺醒遺物：${relic.name}${status}`);
      chip.addEventListener('click', () => openRelicPopover(id, chip));
      relicRow.appendChild(chip);
    }
  }

  hud.append(yearBlock, resources, right, stats, renderActTimeline(state), horo, metaStrip, relicRow);
  if (manualHudCollapsed) hud.classList.add('hud-compact');
}

function renderYearIntro(section: HTMLElement, state: GameState, callbacks: StageCallbacks): void {
  const hs = state.currentHoroscope;
  const rs = ensureRelicState(state);
  const card = el('div', 'year-intro-card');
  const yNum = state.currentYearIndex + 1;
  const actTag = yNum === 10 ? '第三幕・終局大劫將臨' : yNum === 5 ? '第二幕・大限變局展開' : yNum === 4 ? '第一幕・年末將迎小限試煉' : `第 ${yNum} 年流年`;
  card.appendChild(el('div', 'year-intro-kicker', `— ${actTag} —`));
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

  if (state.delayedEventsQueue && state.delayedEventsQueue.some(d => d.dueYearIndex <= state.currentYearIndex)) {
    card.appendChild(el('div', 'year-delay-alert', '宿命迴響警示：往年種下的因果事件將於本年第一個宮位觸發！'));
  }

  const btn = el('button', 'btn btn-primary btn-large', '開啟本年星盤（選 2 宮位）→');
  btn.type = 'button';
  btn.addEventListener('click', callbacks.onBeginYear);
  card.appendChild(btn);
  section.appendChild(card);
}

function renderPalaceSelect(section: HTMLElement, state: GameState, callbacks: StageCallbacks): void {
  const wrap = el('div', 'palace-select-wrap');
  const head = el('div', 'palace-select-head');
  const isFinalSecond = state.currentYearIndex === TOTAL_YEARS - 1 && state.eventsCompletedThisYear >= 1;
  head.append(
    el('div', 'palace-select-kicker', `第 ${state.currentYearIndex + 1} 年・星盤行動盤（${state.eventsCompletedThisYear} / ${EVENTS_PER_YEAR}）`),
    el('h2', 'palace-select-title', isFinalSecond ? '最終抉擇・迎戰終極化忌三連劫' : `擇一宮位踏入（本年尚餘 ${EVENTS_PER_YEAR - state.eventsCompletedThisYear} 次行動）`),
    el('p', 'palace-select-sub', isFinalSecond
      ? '點擊任意未造訪宮位，立即揭開本命化忌三連劫最終試煉！'
      : '化祿求財或逛星市、化權永久升屬性、化科穩心智、化忌豪賭覺醒、休整回復資源。')
  );
  wrap.appendChild(head);

  const grid = el('div', 'palace-grid');
  for (const node of state.yearlyPalaceNodes) {
    const meta = MUTAGEN_META[node.mutagenType];
    const card = el('button', `palace-card ${meta.cls}${node.visited ? ' is-visited' : ''}${node.isDualStar ? ' is-dual' : ''}`);
    card.type = 'button';
    card.disabled = node.visited;

    const top = el('div', 'palace-card-top');
    top.appendChild(el('span', `palace-mutagen-pill ${meta.cls}`, meta.label));
    if (node.isDualStar) top.appendChild(el('span', 'palace-dual-badge', '雙星會照'));
    card.appendChild(top);

    card.appendChild(el('div', 'palace-name', node.palaceName));
    if (node.mutagenStar) {
      card.appendChild(el('div', 'palace-star', `${node.mutagenStar}${meta.label}`));
    } else {
      card.appendChild(el('div', 'palace-star', '休養生息'));
    }
    card.appendChild(el('div', 'palace-node-title', node.title));
    card.appendChild(el('p', 'palace-hint', node.previewHint));
    const cta = el('span', 'palace-cta', node.visited ? '本年已造訪' : isFinalSecond ? '迎戰化忌大劫 →' : '踏入此宮 →');
    card.appendChild(cta);

    if (!node.visited) {
      card.addEventListener('click', () => {
        sfxPalaceSelect();
        callbacks.onSelectPalace(node);
      });
    }
    grid.appendChild(card);
  }
  wrap.appendChild(grid);
  section.appendChild(wrap);
}

interface OmenMeta {
  label: string;
  approx: string;
  cls: string;
}

function omenForRate(rate: number): OmenMeta {
  if (rate >= 80) return { label: '大吉', approx: '八九成把握', cls: 'omen-great' };
  if (rate >= 65) return { label: '吉象', approx: '約七成把握', cls: 'omen-good' };
  if (rate >= 50) return { label: '平盤', approx: '五六成把握', cls: 'omen-even' };
  if (rate >= 35) return { label: '凶險', approx: '三四成把握', cls: 'omen-risk' };
  return { label: '大凶', approx: '不足三成', cls: 'omen-bad' };
}

function rateBreakdownText(state: GameState, choice: EventChoice, event: EventCard): string {
  const d = explainRate(state, choice, event);
  if (!d || !choice.checkStat) return '確定結果';
  const eff = getEffectiveStats(state)[d.checkStat];
  const pieces = [`面板 ${eff.base}`];
  if (eff.yearBonus) pieces.push(`流年 ${signed(eff.yearBonus)}`);
  if (eff.relicBonus) pieces.push(`遺物 ${signed(eff.relicBonus)}`);
  if (eff.mirrored) pieces.push('借鏡加成');
  const trait = d.traitPart ? `＋天賦 ${d.traitPart}` : '';
  const bonus = d.bonusPart ? `＋加成 ${signed(d.bonusPart)}` : '';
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
    const tiltY = Math.max(-2.0, Math.min(2.0, nx * 4.0));
    const tiltX = Math.max(-2.0, Math.min(2.0, -ny * 4.0));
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
  const isBoss = state.phase === 'BOSS_TRIAL' || Boolean(event.isBossStage);
  const boss = state.bossTrialState;
  const node = isBoss ? null : getSelectedPalaceNode(state);
  const meta = CATEGORY_META[event.category] ?? { label: '命運抉擇', iconName: 'scroll' as IconName, tone: 'cat-daily' };
  const activeSkill = state.activeSkill;
  const previewSkillOn = Boolean(activeSkill?.activeBuffThisEvent && activeSkill.skillId === 'skill-tianji-preview');
  const wager = state.fateWager?.activeWager ?? 'NONE';
  const unit = state.currencyUnit;

  // Boss 試煉橫幅
  if (isBoss && boss) {
    const bossBanner = el('div', 'boss-banner');
    bossBanner.append(
      el('div', 'boss-banner-kicker', boss.trialId === 'mid-boss-y4' ? '中盤 Boss・小限試煉' : '終局 Boss・本命化忌三連劫'),
      el('div', 'boss-banner-progress', `第 ${boss.currentStageIndex + 1} / ${boss.totalStages} 階段｜已通過 ${boss.stagesPassed} 關`)
    );
    section.appendChild(bossBanner);
  }

  // 操作列：本命星術 + 遺物開關 + 重抽天機
  const actions = el('div', 'stage-actions');
  if (activeSkill && !event.isSanctuaryEvent) {
    const ready = activeSkill.cooldownRemaining === 0 && !activeSkill.activeBuffThisEvent;
    const skillBtn = el(
      'button',
      `btn btn-icon active-skill-btn${activeSkill.activeBuffThisEvent ? ' is-armed' : ready ? ' is-ready' : ''}`,
      activeSkill.activeBuffThisEvent
        ? `✦ ${activeSkill.name}（本事件生效）`
        : ready
          ? `✦ 施放【${activeSkill.name}】`
          : `✦ ${activeSkill.name}（冷卻 ${activeSkill.cooldownRemaining} 年）`
    );
    skillBtn.type = 'button';
    skillBtn.disabled = !ready;
    skillBtn.title = activeSkill.description;
    skillBtn.addEventListener('click', callbacks.onActivateNatalSkill);
    actions.appendChild(skillBtn);
  }
  if (state.relicIds.includes('karma-bond') && !event.isSanctuaryEvent) {
    const canBond = state.resources.HP > 15;
    const bondBtn = el('button', `btn btn-ghost btn-icon relic-toggle-btn${bondReady ? ' is-armed' : ''}`, '📕 業力透支（-15 健康・鎖定大成功）');
    bondBtn.type = 'button';
    bondBtn.disabled = !canBond;
    bondBtn.setAttribute('aria-pressed', bondReady ? 'true' : 'false');
    bondBtn.addEventListener('click', callbacks.onToggleKarmaBond);
    actions.appendChild(bondBtn);
  }
  if (state.relicIds.includes('tianji-meter') && !event.isSanctuaryEvent) {
    const blindBtn = el('button', `btn btn-ghost btn-icon relic-toggle-btn${blindMode ? ' is-blind' : ''}`, '🎛️ 盲測擲骰（大成功 +12%）');
    blindBtn.type = 'button';
    blindBtn.setAttribute('aria-pressed', blindMode ? 'true' : 'false');
    blindBtn.addEventListener('click', callbacks.onToggleTianjiBlind);
    actions.appendChild(blindBtn);
  }
  if (!isBoss && !event.isSanctuaryEvent) {
    const reroll = el('button', 'btn btn-ghost btn-icon reroll-btn', '');
    reroll.type = 'button';
    reroll.disabled = state.rerollsLeft <= 0;
    reroll.title = state.rerollsLeft > 0 ? '消耗 1 次重抽天機，重新抽取事件' : '本局重抽次數已用盡';
    withIcon(reroll, 'reroll', `重抽天機 ×${state.rerollsLeft}`, 17);
    reroll.addEventListener('click', callbacks.onReroll);
    actions.appendChild(reroll);
  }
  if (actions.children.length > 0) section.appendChild(actions);

  const card = el('article', `event-card category-${event.category.toLowerCase().replace('_', '-')}${isBoss ? ' is-boss-card' : ''}`);
  attachParallaxTilt(card);

  const art = el('div', `event-art ${meta.tone}`);
  art.setAttribute('aria-hidden', 'true');
  art.appendChild(icon(meta.iconName, 80));
  card.appendChild(art);

  const cardHead = el('div', 'event-head');
  const catBadge = el('span', 'event-category');
  catBadge.append(icon(meta.iconName, 14), el('span', undefined, event.isSanctuaryEvent ? '行腳休整' : meta.label));
  cardHead.appendChild(catBadge);
  if (rs.activeDelayedSource && event.isDelayedOutcome) {
    cardHead.appendChild(el('span', 'delayed-echo-badge', `宿命迴響・源自 ${rs.activeDelayedSource}`));
  } else if (event.category === 'KARMA_TRIAL' && !isBoss) {
    cardHead.appendChild(el('span', 'trial-badge', '生年化忌試煉'));
  }
  card.appendChild(cardHead);

  // 宮位節點與因果標籤
  const palaces = eventPalaces(event);
  if (event.arcId || palaces.length > 0 || node) {
    const arcBar = el('div', 'event-arc-bar');
    if (node) {
      arcBar.appendChild(el('span', `palace-context-pill ${MUTAGEN_META[node.mutagenType].cls}`, `當前宮位：${node.title}`));
    }
    if (event.arcId && event.stage) {
      arcBar.appendChild(el('span', 'event-arc-badge', `因果長線・第 ${event.stage} 幕`));
    }
    for (const p of palaces) {
      arcBar.appendChild(el('span', 'event-palace-tag', p));
    }
    card.appendChild(arcBar);
  }

  // 動態規則橫幅
  const bannerNotes: string[] = [];
  for (const rule of matchedDifficultyRules(state, event)) bannerNotes.push(rule.note);
  if (rs.tanlangDoubleCritEventId === event.id) bannerNotes.push('🎲 貪狼博弈生效：大成功獎勵 ×2');
  if (rs.tanlangMaskEventId === event.id && state.relicIds.includes('tanlang-mask')) bannerNotes.push('🎭 貪狼千面鏡生效：檢定難度 -8');
  if (rs.restNextBoost && !event.isSanctuaryEvent) bannerNotes.push('觀星蓄勢生效：檢定勝率 +10%');
  if (state.relicIds.includes('empty-mirror') && isEmptyPalaceEvent(state, event)) bannerNotes.push('🪞 空宮借星鏡：最高屬性檢定，無勉強達成');
  if (rs.ziweiShiftedYearIndex === state.currentYearIndex && rs.ziweiShiftedPalace && palaces.includes(rs.ziweiShiftedPalace)) {
    bannerNotes.push(`💮 紫微敕令扛傷宮位：${rs.ziweiShiftedPalace}翻車懲罰雙倍`);
  }
  if (bannerNotes.length > 0) {
    const ruleBanner = el('div', 'event-rule-banner');
    for (const text of bannerNotes) ruleBanner.appendChild(el('span', 'event-rule-pill', text));
    card.appendChild(ruleBanner);
  }

  card.appendChild(el('h2', 'event-title', event.title));
  card.appendChild(el('p', 'event-body', event.body));

  // 天機介入列（僅非休整且包含檢定選項時顯示）
  const hasCheckChoice = event.choices.some(c => c.checkStat);
  if (!event.isSanctuaryEvent && hasCheckChoice) {
    const av = getWagerAvailability(state);
    const vTarget = state.fateWager?.vitalityTarget ?? 'HP';
    const wagerBar = el('div', 'wager-bar');
    wagerBar.appendChild(el('span', 'wager-bar-label', '天機介入（本事件限 1 項）'));

    const wagerBtns = el('div', 'wager-btns');

    const cashBtn = el(
      'button',
      `wager-btn${wager === 'BRIBE_CASH' ? ' is-active' : ''}`,
      `砸錢鋪路 (-${av.cashCost}${unit})`
    );
    cashBtn.type = 'button';
    cashBtn.disabled = !av.canBribeCash;
    cashBtn.title = av.lockedByBond
      ? '業力債券簿已上膛，自動鎖定'
      : av.canBribeCash ? '難度 -14（約 +11% 勝率），且翻車時身心懲罰減半' : `資金不足 ${av.cashCost}${unit}`;
    cashBtn.addEventListener('click', () => {
      sfxWagerToggle();
      callbacks.onSetFateWager(wager === 'BRIBE_CASH' ? 'NONE' : 'BRIBE_CASH');
    });

    const vitCan = vTarget === 'HP' ? av.canBurnHp : av.canBurnSan;
    const burnBtn = el(
      'button',
      `wager-btn is-vitality${wager === 'BURN_VITALITY' ? ' is-active' : ''}`,
      `燃命加注 (-${av.vitalityCost}${vTarget === 'HP' ? '健康' : '心智'})`
    );
    burnBtn.type = 'button';
    burnBtn.disabled = !vitCan;
    burnBtn.title = av.lockedByBond
      ? '業力債券簿已上膛，自動鎖定'
      : vitCan ? '勝率 +18%，且「成功」強制升格為「大成功」' : `對應資源需大於 15`;
    burnBtn.addEventListener('click', () => {
      sfxWagerToggle();
      callbacks.onSetFateWager(wager === 'BURN_VITALITY' ? 'NONE' : 'BURN_VITALITY', vTarget);
    });

    const vitToggle = el('button', 'wager-vit-switch', vTarget === 'HP' ? '扣健康⇄' : '扣心智⇄');
    vitToggle.type = 'button';
    vitToggle.title = '切換燃命加注消耗健康或心智';
    vitToggle.disabled = av.lockedByBond;
    vitToggle.addEventListener('click', () => {
      const next: 'HP' | 'SAN' = vTarget === 'HP' ? 'SAN' : 'HP';
      sfxWagerToggle();
      callbacks.onSetFateWager(wager === 'BURN_VITALITY' ? 'BURN_VITALITY' : 'NONE', next);
    });

    const repBtn = el(
      'button',
      `wager-btn is-rep${wager === 'SPEND_REP' ? ' is-active' : ''}`,
      `刷臉擔保 (-${av.repCost} 聲望)`
    );
    repBtn.type = 'button';
    repBtn.disabled = !av.canSpendRep;
    repBtn.title = av.lockedByBond
      ? '業力債券簿已上膛，自動鎖定'
      : av.canSpendRep ? '翻車自動重骰一次取較高；若含人情/聲望選項額外 +10% 勝率' : `聲望不足 ${av.repCost}`;
    repBtn.addEventListener('click', () => {
      sfxWagerToggle();
      callbacks.onSetFateWager(wager === 'SPEND_REP' ? 'NONE' : 'SPEND_REP');
    });

    wagerBtns.append(cashBtn, burnBtn, vitToggle, repBtn);
    wagerBar.appendChild(wagerBtns);
    if (av.lockedByBond) {
      wagerBar.appendChild(el('span', 'wager-lock-note', '業力債券簿已鎖定大成功，無須疊加天機介入。'));
    }
    card.appendChild(wagerBar);
  }

  // 選項清單
  const choiceList = el('div', 'choice-list');
  const visibleChoices = event.choices.filter(c => isChoiceVisible(state, c));

  for (const choice of visibleChoices) {
    const isFlagHidden = !!(
      (choice.requireAnyFlags && choice.requireAnyFlags.length > 0) ||
      (choice.requiredFlags && choice.requiredFlags.length > 0)
    );
    const isRelicHidden = !!choice.requiredRelicId;
    const hidden = isFlagHidden || isRelicHidden;
    const gate = checkChoiceGate(state, choice);

    const item = el('div', 'choice-item');
    const row = el('div', 'choice-row');

    const btn = el(
      'button',
      `choice-btn ${STYLE_CLASS[choice.styleTag] ?? ''}${hidden ? ' choice-hidden' : ''}${!gate.ok ? ' is-gated-locked' : ''}${choice.scheduleDelayedEvent ? ' is-delayed-debt' : ''}`
    );
    btn.type = 'button';
    btn.disabled = !gate.ok;

    const top = el('div', 'choice-top');
    top.append(el('span', 'choice-style', choice.styleTag), el('span', 'choice-label', choice.label));
    if (choice.choiceKind === 'DETERMINISTIC' || !choice.checkStat) {
      top.appendChild(el('span', 'choice-kind-pill is-det', '確定交換'));
    } else if (choice.choiceKind === 'GATED' || choice.requiredMinCash !== undefined || choice.requiredMinRep !== undefined) {
      top.appendChild(el('span', 'choice-kind-pill is-gated', gate.ignoredByEdict ? '勅令破局' : '門檻破局'));
    }
    if (choice.scheduleDelayedEvent) {
      top.appendChild(el('span', 'choice-kind-pill is-debt', `因果債・${choice.scheduleDelayedEvent.delayYears}年後清算`));
    }
    btn.appendChild(top);

    const metaRow = el('div', 'choice-meta');
    let drawer: HTMLDivElement | null = null;

    if (choice.checkStat) {
      const rate = explainRate(state, choice, event);
      const statDisplay = rate ? STAT_LABEL[rate.checkStat] : STAT_LABEL[choice.checkStat];
      const suffix = rate?.forcedSoc ? '（巨門化煞・保底勉強）' : rate?.mirroredEmpty ? '（借星）' : '';
      metaRow.appendChild(el('span', 'choice-stat', `檢定 ${statDisplay}${suffix}`));

      if (bondReady) {
        const badge = el('span', 'choice-omen omen-great');
        badge.append(el('span', 'omen-dot'), el('span', undefined, '天命鎖定・必成大成功'));
        metaRow.appendChild(badge);
      } else if (rate) {
        const omen = omenForRate(rate.successRate);
        const badge = el('span', `choice-omen ${omen.cls}`);
        if (blindMode) {
          badge.append(el('span', 'omen-dot'), el('span', undefined, omen.label));
        } else {
          const changed = rate.successRate !== rate.baseSuccessRateWithoutWager;
          const pctText = changed
            ? `${omen.label}・${rate.baseSuccessRateWithoutWager}% → ${rate.successRate}%`
            : `${omen.label}・${rate.successRate}%`;
          if (changed) badge.classList.add('rate-boosted');
          badge.append(el('span', 'omen-dot'), el('span', undefined, pctText));
        }
        metaRow.appendChild(badge);
      }
      if (!blindMode) {
        drawer = el('div', 'choice-rate-drawer', rateBreakdownText(state, choice, event));
        drawer.hidden = true;
      }
    } else {
      metaRow.appendChild(el('span', 'choice-stat choice-certain', '100% 確定結果（不擲骰）'));
    }

    // 消耗成本徽章
    if (choice.costDelta) {
      const costText = formatDeltaSummary(choice.costDelta, unit);
      if (costText !== '無變化') metaRow.appendChild(el('span', 'choice-cost-tag', `消耗：${costText}`));
    }
    // 門檻鎖定提示
    if (!gate.ok) {
      metaRow.appendChild(el('span', 'choice-gate-lock', `🔒 ${gate.reasons.join('・')}`));
    } else if (gate.ignoredByEdict) {
      metaRow.appendChild(el('span', 'choice-relic-tag', '✦ 紫微勅令已解鎖'));
    } else if (choice.requiredMinCash !== undefined && state.relicIds.includes('wuqu-vault')) {
      metaRow.appendChild(el('span', 'choice-relic-tag', `🗝️ 門檻已降至 ${gate.effectiveMinCash}${unit}`));
    }

    if (isFlagHidden) metaRow.appendChild(el('span', 'choice-relic-tag', '因果解鎖'));
    else if (isRelicHidden) metaRow.appendChild(el('span', 'choice-relic-tag', '遺物加持'));

    btn.appendChild(metaRow);

    // 天機預演主動技：揭露結果預估與延遲反噬
    if (previewSkillOn) {
      const preBox = el('div', 'skill-preview-box');
      preBox.appendChild(el('div', undefined, `預估成功：${formatDeltaSummary(choice.outcomes.SUCCESS.resourceDelta, unit)}`));
      if (choice.outcomes.SUCCESS.statDelta) {
        const sd = Object.entries(choice.outcomes.SUCCESS.statDelta).map(([k, v]) => `${STAT_LABEL[k as StatKey]}${signed(v ?? 0)}`).join('、');
        preBox.appendChild(el('div', undefined, `永久成長：${sd}`));
      }
      if (choice.checkStat) {
        preBox.appendChild(el('div', 'preview-fail-line', `預估失手：${formatDeltaSummary(choice.outcomes.FAIL.resourceDelta, unit)}`));
      }
      if (choice.scheduleDelayedEvent) {
        preBox.appendChild(el('div', 'preview-debt-line', `⚠ 延遲因果：${choice.scheduleDelayedEvent.warningText}`));
      }
      btn.appendChild(preBox);
    }

    if (gate.ok) {
      btn.addEventListener('click', () => {
        playCardFlip();
        callbacks.onChoice(choice);
      });
    }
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

  if (aiEnabled && !isBoss && !event.isSanctuaryEvent) {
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
  } else if (state.phase === 'PALACE_SELECT') {
    renderPalaceSelect(section, state, callbacks);
  } else if (state.phase === 'STAR_MARKET') {
    renderStarMarket(section, state, {
      onMutated: callbacks.onMarketMutated,
      onLeave: callbacks.onLeaveMarket
    });
  } else {
    renderEventCard(section, state, aiEnabled, callbacks);
  }
  container.appendChild(section);

  let compact = manualHudCollapsed;
  const syncHudCompact = () => {
    if (!hud.isConnected) {
      if (cleanupHudScroll) {
        cleanupHudScroll();
        cleanupHudScroll = null;
      }
      return;
    }
    if (manualHudCollapsed) {
      hud.classList.add('hud-compact');
      return;
    }
    const y = window.scrollY;
    if (!compact && y > 90) {
      compact = true;
      hud.classList.add('hud-compact');
    } else if (compact && y < 24) {
      compact = false;
      hud.classList.remove('hud-compact');
    }
  };
  window.addEventListener('scroll', syncHudCompact, { passive: true });
  cleanupHudScroll = () => window.removeEventListener('scroll', syncHudCompact);
  syncHudCompact();
}
