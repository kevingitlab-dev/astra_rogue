import type {
  ChronicleEntry,
  EndingDefinition,
  EventCard,
  EventChoice,
  EventOutcome,
  GameState,
  OutcomeTier,
  PlayerBirthInput,
  Relic,
  ResourceKey,
  ScenarioId,
  StatKey
} from '../types/game';
import { buildNatalProfile, buildYearHoroscope } from './iztroAdapter';
import { RELICS } from '../data/relics';
import { ENDINGS } from '../data/endings';
import { ALL_EVENTS } from '../data/scenarios';

export const SCENARIO_CONFIG: Record<ScenarioId, { name: string; startYear: number; currencyUnit: GameState['currencyUnit']; tagline: string }> = {
  'taipei-2027': { name: '台北 2027：科技圈生存實錄', startYear: 2027, currencyUnit: '萬', tagline: 'AI 浪潮、裁員潮與千萬年薪的十年賽局' },
  'ming-merchant': { name: '大明商海：江南第一掌櫃', startYear: 1637, currencyUnit: '兩銀', tagline: '鹽引、漕運與倭寇之間的權謀商戰' },
  'cyber-2099': { name: '霓虹九龍 2099：賽博命理師', startYear: 2099, currencyUnit: '信用點', tagline: '腦機介面、黑市義體與地下算命伺服器' }
};

export const EVENTS_PER_YEAR = 2;
export const TOTAL_YEARS = 10;
export const GAME_VERSION = '1.0.0';

export function clampNum(min: number, max: number, v: number): number {
  return Math.min(max, Math.max(min, v));
}

const STAT_KEYS: StatKey[] = ['DEC', 'FIN', 'SOC', 'WIL', 'LUK'];
export const RESOURCE_KEYS: ResourceKey[] = ['CASH', 'HP', 'SAN', 'REP'];

export function getRelicById(id: string): Relic | undefined {
  return RELICS.find(r => r.id === id);
}

function hasRelic(state: GameState, id: string): boolean {
  return state.relicIds.includes(id);
}

function relicsWithTag(state: GameState, tag: NonNullable<Relic['specialTag']>): Relic[] {
  return state.relicIds
    .map(getRelicById)
    .filter((r): r is Relic => !!r)
    .filter(r => r.specialTag === tag);
}

export function sumRelicStatBonus(state: GameState, key: StatKey): number {
  return state.relicIds.reduce((sum, id) => sum + (getRelicById(id)?.statBonuses?.[key] ?? 0), 0);
}

/** 有效屬性：面板 + 流年修正 + 遺物加成；MIRROR_ADAPT 特例處理。 */
export function effectiveStat(state: GameState, key: StatKey): number {
  const raw = state.stats[key]
    + (state.currentHoroscope.statModifiers[key] ?? 0)
    + sumRelicStatBonus(state, key);
  if (state.profile.natalTrait.effectKey === 'MIRROR_ADAPT' && raw < 65) {
    const maxEffective = Math.max(...STAT_KEYS.map(k =>
      state.stats[k] + (state.currentHoroscope.statModifiers[k] ?? 0) + sumRelicStatBonus(state, k)
    ));
    return Math.round(maxEffective * 0.8);
  }
  return raw;
}

export function effectiveLuk(state: GameState): number {
  return effectiveStat(state, 'LUK');
}

export function hasCritBoost(state: GameState): boolean {
  return relicsWithTag(state, 'CRIT_BOOST').length > 0;
}

export function computeSuccessRate(state: GameState, choice: EventChoice): number {
  if (!choice.checkStat) return 100;
  const difficulty = choice.difficulty ?? 60;
  const eff = effectiveStat(state, choice.checkStat);
  let rate = 60 + (eff - difficulty) * 0.8;
  if (state.profile.natalTrait.effectKey === 'STAGE_CHARISMA' && (choice.styleTag === '人情' || choice.styleTag === '巧思')) {
    rate += 12;
  }
  return Math.round(clampNum(15, 95, rate));
}

export function critThreshold(state: GameState, successRate: number): number {
  return successRate * (0.22 + (effectiveLuk(state) - 50) * 0.002 + (hasCritBoost(state) ? 0.08 : 0));
}

export function rollTier(state: GameState, choice: EventChoice, roll: number): OutcomeTier {
  const successRate = computeSuccessRate(state, choice);
  if (!choice.checkStat) return 'SUCCESS';
  if (roll <= critThreshold(state, successRate)) return 'CRIT';
  if (roll <= successRate) return 'SUCCESS';
  if (roll <= successRate + 12) return 'PARTIAL';
  return 'FAIL';
}

function scalePositiveDeltas(delta: Partial<Record<ResourceKey, number>>, keys: ResourceKey[], factor: number): Partial<Record<ResourceKey, number>> {
  const out: Partial<Record<ResourceKey, number>> = { ...delta };
  for (const k of keys) {
    const v = out[k];
    if (v !== undefined && v > 0) out[k] = Math.round(v * factor);
  }
  return out;
}

/** 依 Tier 取出實際 outcome（處理 CRIT / PARTIAL 缺省沿用規則）。 */
export function resolveOutcome(choice: EventChoice, tier: OutcomeTier): EventOutcome {
  const o = choice.outcomes;
  if (tier === 'CRIT') {
    if (o.CRIT) return { ...o.CRIT, resourceDelta: { ...o.CRIT.resourceDelta }, statDelta: o.CRIT.statDelta ? { ...o.CRIT.statDelta } : undefined };
    const boosted = scalePositiveDeltas(o.SUCCESS.resourceDelta, ['CASH', 'REP'], 1.5);
    return { ...o.SUCCESS, resourceDelta: boosted, text: `${o.SUCCESS.text}（大成功！收益加倍）` };
  }
  if (tier === 'PARTIAL') {
    if (o.PARTIAL) return { ...o.PARTIAL, resourceDelta: { ...o.PARTIAL.resourceDelta }, statDelta: o.PARTIAL.statDelta ? { ...o.PARTIAL.statDelta } : undefined };
    const halved = scalePositiveDeltas(o.SUCCESS.resourceDelta, ['CASH', 'REP', 'HP', 'SAN'], 0.5);
    for (const k of Object.keys(halved) as ResourceKey[]) {
      const v = halved[k];
      if (v !== undefined && v > 0) halved[k] = Math.floor(v);
    }
    halved.HP = (halved.HP ?? 0) - 6;
    halved.SAN = (halved.SAN ?? 0) - 6;
    return { ...o.SUCCESS, resourceDelta: halved, text: `${o.SUCCESS.text}（結果不如預期，收穫減半並付出代價）` };
  }
  const src = tier === 'SUCCESS' ? o.SUCCESS : o.FAIL;
  return { ...src, resourceDelta: { ...src.resourceDelta }, statDelta: src.statDelta ? { ...src.statDelta } : undefined };
}

const BETRAYAL_KEYWORDS = ['合夥', '合約', '財務', '陷阱', '詐騙', '對賭', '融資', '股權', '併購', '裁員', '資遣', '投資', '違約', '掏空'];
const PARACHUTE_KEYWORDS = ['裁員', '併購', '資遣', '組織重整', '重整', '整併', '瘦身'];

export function matchesKeywords(event: EventCard, keywords: string[]): boolean {
  const hay = `${event.title} ${event.body}`;
  return keywords.some(k => hay.includes(k));
}

export interface AppliedOutcome {
  outcome: EventOutcome;
  resourceDelta: Partial<Record<ResourceKey, number>>;
  notes: string[];
}

/** 套用 outcome 到 state（含天賦與遺物修飾），回傳實際生效數值。 */
export function applyOutcome(state: GameState, event: EventCard, choice: EventChoice, outcome: EventOutcome, tier?: OutcomeTier): AppliedOutcome {
  const notes: string[] = [];
  const delta: Partial<Record<ResourceKey, number>> = { ...outcome.resourceDelta };
  const trait = state.profile.natalTrait.effectKey;

  // BREAKTHROUGH：豪賭/硬剛 → 大成功/成功 CASH ×1.35、翻車（FAIL）CASH ×1.2
  if (trait === 'BREAKTHROUGH' && (choice.styleTag === '豪賭' || choice.styleTag === '硬剛')) {
    if (delta.CASH !== undefined) {
      const isFail = tier === 'FAIL' || (tier === undefined && delta.CASH < 0);
      if (isFail && delta.CASH < 0) { delta.CASH = Math.round(delta.CASH * 1.2); notes.push('破局先鋒：翻車損失 ×1.2'); }
      else if (!isFail && delta.CASH > 0 && (tier === undefined || tier === 'CRIT' || tier === 'SUCCESS')) {
        delta.CASH = Math.round(delta.CASH * 1.35);
        notes.push('破局先鋒：成功收益 ×1.35');
      }
    }
  }

  // STAMINA_SAVER：負向 HP/SAN 減少 25%（無條件捨去）
  if (trait === 'STAMINA_SAVER') {
    for (const k of ['HP', 'SAN'] as ResourceKey[]) {
      const v = delta[k];
      if (v !== undefined && v < 0) delta[k] = -Math.floor(Math.abs(v) * 0.75);
    }
  }

  // emergency-fund：單次負向 CASH 減傷 15%
  if (relicsWithTag(state, 'CASH_SHIELD').length > 0 && delta.CASH !== undefined && delta.CASH < 0) {
    delta.CASH = -Math.floor(Math.abs(delta.CASH) * 0.85);
    notes.push('緊急備用金帳戶：CASH 減傷 15%');
  }

  // thick-skin：負向 SAN 減傷 30%
  if (relicsWithTag(state, 'SAN_RECOVERY').length > 0 && delta.SAN !== undefined && delta.SAN < 0) {
    delta.SAN = -Math.floor(Math.abs(delta.SAN) * 0.7);
    notes.push('黑粉免疫體質：SAN 減傷 30%');
  }

  // mentor-blessing：正向 REP ×1.25
  if (hasRelic(state, 'mentor-blessing') && delta.REP !== undefined && delta.REP > 0) {
    delta.REP = Math.round(delta.REP * 1.25);
    notes.push('業界大老背書：REP +25%');
  }

  // iron-contract / karma-eye：免疫合夥與財務陷阱類翻車（負向 CASH 歸零）
  if (relicsWithTag(state, 'IMMUNE_BETRAYAL').length > 0 && delta.CASH !== undefined && delta.CASH < 0 && matchesKeywords(event, BETRAYAL_KEYWORDS)) {
    delta.CASH = 0;
    notes.push('免疫合夥與財務陷阱：CASH 損失歸零');
  }

  // golden-parachute：裁員／併購類事件 +80 CASH、+5 SAN
  if (hasRelic(state, 'golden-parachute') && matchesKeywords(event, PARACHUTE_KEYWORDS)) {
    delta.CASH = (delta.CASH ?? 0) + 80;
    delta.SAN = (delta.SAN ?? 0) + 5;
    notes.push('黃金降落傘條款：補償 +80、SAN +5');
  }

  // 寫入資源
  for (const k of RESOURCE_KEYS) {
    const v = delta[k];
    if (v !== undefined) state.resources[k] += v;
  }
  // 屬性變化
  if (outcome.statDelta) {
    for (const [k, v] of Object.entries(outcome.statDelta)) {
      const key = k as StatKey;
      if (v !== undefined) state.stats[key] = clampNum(35, 95, state.stats[key] + v);
    }
  }
  // 遺物獲得 / 失去
  if (outcome.addRelicId) addRelic(state, outcome.addRelicId);
  if (outcome.removeRelicId) state.relicIds = state.relicIds.filter(id => id !== outcome.removeRelicId);
  // 旗標
  if (outcome.addFlags) {
    for (const f of outcome.addFlags) if (!state.flags.includes(f)) state.flags.push(f);
  }
  // 化忌覺醒
  if (outcome.awakenKarma) state.karmaAwakened = true;

  return { outcome, resourceDelta: delta, notes };
}

/** 獲得遺物（含即時效果：viral-post REP+12、fortune-compass 重抽+2）。 */
export function addRelic(state: GameState, relicId: string): boolean {
  if (!getRelicById(relicId)) return false;
  if (state.relicIds.includes(relicId)) return false;
  state.relicIds.push(relicId);
  if (relicId === 'viral-post') state.resources.REP += 12;
  if (relicId === 'fortune-compass') state.rerollsLeft += 2;
  return true;
}

/** 本次（最近一次）createNewGame / advanceYear 觸發的遺物年度收益筆記，供流年橫幅顯示。 */
export let lastAnnualNotes: string[] = [];

const STAT_LABEL_ZH: Record<StatKey, string> = { DEC: '決斷', FIN: '財經', SOC: '社交', WIL: '意志', LUK: '氣運' };
export const STAT_LABEL = STAT_LABEL_ZH;

export interface EffectiveStatBreakdown {
  base: number;
  relicBonus: number;
  yearBonus: number;
  total: number;
  mirrored: boolean;
}

/** 統一有效屬性拆解（HUD／過場卡／檢定／勝率預覽共用同一來源）。 */
export function getEffectiveStats(state: GameState): Record<StatKey, EffectiveStatBreakdown> {
  const rawOf = (k: StatKey) => state.stats[k]
    + (state.currentHoroscope.statModifiers[k] ?? 0)
    + sumRelicStatBonus(state, k);
  const maxRaw = Math.max(...STAT_KEYS.map(rawOf));
  const out = {} as Record<StatKey, EffectiveStatBreakdown>;
  for (const k of STAT_KEYS) {
    const base = state.stats[k];
    const yearBonus = state.currentHoroscope.statModifiers[k] ?? 0;
    const relicBonus = sumRelicStatBonus(state, k);
    const raw = base + yearBonus + relicBonus;
    const mirrored = state.profile.natalTrait.effectKey === 'MIRROR_ADAPT' && raw < 65;
    out[k] = { base, relicBonus, yearBonus, total: mirrored ? Math.round(maxRaw * 0.8) : raw, mirrored };
  }
  return out;
}

/** 勝率拆解：預覽必須與實際擲骰公式一致。 */
export interface RateBreakdown {
  difficulty: number;
  effStat: number;
  baseRate: number;
  statPart: number;
  traitPart: number;
  successRate: number;
}

export function explainRate(state: GameState, choice: EventChoice): RateBreakdown | null {
  if (!choice.checkStat) return null;
  const difficulty = choice.difficulty ?? 60;
  const effStat = effectiveStat(state, choice.checkStat);
  const statPart = (effStat - difficulty) * 0.8;
  const traitPart = state.profile.natalTrait.effectKey === 'STAGE_CHARISMA' && (choice.styleTag === '人情' || choice.styleTag === '巧思') ? 12 : 0;
  const successRate = computeSuccessRate(state, choice);
  return { difficulty, effStat, baseRate: 60, statPart: Math.round(statPart * 10) / 10, traitPart, successRate };
}

/** 遺物三選一草案：第 3／7 年底，依稀有度加權抽 3 件未擁有且非覺醒遺物。 */
export function rollRelicDraft(state: GameState, count = 3): Relic[] {
  const pool = RELICS.filter(r => r.rarity !== 'AWAKENED' && !state.relicIds.includes(r.id));
  const weightOf = (r: Relic) => (r.rarity === 'COMMON' ? 45 : r.rarity === 'RARE' ? 40 : 15);
  const picked: Relic[] = [];
  const remaining = [...pool];
  while (picked.length < count && remaining.length > 0) {
    const total = remaining.reduce((s, r) => s + weightOf(r), 0);
    let roll = Math.random() * total;
    let idx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      roll -= weightOf(remaining[i]);
      if (roll <= 0) { idx = i; break; }
    }
    picked.push(remaining[idx]);
    remaining.splice(idx, 1);
  }
  return picked;
}

export function applyAnnualEffects(state: GameState): string[] {
  const notes: string[] = [];
  for (const id of [...state.relicIds]) {
    const relic = getRelicById(id);
    if (!relic) continue;
    if (id === 'etf-snowball') {
      const growth = Math.min(80, Math.floor(Math.max(0, state.resources.CASH) * 0.08));
      if (growth > 0) { state.resources.CASH += growth; notes.push(`複利高股息雪球生息 +${growth}`); }
      continue;
    }
    if (id === 'karma-vault') { state.resources.CASH += 35; notes.push('定海金庫：年度 CASH +35'); continue; }
    if (relic.annualEffects) {
      for (const [k, v] of Object.entries(relic.annualEffects)) {
        if (v !== undefined) state.resources[k as ResourceKey] += v;
      }
      notes.push(`${relic.icon} ${relic.name} 年度效果`);
    }
  }
  if (state.profile.natalTrait.effectKey === 'ORDER_DIVIDEND') {
    const dividend = Math.floor(Math.max(0, state.resources.REP) / 10) * 12;
    if (dividend > 0) { state.resources.CASH += dividend; notes.push(`秩序掌局：被動分紅 +${dividend}`); }
  }
  return notes;
}

function scenarioEvents(state: GameState): EventCard[] {
  return ALL_EVENTS.filter(e => e.scenarioId === state.scenarioId);
}

function weightedPick(candidates: Array<{ card: EventCard; weight: number }>): EventCard | null {
  const total = candidates.reduce((s, c) => s + c.weight, 0);
  if (total <= 0 || candidates.length === 0) return candidates[0]?.card ?? null;
  let roll = Math.random() * total;
  for (const c of candidates) {
    roll -= c.weight;
    if (roll <= 0) return c.card;
  }
  return candidates[candidates.length - 1].card;
}

export function drawNextEvent(state: GameState, excludeIds: string[] = []): EventCard | null {
  const yIdx = state.currentYearIndex;
  let candidates = scenarioEvents(state).filter(e => {
    if (excludeIds.includes(e.id)) return false;
    if (e.once && state.seenEventIds.includes(e.id)) return false;
    if (e.minYearIndex !== undefined && yIdx < e.minYearIndex) return false;
    if (e.maxYearIndex !== undefined && yIdx > e.maxYearIndex) return false;
    if (e.requiredFlags && !e.requiredFlags.every(f => state.flags.includes(f))) return false;
    if (e.forbiddenFlags && e.forbiddenFlags.some(f => state.flags.includes(f))) return false;
    return true;
  });

  // 單局不重複：優先從未見過的牌抽；池抽空才放寬（優先抽最久未見者）
  const unseen = candidates.filter(e => !state.seenEventIds.includes(e.id));
  if (unseen.length > 0) candidates = unseen;

  // 化忌試煉保底：第 5–8 年（index 4..7）且尚未覺醒、尚未抽過化忌試煉 → 本年第 1 事件強制抽試煉
  const trialSeen = state.seenEventIds.some(id => scenarioEvents(state).find(e => e.id === id)?.category === 'KARMA_TRIAL');
  if (yIdx >= 4 && yIdx <= 7 && !state.karmaAwakened && !trialSeen && state.eventsCompletedThisYear === 0) {
    const trials = candidates.filter(e => e.category === 'KARMA_TRIAL');
    const targeted = trials.filter(e => (e.karmaPalaceTarget ?? []).includes(state.profile.karmaPalace));
    const generic = trials.filter(e => !(e.karmaPalaceTarget ?? []).length);
    const pool = targeted.length > 0 ? targeted : (generic.length > 0 ? generic : trials);
    if (pool.length > 0) return pool[Math.floor(Math.random() * pool.length)];
  }

  // 非保底年份降低化忌試煉權重（保持試煉為稀有高張力時刻）
  candidates = candidates.filter(e => e.category !== 'KARMA_TRIAL' || (yIdx >= 4 && yIdx <= 7 && !state.karmaAwakened));
  if (candidates.length === 0) return null;

  // 流年宮位加權：命中流年四化落宮 → ×3
  const { luPalace, quanPalace, kePalace, jiPalace } = state.currentHoroscope;
  const hits = [luPalace, quanPalace, kePalace, jiPalace];
  const weighted = candidates.map(card => {
    const boost = (card.palaceAffinity ?? []).some(p => hits.includes(p)) ? 3 : 1;
    return { card, weight: boost };
  });
  return weightedPick(weighted);
}

/** 重抽當前事件（消耗 1 次重抽次數）。 */
export function rerollCurrentEvent(state: GameState): boolean {
  if (state.rerollsLeft <= 0 || !state.currentEvent) return false;
  // 重抽不得與當下被換掉的卡或本局已見過的卡重複；真抽空才放寬
  const next = drawNextEvent(state, [state.currentEvent.id, ...state.seenEventIds]);
  if (!next) {
    const fallback = drawNextEvent(state, [state.currentEvent.id]);
    if (!fallback) return false;
    state.rerollsLeft -= 1;
    state.currentEvent = fallback;
    return true;
  }
  state.rerollsLeft -= 1;
  state.currentEvent = next;
  return true;
}

export function createNewGame(input: PlayerBirthInput, scenarioId: ScenarioId): GameState {
  const cfg = SCENARIO_CONFIG[scenarioId];
  const profile = buildNatalProfile(input);
  const currentHoroscope = buildYearHoroscope(input, cfg.startYear);
  const stats = { ...profile.baseStats };
  const resources = { ...profile.initialResources };

  const state: GameState = {
    version: GAME_VERSION,
    scenarioId,
    currencyUnit: cfg.currencyUnit,
    phase: 'YEAR_INTRO',
    birthInput: { ...input },
    profile,
    startYear: cfg.startYear,
    currentYearIndex: 0,
    eventsCompletedThisYear: 0,
    consecutiveDebtYears: 0,
    rerollsLeft: 1 + (profile.natalTrait.effectKey === 'STAMINA_SAVER' ? 1 : 0),
    stats,
    resources,
    karmaAwakened: false,
    relicIds: [],
    flags: [],
    seenEventIds: [],
    currentHoroscope,
    currentEvent: null,
    lastResolution: null,
    matchedEndingId: null,
    historyResources: [{ year: cfg.startYear, CASH: resources.CASH, HP: resources.HP, SAN: resources.SAN, REP: resources.REP }],
    chronicle: []
  };
  lastAnnualNotes = applyAnnualEffects(state);
  return state;
}

export type EarlyTrigger = 'HP_ZERO' | 'SAN_ZERO' | 'BANKRUPT';

export function checkEarlyTrigger(state: GameState): EarlyTrigger | null {
  if (state.resources.HP <= 0) return 'HP_ZERO';
  if (state.resources.SAN <= 0) return 'SAN_ZERO';
  if (state.resources.CASH <= -200) return 'BANKRUPT';
  return null;
}

export function resolveChoice(state: GameState, choice: EventChoice): void {
  const event = state.currentEvent;
  if (!event) return;

  const successRate = computeSuccessRate(state, choice);
  const roll = Math.random() * 100;
  const tier = rollTier(state, choice, roll);
  const rawOutcome = resolveOutcome(choice, tier);
  const applied = applyOutcome(state, event, choice, rawOutcome, tier);

  if (!state.seenEventIds.includes(event.id)) state.seenEventIds.push(event.id);
  state.eventsCompletedThisYear += 1;

  const entry: ChronicleEntry = {
    year: state.currentHoroscope.year,
    stemBranch: state.currentHoroscope.stemBranch,
    eventId: event.id,
    eventTitle: event.title,
    choiceLabel: choice.label,
    outcomeTier: tier,
    summary: applied.outcome.text,
    resourceDelta: { ...applied.resourceDelta },
    isHighlight: tier === 'CRIT' || Math.abs(applied.resourceDelta.CASH ?? 0) >= 50 || event.category === 'BLACK_SWAN' || event.category === 'KARMA_TRIAL'
  };
  state.chronicle.push(entry);

  state.lastResolution = {
    choiceLabel: choice.label,
    tier,
    rollValue: Math.round(roll * 10) / 10,
    successRate,
    outcome: { ...applied.outcome, resourceDelta: { ...applied.resourceDelta } }
  };
  state.phase = 'ROLL_AND_RESOLVE';
}

export function recordAiResolution(state: GameState, choiceLabel: string, tier: OutcomeTier, outcome: EventOutcome, notes: string[]): void {
  const event = state.currentEvent;
  if (!event) return;
  const applied = applyOutcome(state, event, { id: 'ai-free', label: choiceLabel, styleTag: '秘策', outcomes: { SUCCESS: outcome, FAIL: outcome } }, outcome, tier);
  void notes;
  if (!state.seenEventIds.includes(event.id)) state.seenEventIds.push(event.id);
  state.eventsCompletedThisYear += 1;
  state.chronicle.push({
    year: state.currentHoroscope.year,
    stemBranch: state.currentHoroscope.stemBranch,
    eventId: event.id,
    eventTitle: event.title,
    choiceLabel,
    outcomeTier: tier,
    summary: applied.outcome.text,
    resourceDelta: { ...applied.resourceDelta },
    isHighlight: tier === 'CRIT' || Math.abs(applied.resourceDelta.CASH ?? 0) >= 50,
    isAiGenerated: true
  });
  state.lastResolution = {
    choiceLabel,
    tier,
    rollValue: -1,
    successRate: -1,
    outcome: { ...applied.outcome, resourceDelta: { ...applied.resourceDelta } },
    isAiGenerated: true
  };
  state.phase = 'ROLL_AND_RESOLVE';
}

export type YearAdvanceResult = 'ADVANCED' | 'ENDING_BANKRUPT' | 'RUN_COMPLETE';

/** 結束本年、進入次年；回傳結果供 UI 決定導航。 */
export function advanceYear(state: GameState): YearAdvanceResult {
  if (state.resources.CASH < -100) state.consecutiveDebtYears += 1; else state.consecutiveDebtYears = 0;

  if (state.consecutiveDebtYears >= 2) {
    state.matchedEndingId = 'early-bankrupt';
    state.phase = 'ENDING';
    return 'ENDING_BANKRUPT';
  }

  const nextIndex = state.currentYearIndex + 1;
  if (nextIndex >= TOTAL_YEARS) {
    finishRun(state);
    return 'RUN_COMPLETE';
  }
  state.currentYearIndex = nextIndex;
  state.eventsCompletedThisYear = 0;
  state.currentHoroscope = buildYearHoroscope(state.birthInput, state.startYear + nextIndex);
  state.currentEvent = null;
  state.lastResolution = null;
  state.historyResources.push({
    year: state.startYear + nextIndex,
    CASH: state.resources.CASH,
    HP: state.resources.HP,
    SAN: state.resources.SAN,
    REP: state.resources.REP
  });
  lastAnnualNotes = applyAnnualEffects(state);
  state.phase = 'YEAR_INTRO';
  return 'ADVANCED';
}

export function finishRun(state: GameState, earlyTrigger?: EarlyTrigger | null): string {
  const trigger = earlyTrigger ?? checkEarlyTrigger(state);
  let endingId: string;
  if (trigger === 'HP_ZERO') endingId = 'early-hp';
  else if (trigger === 'SAN_ZERO') endingId = state.resources.CASH >= 150 ? 'hidden-hualien' : 'early-burnout';
  else if (trigger === 'BANKRUPT') endingId = 'early-bankrupt';
  else endingId = matchNaturalEnding(state).id;
  state.matchedEndingId = endingId;
  state.phase = 'ENDING';
  return endingId;
}

function conditionMatches(e: EndingDefinition, state: GameState): boolean {
  const c = e.condition;
  if (c.earlyTrigger) return false; // 提前結束僅由 finishRun 觸發路徑匹配
  if (c.minCash !== undefined && state.resources.CASH < c.minCash) return false;
  if (c.maxCash !== undefined && state.resources.CASH > c.maxCash) return false;
  if (c.minRep !== undefined && state.resources.REP < c.minRep) return false;
  if (c.minSan !== undefined && state.resources.SAN < c.minSan) return false;
  if (c.minHp !== undefined && state.resources.HP < c.minHp) return false;
  if (c.minRelics !== undefined && state.relicIds.length < c.minRelics) return false;
  if (c.requireKarmaAwakened && !state.karmaAwakened) return false;
  if (c.requiredFlags && !c.requiredFlags.every(f => state.flags.includes(f))) return false;
  return true;
}

export function matchNaturalEnding(state: GameState): EndingDefinition {
  const sorted = [...ENDINGS].sort((a, b) => b.priority - a.priority);
  for (const e of sorted) {
    if (conditionMatches(e, state)) return e;
  }
  return ENDINGS.find(e => e.id === 'b-survivor')!;
}

export function getMatchedEnding(state: GameState): EndingDefinition | null {
  if (!state.matchedEndingId) return null;
  return ENDINGS.find(e => e.id === state.matchedEndingId) ?? null;
}

/** 高光年份：依 |ΔCASH| + |ΔREP|×3 + 是否高光，選出前 3 個轉折年份。 */
export function pickHighlightYears(state: GameState, count = 3): Array<{ year: number; stemBranch: string; title: string; choiceLabel: string; tier: OutcomeTier; deltaCash: number; deltaRep: number }> {
  const entries = state.chronicle.map(e => ({
    entry: e,
    deltaCash: e.resourceDelta.CASH ?? 0,
    deltaRep: e.resourceDelta.REP ?? 0,
    score: Math.abs(e.resourceDelta.CASH ?? 0) + Math.abs(e.resourceDelta.REP ?? 0) * 3 + (e.isHighlight ? 40 : 0)
  }));
  entries.sort((a, b) => b.score - a.score);
  const byYear = new Map<number, (typeof entries)[number]>();
  for (const e of entries) {
    if (!byYear.has(e.entry.year)) byYear.set(e.entry.year, e);
    if (byYear.size >= count) break;
  }
  return [...byYear.values()]
    .sort((a, b) => a.entry.year - b.entry.year)
    .map(e => ({
      year: e.entry.year,
      stemBranch: e.entry.stemBranch,
      title: e.entry.eventTitle,
      choiceLabel: e.entry.choiceLabel,
      tier: e.entry.outcomeTier,
      deltaCash: e.deltaCash,
      deltaRep: e.deltaRep
    }));
}

export function serializeState(state: GameState): string {
  return JSON.stringify(state);
}

export function deserializeState(json: string): GameState | null {
  try {
    const data = JSON.parse(json) as GameState;
    if (typeof data !== 'object' || data === null) return null;
    if (!data.version || !data.scenarioId || !data.profile) return null;
    return data;
  } catch {
    return null;
  }
}
