import type {
  ChronicleEntry,
  DynamicDifficultyRule,
  EndingDefinition,
  EventCard,
  EventChoice,
  EventOutcome,
  GameState,
  OutcomeTier,
  PlayerBirthInput,
  Relic,
  RelicRuleState,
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
export const GAME_VERSION = '1.1.0';

export function clampNum(min: number, max: number, v: number): number {
  return Math.min(max, Math.max(min, v));
}

const STAT_KEYS: StatKey[] = ['DEC', 'FIN', 'SOC', 'WIL', 'LUK'];
export const RESOURCE_KEYS: ResourceKey[] = ['CASH', 'HP', 'SAN', 'REP'];

export const STAT_LABEL: Record<StatKey, string> = { DEC: '決斷', FIN: '財經', SOC: '社交', WIL: '意志', LUK: '氣運' };
export const RESOURCE_LABEL: Record<ResourceKey, string> = { CASH: '資金', HP: '健康', SAN: '心智', REP: '聲望' };

const STAT_TO_PALACE: Record<StatKey, string> = {
  DEC: '官祿宮',
  FIN: '財帛宮',
  SOC: '僕役宮',
  WIL: '疾厄宮',
  LUK: '遷移宮'
};

export function createEmptyRelicState(): RelicRuleState {
  return {
    pojunBoostYearIndex: null,
    tianliangCharges: 0,
    tianliangPenaltyYearIndex: null,
    tanlangDoubleCritEventId: null,
    taiyinShadow: 0,
    tianjiBlindMode: false,
    karmaBondArmed: false,
    karmaBacklashDueYearIndex: null,
    ziweiShiftedYearIndex: null,
    ziweiShiftedPalace: null,
    lianzhenStreak: 0,
    abacusFinBoostFromYearIndex: null,
    abacusBoostActiveYearIndex: null
  };
}

export function ensureRelicState(state: GameState): RelicRuleState {
  if (!state.relicState) {
    state.relicState = createEmptyRelicState();
    return state.relicState;
  }
  const defaults = createEmptyRelicState();
  const rs = state.relicState;
  for (const k of Object.keys(defaults) as Array<keyof RelicRuleState>) {
    if (rs[k] === undefined) {
      (rs as unknown as Record<string, unknown>)[k] = defaults[k];
    }
  }
  return rs;
}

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
  let sum = state.relicIds.reduce((acc, id) => acc + (getRelicById(id)?.statBonuses?.[key] ?? 0), 0);
  const rs = state.relicState;
  if (key === 'FIN' && rs?.abacusBoostActiveYearIndex === state.currentYearIndex) {
    sum += 8;
  }
  return sum;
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

/** 取出事件對應之所有宮位（合併 palace 與 palaceAffinity）。 */
export function eventPalaces(event: EventCard | null | undefined): string[] {
  if (!event) return [];
  const set = new Set<string>();
  if (typeof event.palace === 'string') set.add(event.palace);
  else if (Array.isArray(event.palace)) event.palace.forEach(p => set.add(p));
  (event.palaceAffinity ?? []).forEach(p => set.add(p));
  return [...set];
}

export function isEmptyPalaceEvent(state: GameState, event: EventCard | null | undefined): boolean {
  if (!event) return false;
  const empties = state.profile.emptyPalaces ?? [];
  if (empties.length === 0) return false;
  return eventPalaces(event).some(p => empties.includes(p));
}

export function matchedDifficultyRules(state: GameState, event: EventCard | null | undefined): DynamicDifficultyRule[] {
  if (!event?.dynamicDifficultyFlags) return [];
  return event.dynamicDifficultyFlags.filter(rule => state.flags.includes(rule.flag));
}

export function isChoiceVisible(state: GameState, choice: EventChoice): boolean {
  if (choice.requiredRelicId && !state.relicIds.includes(choice.requiredRelicId)) return false;
  if (choice.requiredMinCash !== undefined && state.resources.CASH < choice.requiredMinCash) return false;
  if (choice.requiredFlags && !choice.requiredFlags.every(f => state.flags.includes(f))) return false;
  if (choice.requireAnyFlags && choice.requireAnyFlags.length > 0 && !choice.requireAnyFlags.some(f => state.flags.includes(f))) return false;
  if (choice.excludeFlags && choice.excludeFlags.some(f => state.flags.includes(f))) return false;
  return true;
}

export function getEffectiveCheckStat(state: GameState, choice: EventChoice, event?: EventCard | null): { stat: StatKey | undefined; mirroredEmpty: boolean } {
  if (!choice.checkStat) return { stat: undefined, mirroredEmpty: false };
  if (event && hasRelic(state, 'empty-mirror') && isEmptyPalaceEvent(state, event)) {
    let bestKey: StatKey = choice.checkStat;
    let bestVal = effectiveStat(state, bestKey);
    for (const k of STAT_KEYS) {
      const val = effectiveStat(state, k);
      if (val > bestVal) {
        bestVal = val;
        bestKey = k;
      }
    }
    return { stat: bestKey, mirroredEmpty: true };
  }
  return { stat: choice.checkStat, mirroredEmpty: false };
}

export function computeEffectiveDifficulty(state: GameState, choice: EventChoice, event?: EventCard | null): number {
  let diff = choice.difficulty ?? 60;
  for (const rule of matchedDifficultyRules(state, event)) {
    diff += rule.delta;
  }
  if (hasRelic(state, 'tianliang-talisman') && state.relicState?.tianliangPenaltyYearIndex === state.currentYearIndex) {
    diff += 8;
  }
  return Math.round(clampNum(35, 95, diff));
}

export function isBlindModeActive(state: GameState): boolean {
  return hasRelic(state, 'tianji-meter') && Boolean(state.relicState?.tianjiBlindMode);
}

export function isKarmaBondReady(state: GameState): boolean {
  return hasRelic(state, 'karma-bond') && Boolean(state.relicState?.karmaBondArmed) && state.resources.HP > 15;
}

export function computeSuccessRate(state: GameState, choice: EventChoice, event?: EventCard | null): number {
  if (isKarmaBondReady(state) && choice.checkStat) return 100;
  if (!choice.checkStat) return 100;
  const rs = ensureRelicState(state);
  const { stat } = getEffectiveCheckStat(state, choice, event);
  const eff = effectiveStat(state, stat!);
  const difficulty = computeEffectiveDifficulty(state, choice, event);
  let rate = 60 + (eff - difficulty) * 0.8;
  if (state.profile.natalTrait.effectKey === 'STAGE_CHARISMA' && (choice.styleTag === '人情' || choice.styleTag === '巧思')) {
    rate += 12;
  }
  if (choice.bonusSuccessRate) {
    rate += choice.bonusSuccessRate;
  }
  if (hasRelic(state, 'pojun-seal') && rs.pojunBoostYearIndex !== null && state.currentYearIndex === rs.pojunBoostYearIndex + 1 && choice.styleTag === '豪賭') {
    rate += 15;
  }
  if (hasRelic(state, 'taiyin-ledger') && event?.category === 'KARMA_TRIAL' && rs.taiyinShadow > 0) {
    rate += Math.min(24, Math.round(rs.taiyinShadow));
  }
  return Math.round(clampNum(15, 95, rate));
}

export function critThreshold(state: GameState, successRate: number): number {
  if (successRate >= 100 && isKarmaBondReady(state)) return 100;
  const ratio = 0.22 + (effectiveLuk(state) - 50) * 0.002 + (hasCritBoost(state) ? 0.08 : 0);
  const blindBonus = isBlindModeActive(state) ? 12 : 0;
  return Math.min(successRate, successRate * ratio + blindBonus);
}

export function rollTier(state: GameState, choice: EventChoice, roll: number, event?: EventCard | null): OutcomeTier {
  if (!choice.checkStat) return 'SUCCESS';
  if (isKarmaBondReady(state)) return 'CRIT';
  const successRate = computeSuccessRate(state, choice, event);
  const noPartial = !!(event && hasRelic(state, 'empty-mirror') && isEmptyPalaceEvent(state, event));
  if (roll <= critThreshold(state, successRate)) return 'CRIT';
  if (roll <= successRate) return 'SUCCESS';
  if (!noPartial && roll <= successRate + 12) return 'PARTIAL';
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

function scaleNegativeDeltas(delta: Partial<Record<ResourceKey, number>>, factor: number): Partial<Record<ResourceKey, number>> {
  const out: Partial<Record<ResourceKey, number>> = { ...delta };
  for (const k of RESOURCE_KEYS) {
    const v = out[k];
    if (v !== undefined && v < 0) out[k] = Math.round(v * factor);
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

/** 天梁護身符專用：將翻車改寫為「勉強達成」並保留 SUCCESS 半數正向收益，不附額外重扣。 */
function resolveTianliangSavedOutcome(choice: EventChoice): EventOutcome {
  const halved = scalePositiveDeltas(choice.outcomes.SUCCESS.resourceDelta, ['CASH', 'REP', 'HP', 'SAN'], 0.5);
  for (const k of RESOURCE_KEYS) {
    const v = halved[k];
    if (v !== undefined && v < 0) delete halved[k];
    if (v !== undefined && v > 0) halved[k] = Math.floor(v);
  }
  return {
    ...choice.outcomes.SUCCESS,
    resourceDelta: halved,
    statDelta: undefined,
    text: `${choice.outcomes.SUCCESS.text}（天梁護身符化解險象，保留半數收益）`
  };
}

const BETRAYAL_KEYWORDS = ['合夥', '合約', '財務', '陷阱', '詐騙', '對賭', '融資', '股權', '併購', '裁員', '資遣', '投資', '違約', '掏空'];
const PARACHUTE_KEYWORDS = ['裁員', '併購', '資遣', '組織重整', '重整', '整併', '瘦身'];
const DEBT_FAVOR_KEYWORDS = ['借錢', '債務', '債局', '人情', '保證書', '連帶', '借據', '親戚', '家族', '餐桌'];

export function matchesKeywords(event: EventCard, keywords: string[]): boolean {
  const hay = `${event.title} ${event.body}`;
  return keywords.some(k => hay.includes(k));
}

export function isDebtOrFavorEvent(event: EventCard): boolean {
  return event.arcId === 'cousin-debt-arc' || matchesKeywords(event, DEBT_FAVOR_KEYWORDS);
}

export interface AppliedOutcome {
  outcome: EventOutcome;
  resourceDelta: Partial<Record<ResourceKey, number>>;
  notes: string[];
}

/** 套用 outcome 到 state（含天賦與所有規則改寫型遺物修飾），回傳實際生效數值。 */
export function applyOutcome(state: GameState, event: EventCard, choice: EventChoice, outcome: EventOutcome, tier?: OutcomeTier): AppliedOutcome {
  const rs = ensureRelicState(state);
  const notes: string[] = [];
  let delta: Partial<Record<ResourceKey, number>> = { ...outcome.resourceDelta };
  const trait = state.profile.natalTrait.effectKey;
  const isFail = tier === 'FAIL';
  const isCrit = tier === 'CRIT';
  const isSuccessOrCrit = tier === 'CRIT' || tier === 'SUCCESS';

  // 貪狼博弈籌碼：重抽後難度更高的事件大成功獎勵變 2 倍
  if (isCrit && hasRelic(state, 'tanlang-chip') && rs.tanlangDoubleCritEventId === event.id) {
    delta = scalePositiveDeltas(delta, RESOURCE_KEYS, 2);
    rs.tanlangDoubleCritEventId = null;
    notes.push('貪狼博弈籌碼：高難重抽大成功獎勵 ×2');
  }

  // 動態難度因果旗標（例：deep_debt 讓大成功獎勵翻倍）
  if (isCrit && matchedDifficultyRules(state, event).some(r => r.doubleCritReward)) {
    delta = scalePositiveDeltas(delta, RESOURCE_KEYS, 2);
    notes.push('深陷債局逆襲：大成功獎勵 ×2');
  }

  // BREAKTHROUGH：豪賭/硬剛 → 大成功/成功 資金 ×1.35、翻車（FAIL）資金 ×1.2
  if (trait === 'BREAKTHROUGH' && (choice.styleTag === '豪賭' || choice.styleTag === '硬剛')) {
    if (delta.CASH !== undefined) {
      const cashFail = isFail || (tier === undefined && delta.CASH < 0);
      if (cashFail && delta.CASH < 0) { delta.CASH = Math.round(delta.CASH * 1.2); notes.push('破局先鋒：翻車損失 ×1.2'); }
      else if (!cashFail && delta.CASH > 0 && (tier === undefined || isSuccessOrCrit)) {
        delta.CASH = Math.round(delta.CASH * 1.35);
        notes.push('破局先鋒：成功收益 ×1.35');
      }
    }
  }

  // 廉貞烈火契約：連勝 2 次後進入連勝狀態（資金/聲望獲取 +40%），但翻車負面懲罰加倍；勉強達成亦中斷連勝
  if (hasRelic(state, 'lianzhen-pact') && tier !== undefined) {
    if (isSuccessOrCrit) {
      rs.lianzhenStreak += 1;
      if (rs.lianzhenStreak >= 2) {
        delta = scalePositiveDeltas(delta, ['CASH', 'REP'], 1.4);
        notes.push(`廉貞烈火契約：連勝 ×${rs.lianzhenStreak} 收益 +40%`);
      }
    } else if (isFail) {
      delta = scaleNegativeDeltas(delta, 2);
      rs.lianzhenStreak = 0;
      notes.push('廉貞烈火契約：翻車懲罰雙倍・連勝中斷');
    } else {
      rs.lianzhenStreak = 0;
    }
  }

  // 紫微敕令璽：本年若轉移流忌至本事件宮位，翻車懲罰雙倍
  if (isFail && hasRelic(state, 'ziwei-edict') && rs.ziweiShiftedYearIndex === state.currentYearIndex && rs.ziweiShiftedPalace) {
    if (eventPalaces(event).includes(rs.ziweiShiftedPalace)) {
      delta = scaleNegativeDeltas(delta, 2);
      notes.push(`紫微敕令璽：${rs.ziweiShiftedPalace}扛傷・翻車懲罰雙倍`);
    }
  }

  // STAMINA_SAVER：負向 健康/心智 減少 25%（無條件捨去）
  if (trait === 'STAMINA_SAVER') {
    for (const k of ['HP', 'SAN'] as ResourceKey[]) {
      const v = delta[k];
      if (v !== undefined && v < 0) delta[k] = -Math.floor(Math.abs(v) * 0.75);
    }
  }

  // emergency-fund：單次負向資金減傷 15%
  if (relicsWithTag(state, 'CASH_SHIELD').length > 0 && delta.CASH !== undefined && delta.CASH < 0) {
    delta.CASH = -Math.floor(Math.abs(delta.CASH) * 0.85);
    notes.push('緊急備用金帳戶：資金減傷 15%');
  }

  // thick-skin：負向心智減傷 30%
  if (relicsWithTag(state, 'SAN_RECOVERY').length > 0 && delta.SAN !== undefined && delta.SAN < 0) {
    delta.SAN = -Math.floor(Math.abs(delta.SAN) * 0.7);
    notes.push('黑粉免疫體質：心智減傷 30%');
  }

  // mentor-blessing：正向聲望 ×1.25
  if (hasRelic(state, 'mentor-blessing') && delta.REP !== undefined && delta.REP > 0) {
    delta.REP = Math.round(delta.REP * 1.25);
    notes.push('業界大老背書：聲望 +25%');
  }

  // iron-contract / karma-eye：免疫合夥與財務陷阱類翻車（負向資金歸零）
  if (relicsWithTag(state, 'IMMUNE_BETRAYAL').length > 0 && delta.CASH !== undefined && delta.CASH < 0 && matchesKeywords(event, BETRAYAL_KEYWORDS)) {
    delta.CASH = 0;
    notes.push('免疫合夥與財務陷阱：資金損失歸零');
  }

  // golden-parachute：裁員／併購類事件 +80 資金、+5 心智
  if (hasRelic(state, 'golden-parachute') && matchesKeywords(event, PARACHUTE_KEYWORDS)) {
    delta.CASH = (delta.CASH ?? 0) + 80;
    delta.SAN = (delta.SAN ?? 0) + 5;
    notes.push('黃金降落傘條款：補償 +80、心智 +5');
  }

  // 破軍孤星印：選「豪賭」翻車免扣心智改扣等量聲望，下一年豪賭勝率 +15%
  if (isFail && choice.styleTag === '豪賭' && hasRelic(state, 'pojun-seal')) {
    if ((delta.SAN ?? 0) < 0) {
      delta.REP = (delta.REP ?? 0) + delta.SAN!;
      delta.SAN = 0;
    }
    rs.pojunBoostYearIndex = state.currentYearIndex;
    notes.push('破軍孤星印：免扣心智改扣聲望，下年豪賭勝率 +15%');
  }

  // 因果隱藏選項免疫心智懲罰
  if (choice.immuneSanLoss && (delta.SAN ?? 0) < 0) {
    delta.SAN = 0;
    notes.push('出示鐵證：免除心智懲罰');
  }

  // 斷弦金算盤（覺醒遺物）：遇人情／債務資金損失且聲望 ≥ 6，耗 6 聲望減半資金損失並轉下年財經 +8
  if (hasRelic(state, 'broken-abacus') && isDebtOrFavorEvent(event) && (delta.CASH ?? 0) < 0 && state.resources.REP >= 6) {
    delta.CASH = -Math.floor(Math.abs(delta.CASH!) * 0.5);
    delta.REP = (delta.REP ?? 0) - 6;
    rs.abacusFinBoostFromYearIndex = state.currentYearIndex;
    notes.push('斷弦金算盤：耗 6 聲望減半資金損失・下年財經 +8');
  }

  // 太陰暗帳冊：損失心智或聲望的 50% 累計為陰影值（上限 +24）
  if (hasRelic(state, 'taiyin-ledger')) {
    const sanLoss = (delta.SAN ?? 0) < 0 ? Math.abs(delta.SAN!) : 0;
    const repLoss = (delta.REP ?? 0) < 0 ? Math.abs(delta.REP!) : 0;
    const gain = Math.round((sanLoss + repLoss) * 0.5);
    if (gain > 0 && rs.taiyinShadow < 24) {
      rs.taiyinShadow = Math.min(24, rs.taiyinShadow + gain);
      notes.push(`太陰暗帳冊：陰影值累計至 +${rs.taiyinShadow}%`);
    }
  }

  // 巨門破局舌：「人情／巧思」檢定達勉強以上時，額外寫入正面因果旗標
  if (hasRelic(state, 'jumen-tongue') && (choice.styleTag === '人情' || choice.styleTag === '巧思') && (tier === 'CRIT' || tier === 'SUCCESS' || tier === 'PARTIAL')) {
    if (!state.flags.includes('jumen_insight')) {
      state.flags.push('jumen_insight');
      notes.push('巨門破局舌：寫入正面因果旗標「破局舌鋒」');
    }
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

  // 若為業力反噬卡，結算後清除待觸發標記
  if (event.isKarmaBacklash) {
    rs.karmaBacklashDueYearIndex = null;
  }

  return { outcome, resourceDelta: delta, notes };
}

/** 獲得遺物（含即時效果）。 */
export function addRelic(state: GameState, relicId: string): boolean {
  if (!getRelicById(relicId)) return false;
  if (state.relicIds.includes(relicId)) return false;
  state.relicIds.push(relicId);
  const rs = ensureRelicState(state);
  if (relicId === 'viral-post') state.resources.REP += 12;
  if (relicId === 'fortune-compass') state.rerollsLeft += 2;
  if (relicId === 'tanlang-chip') state.rerollsLeft += 1;
  if (relicId === 'tianliang-talisman') rs.tianliangCharges = 2;
  return true;
}

/** 紫微敕令璽：將當年流年化忌轉移至最高屬性對應宮位扛傷，消解當年流忌屬性減益。 */
export function activateZiweiEdict(state: GameState): { ok: boolean; palace?: string; message: string } {
  const rs = ensureRelicState(state);
  if (!hasRelic(state, 'ziwei-edict')) return { ok: false, message: '尚未持有紫微敕令璽。' };
  if (rs.ziweiShiftedYearIndex === state.currentYearIndex) return { ok: false, message: '本年已啟動紫微敕令。' };

  // 找出當前最高屬性並對應宮位
  let bestKey: StatKey = 'DEC';
  let bestVal = effectiveStat(state, bestKey);
  for (const k of STAT_KEYS) {
    const v = effectiveStat(state, k);
    if (v > bestVal) { bestVal = v; bestKey = k; }
  }
  const targetPalace = STAT_TO_PALACE[bestKey];
  const jiPalace = state.currentHoroscope.jiPalace;

  // 還原當年流忌負向屬性修正
  const restore = (k: StatKey, amt: number) => {
    const cur = state.currentHoroscope.statModifiers[k] ?? 0;
    const next = cur + amt;
    if (next === 0) delete state.currentHoroscope.statModifiers[k];
    else state.currentHoroscope.statModifiers[k] = next;
    if (state.currentHoroscope.cancelledStats) {
      state.currentHoroscope.cancelledStats = state.currentHoroscope.cancelledStats.filter(x => x !== k);
    }
  };
  if (['財帛宮', '田宅宮'].includes(jiPalace)) { restore('FIN', 6); restore('LUK', 6); }
  else if (['疾厄宮', '福德宮'].includes(jiPalace)) { restore('WIL', 6); }
  else if (['僕役宮', '夫妻宮'].includes(jiPalace)) { restore('SOC', 6); }
  else { restore('LUK', 6); }

  state.currentHoroscope.jiPalace = targetPalace;
  rs.ziweiShiftedYearIndex = state.currentYearIndex;
  rs.ziweiShiftedPalace = targetPalace;
  return {
    ok: true,
    palace: targetPalace,
    message: `已將流年化忌轉移至${targetPalace}扛傷，今年流忌屬性減益消解（但${targetPalace}事件翻車懲罰雙倍）。`
  };
}

export function toggleKarmaBond(state: GameState): boolean {
  const rs = ensureRelicState(state);
  if (!hasRelic(state, 'karma-bond') || state.resources.HP <= 15) {
    rs.karmaBondArmed = false;
    return false;
  }
  rs.karmaBondArmed = !rs.karmaBondArmed;
  return rs.karmaBondArmed;
}

export function toggleTianjiBlind(state: GameState): boolean {
  const rs = ensureRelicState(state);
  if (!hasRelic(state, 'tianji-meter')) {
    rs.tianjiBlindMode = false;
    return false;
  }
  rs.tianjiBlindMode = !rs.tianjiBlindMode;
  return rs.tianjiBlindMode;
}

/** 本次（最近一次）createNewGame / advanceYear 觸發的遺物年度收益筆記，供流年橫幅顯示。 */
export let lastAnnualNotes: string[] = [];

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
  checkStat: StatKey;
  mirroredEmpty: boolean;
  difficulty: number;
  effStat: number;
  baseRate: number;
  statPart: number;
  traitPart: number;
  bonusPart: number;
  successRate: number;
  critThreshold: number;
  noPartial: boolean;
  notes: string[];
}

export function explainRate(state: GameState, choice: EventChoice, event?: EventCard | null): RateBreakdown | null {
  if (!choice.checkStat) return null;
  const rs = ensureRelicState(state);
  const { stat, mirroredEmpty } = getEffectiveCheckStat(state, choice, event);
  const difficulty = computeEffectiveDifficulty(state, choice, event);
  const effStat = effectiveStat(state, stat!);
  const statPart = Math.round((effStat - difficulty) * 0.8 * 10) / 10;
  const traitPart = state.profile.natalTrait.effectKey === 'STAGE_CHARISMA' && (choice.styleTag === '人情' || choice.styleTag === '巧思') ? 12 : 0;

  let bonusPart = 0;
  const notes: string[] = [];
  if (mirroredEmpty) notes.push(`空宮借星鏡：改用${STAT_LABEL[stat!]}檢定（取消勉強達成）`);
  if (choice.bonusSuccessRate) {
    bonusPart += choice.bonusSuccessRate;
    notes.push(`鐵證加成 +${choice.bonusSuccessRate}%`);
  }
  if (hasRelic(state, 'pojun-seal') && rs.pojunBoostYearIndex !== null && state.currentYearIndex === rs.pojunBoostYearIndex + 1 && choice.styleTag === '豪賭') {
    bonusPart += 15;
    notes.push('破軍孤星印 +15%');
  }
  if (hasRelic(state, 'taiyin-ledger') && event?.category === 'KARMA_TRIAL' && rs.taiyinShadow > 0) {
    const shadow = Math.min(24, Math.round(rs.taiyinShadow));
    bonusPart += shadow;
    notes.push(`太陰暗帳冊 +${shadow}%`);
  }
  if (hasRelic(state, 'tianliang-talisman') && rs.tianliangPenaltyYearIndex === state.currentYearIndex) {
    notes.push('天梁護身代價：難度 +8');
  }
  for (const rule of matchedDifficultyRules(state, event)) {
    notes.push(rule.note);
  }

  const successRate = computeSuccessRate(state, choice, event);
  const noPartial = !!(event && hasRelic(state, 'empty-mirror') && isEmptyPalaceEvent(state, event));
  return {
    checkStat: stat!,
    mirroredEmpty,
    difficulty,
    effStat,
    baseRate: 60,
    statPart,
    traitPart,
    bonusPart,
    successRate,
    critThreshold: Math.round(critThreshold(state, successRate) * 10) / 10,
    noPartial,
    notes
  };
}

/** 遺物三選一草案：第 3／7 年底，優先保障規則改寫型遺物登場（至少 2 件，若池充足）。 */
export function rollRelicDraft(state: GameState, count = 3): Relic[] {
  const pool = RELICS.filter(r => r.rarity !== 'AWAKENED' && !state.relicIds.includes(r.id));
  const weightOf = (r: Relic) => {
    const base = r.rarity === 'COMMON' ? 35 : r.rarity === 'RARE' ? 40 : 20;
    return r.isRuleRelic ? base * 2.2 : base;
  };
  const pickFrom = (list: Relic[]): Relic => {
    const total = list.reduce((s, r) => s + weightOf(r), 0);
    let roll = Math.random() * total;
    for (const r of list) {
      roll -= weightOf(r);
      if (roll <= 0) return r;
    }
    return list[list.length - 1];
  };

  const picked: Relic[] = [];
  const remaining = [...pool];
  const ruleRemaining = () => remaining.filter(r => r.isRuleRelic);

  // 優先抽出最多 2 件規則型遺物，確保每輪構築都能摸到規則改寫樂趣
  while (picked.length < Math.min(2, count) && ruleRemaining().length > 0) {
    const chosen = pickFrom(ruleRemaining());
    picked.push(chosen);
    const idx = remaining.findIndex(r => r.id === chosen.id);
    if (idx >= 0) remaining.splice(idx, 1);
  }
  while (picked.length < count && remaining.length > 0) {
    const chosen = pickFrom(remaining);
    picked.push(chosen);
    const idx = remaining.findIndex(r => r.id === chosen.id);
    if (idx >= 0) remaining.splice(idx, 1);
  }
  return picked;
}

export function applyAnnualEffects(state: GameState): string[] {
  const rs = ensureRelicState(state);
  const notes: string[] = [];

  if (rs.abacusFinBoostFromYearIndex !== null && state.currentYearIndex === rs.abacusFinBoostFromYearIndex + 1) {
    rs.abacusBoostActiveYearIndex = state.currentYearIndex;
    rs.abacusFinBoostFromYearIndex = null;
    notes.push('斷弦金算盤：本年財經 +8 生效');
  } else if (rs.abacusBoostActiveYearIndex !== state.currentYearIndex) {
    rs.abacusBoostActiveYearIndex = null;
  }

  for (const id of [...state.relicIds]) {
    const relic = getRelicById(id);
    if (!relic) continue;
    if (id === 'etf-snowball') {
      const growth = Math.min(80, Math.floor(Math.max(0, state.resources.CASH) * 0.08));
      if (growth > 0) { state.resources.CASH += growth; notes.push(`複利高股息雪球生息 +${growth}`); }
      continue;
    }
    if (id === 'karma-vault') { state.resources.CASH += 35; notes.push('定海金庫：年度資金 +35'); continue; }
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

function averageCardDifficulty(card: EventCard): number {
  const diffs = card.choices.filter(c => c.checkStat).map(c => c.difficulty ?? 60);
  if (diffs.length === 0) return 50;
  return diffs.reduce((a, b) => a + b, 0) / diffs.length;
}

export function drawNextEvent(state: GameState, excludeIds: string[] = []): EventCard | null {
  const rs = ensureRelicState(state);
  const yIdx = state.currentYearIndex;
  const currentYear = yIdx + 1;
  const allScenarioCards = scenarioEvents(state);

  // 業力債券簿反噬保底：到期年強制插入反噬事件卡
  if (rs.karmaBacklashDueYearIndex !== null) {
    const backlash = allScenarioCards.find(
      e => e.isKarmaBacklash && !state.seenEventIds.includes(e.id) && !excludeIds.includes(e.id)
    );
    if (backlash && (yIdx >= rs.karmaBacklashDueYearIndex || (yIdx === rs.karmaBacklashDueYearIndex - 1 && state.eventsCompletedThisYear === 1))) {
      return backlash;
    }
  }

  let candidates = allScenarioCards.filter(e => {
    if (e.isKarmaBacklash) return false;
    if (excludeIds.includes(e.id)) return false;
    if (e.once && state.seenEventIds.includes(e.id)) return false;
    if (e.minYearIndex !== undefined && yIdx < e.minYearIndex) return false;
    if (e.maxYearIndex !== undefined && yIdx > e.maxYearIndex) return false;
    if (e.yearRange && (currentYear < e.yearRange[0] || currentYear > e.yearRange[1])) return false;
    if (e.requiredFlags && !e.requiredFlags.every(f => state.flags.includes(f))) return false;
    if (e.requireAnyFlags && e.requireAnyFlags.length > 0 && !e.requireAnyFlags.some(f => state.flags.includes(f))) return false;
    if (e.forbiddenFlags && e.forbiddenFlags.some(f => state.flags.includes(f))) return false;
    if (e.excludeFlags && e.excludeFlags.some(f => state.flags.includes(f))) return false;
    return true;
  });

  // 單局不重複：優先從未見過的牌抽；池抽空才放寬
  const unseen = candidates.filter(e => !state.seenEventIds.includes(e.id));
  if (unseen.length > 0) candidates = unseen;

  // 化忌試煉保底：第 5–8 年（index 4..7）且尚未覺醒、尚未抽過化忌試煉 → 優先替換為因果鏈 Stage 3 試煉
  const trialSeen = state.seenEventIds.some(id => allScenarioCards.find(e => e.id === id)?.category === 'KARMA_TRIAL');
  if (yIdx >= 4 && yIdx <= 7 && !state.karmaAwakened && !trialSeen && state.eventsCompletedThisYear === 0) {
    const trials = candidates.filter(e => e.category === 'KARMA_TRIAL');
    const arcTrials = trials.filter(e => e.stage === 3 && e.arcId);
    if (arcTrials.length > 0) return arcTrials[0];
    const targeted = trials.filter(e => (e.karmaPalaceTarget ?? []).includes(state.profile.karmaPalace));
    const generic = trials.filter(e => !(e.karmaPalaceTarget ?? []).length);
    const pool = targeted.length > 0 ? targeted : (generic.length > 0 ? generic : trials);
    if (pool.length > 0) return pool[Math.floor(Math.random() * pool.length)];
  }

  // 非保底年份排除化忌試煉
  candidates = candidates.filter(e => e.category !== 'KARMA_TRIAL' || (yIdx >= 4 && yIdx <= 7 && !state.karmaAwakened));
  if (candidates.length === 0) return null;

  // 因果鏈 Stage 1 優先（第 1 年首個事件）
  if (yIdx === 0 && state.eventsCompletedThisYear === 0) {
    const stage1 = candidates.filter(e => e.stage === 1 && e.arcId && !state.seenEventIds.includes(e.id));
    if (stage1.length > 0) return stage1[0];
  }

  // 因果鏈 Stage 2 動態優先（第 3–4 年）
  if (yIdx === 2 || yIdx === 3) {
    const stage2 = candidates.filter(e => e.stage === 2 && e.arcId && !state.seenEventIds.includes(e.id));
    if (stage2.length > 0) return stage2[0];
  }

  // 流年宮位加權：命中流年四化落宮 → ×3
  const { luPalace, quanPalace, kePalace, jiPalace } = state.currentHoroscope;
  const hits = [luPalace, quanPalace, kePalace, jiPalace];
  const weighted = candidates.map(card => {
    const boost = eventPalaces(card).some(p => hits.includes(p)) ? 3 : 1;
    return { card, weight: boost };
  });
  return weightedPick(weighted);
}

/** 重抽當前事件（消耗 1 次重抽次數）；支援貪狼博弈籌碼。 */
export function rerollCurrentEvent(state: GameState): boolean {
  if (state.rerollsLeft <= 0 || !state.currentEvent) return false;
  const oldEvent = state.currentEvent;
  const oldDiff = averageCardDifficulty(oldEvent);
  const rs = ensureRelicState(state);

  let next = drawNextEvent(state, [oldEvent.id, ...state.seenEventIds]);
  if (!next) {
    next = drawNextEvent(state, [oldEvent.id]);
    if (!next) return false;
  }
  state.rerollsLeft -= 1;
  state.currentEvent = next;
  if (hasRelic(state, 'tanlang-chip') && averageCardDifficulty(next) > oldDiff) {
    rs.tanlangDoubleCritEventId = next.id;
  } else if (rs.tanlangDoubleCritEventId === oldEvent.id) {
    rs.tanlangDoubleCritEventId = null;
  }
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
    relicState: createEmptyRelicState(),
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
  const rs = ensureRelicState(state);

  const bondActive = isKarmaBondReady(state) && !!choice.checkStat;
  const successRate = computeSuccessRate(state, choice, event);
  const critRate = choice.checkStat ? Math.round(critThreshold(state, successRate) * 10) / 10 : 0;
  const noPartial = !!(hasRelic(state, 'empty-mirror') && isEmptyPalaceEvent(state, event));
  const roll = bondActive ? 0 : Math.random() * 100;
  let tier = rollTier(state, choice, roll, event);
  const extraNotes: string[] = [];

  if (bondActive) {
    state.resources.HP -= 15;
    rs.karmaBondArmed = false;
    rs.karmaBacklashDueYearIndex = Math.min(TOTAL_YEARS - 1, state.currentYearIndex + 2);
    extraNotes.push('業力債券簿：透支 15 健康鎖定大成功（2 年內必遭業力反噬）');
  }

  let rawOutcome: EventOutcome;
  if (tier === 'FAIL' && hasRelic(state, 'tianliang-talisman') && rs.tianliangCharges > 0) {
    rs.tianliangCharges -= 1;
    rs.tianliangPenaltyYearIndex = state.currentYearIndex;
    tier = 'PARTIAL';
    rawOutcome = resolveTianliangSavedOutcome(choice);
    extraNotes.push(`天梁護身符：改寫翻車為勉強達成（剩餘 ${rs.tianliangCharges} 次，本年難度 +8）`);
  } else {
    rawOutcome = resolveOutcome(choice, tier);
  }

  const applied = applyOutcome(state, event, choice, rawOutcome, tier);
  const allNotes = [...extraNotes, ...applied.notes];
  const displayDelta = { ...applied.resourceDelta };
  if (bondActive) displayDelta.HP = (displayDelta.HP ?? 0) - 15;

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
    resourceDelta: { ...displayDelta },
    isHighlight: tier === 'CRIT' || Math.abs(displayDelta.CASH ?? 0) >= 50 || event.category === 'BLACK_SWAN' || event.category === 'KARMA_TRIAL'
  };
  state.chronicle.push(entry);

  state.lastResolution = {
    choiceLabel: choice.label,
    tier,
    rollValue: Math.round(roll * 10) / 10,
    successRate,
    critRate,
    noPartial,
    outcome: { ...applied.outcome, resourceDelta: displayDelta },
    notes: allNotes
  };
  state.phase = 'ROLL_AND_RESOLVE';
}

export function recordAiResolution(state: GameState, choiceLabel: string, tier: OutcomeTier, outcome: EventOutcome, notes: string[]): void {
  const event = state.currentEvent;
  if (!event) return;
  const applied = applyOutcome(state, event, { id: 'ai-free', label: choiceLabel, styleTag: '秘策', outcomes: { SUCCESS: outcome, FAIL: outcome } }, outcome, tier);
  const mergedNotes = [...notes, ...applied.notes];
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
    notes: mergedNotes,
    isAiGenerated: true
  };
  state.phase = 'ROLL_AND_RESOLVE';
}

export type YearAdvanceResult = 'ADVANCED' | 'ENDING_BANKRUPT' | 'RUN_COMPLETE';

/** 結束本年、進入次年；回傳結果供 UI 決定導航。 */
export function advanceYear(state: GameState): YearAdvanceResult {
  const rs = ensureRelicState(state);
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
  rs.karmaBondArmed = false;
  if (rs.tianliangPenaltyYearIndex !== null && rs.tianliangPenaltyYearIndex !== nextIndex) {
    rs.tianliangPenaltyYearIndex = null;
  }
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
  if (c.earlyTrigger) return false;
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
    ensureRelicState(data);
    return data;
  } catch {
    return null;
  }
}
