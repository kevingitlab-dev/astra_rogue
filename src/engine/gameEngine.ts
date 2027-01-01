import type {
  ActiveSkillState,
  ArchetypeTag,
  BossTrialState,
  ChronicleEntry,
  DynamicDifficultyRule,
  EndingDefinition,
  EndingRank,
  EventCard,
  EventChoice,
  EventOutcome,
  FateWagerState,
  FateWagerType,
  GameState,
  MarketOffer,
  MarketState,
  NatalTrait,
  OutcomeTier,
  PalaceNode,
  PlayerBirthInput,
  Relic,
  RelicRuleState,
  ResourceKey,
  RunMetrics,
  ScenarioId,
  StatKey
} from '../types/game';
import { buildNatalProfile, buildYearHoroscope } from './iztroAdapter';
import { ARCHETYPE_META, RELICS } from '../data/relics';
import { ENDINGS } from '../data/endings';
import { ALL_EVENTS, EVENT_MAP } from '../data/scenarios';
import { buildFinalKarmaBossEvents, buildMidBossEvents } from '../data/bossTrials';

export const SCENARIO_CONFIG: Record<ScenarioId, { name: string; startYear: number; currencyUnit: GameState['currencyUnit']; tagline: string }> = {
  'taipei-2027': { name: '台北 2027：科技圈生存實錄', startYear: 2027, currencyUnit: '萬', tagline: 'AI 浪潮、裁員潮與千萬年薪的十年賽局' },
  'ming-merchant': { name: '大明商海：江南第一掌櫃', startYear: 1637, currencyUnit: '兩銀', tagline: '鹽引、漕運與倭寇之間的權謀商戰' },
  'cyber-2099': { name: '霓虹九龍 2099：賽博命理師', startYear: 2099, currencyUnit: '信用點', tagline: '腦機介面、黑市義體與地下算命伺服器' }
};

export const EVENTS_PER_YEAR = 2;
export const TOTAL_YEARS = 10;
export const GAME_VERSION = '2.0.0';
export const DEFAULT_MAX_RELIC_SLOTS = 5;

export const ASCENSION_INFO: Array<{ level: number; name: string; desc: string }> = [
  { level: 0, name: '凡塵標準', desc: '預設規則，適合首次挑戰與探索流派。' },
  { level: 1, name: '世道維艱', desc: '每年年底強制扣除基礎生活費 15 單位資金。' },
  { level: 2, name: '煞星臨門', desc: '疊加前層；事件難度 +4，小限與終局大劫難度 +6。' },
  { level: 3, name: '化忌噬心', desc: '疊加前層；踏入化忌宮或檢定翻車時額外扣心智 -4。' },
  { level: 4, name: '銀根緊縮', desc: '疊加前層；星市售價 +20%，初始資金減少 25。' },
  { level: 5, name: '逆天絕境', desc: '疊加前層；健康與心智上限各減 10，資金低於 -60 連兩年即破產。' }
];

export const ALL_TWELVE_PALACES = [
  '命宮', '兄弟宮', '夫妻宮', '子女宮', '財帛宮', '疾厄宮',
  '遷移宮', '僕役宮', '官祿宮', '田宅宮', '福德宮', '父母宮'
];

export const STARTER_RELIC_BY_TRAIT: Record<NatalTrait['effectKey'], string> = {
  BREAKTHROUGH: 'starter-blood-seal',
  ORDER_DIVIDEND: 'starter-imperial-ledger',
  STAMINA_SAVER: 'starter-jade-abacus',
  STAGE_CHARISMA: 'starter-silver-dice',
  MIRROR_ADAPT: 'empty-mirror'
};

export const ACTIVE_SKILL_DEFS: Record<NatalTrait['effectKey'], { skillId: string; name: string; description: string }> = {
  BREAKTHROUGH: {
    skillId: 'skill-pojun-allin',
    name: '破軍斬局',
    description: '本事件進入全押狀態：成功與大成功正向收益 ×1.8，失敗懲罰 ×1.5。'
  },
  ORDER_DIVIDEND: {
    skillId: 'skill-ziwei-edict',
    name: '紫微勅令',
    description: '無視本事件所有資金與聲望門檻，且本次檢定勝率 +15%。'
  },
  STAMINA_SAVER: {
    skillId: 'skill-tianji-preview',
    name: '天機預演',
    description: '揭露本事件所有選項的預估資源變化、屬性成長與是否觸發延遲反噬。'
  },
  STAGE_CHARISMA: {
    skillId: 'skill-jumen-shift',
    name: '巨門化煞',
    description: '將任一檢定選項強制改為「社交」檢定，且本次絕不翻車（保底勉強達成）。'
  },
  MIRROR_ADAPT: {
    skillId: 'skill-mirror-sync',
    name: '借宮移星',
    description: '本事件期間將五維屬性暫時同步為目前全屬性最高值。'
  }
};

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
    abacusBoostActiveYearIndex: null,
    damagedThisYear: false,
    tanlangMaskEventId: null,
    restNextBoost: false,
    lastTrainedYearIndex: null,
    activeDelayedSource: null,
    imperialCashSpentCarry: 0
  };
}

export function createEmptyFateWager(): FateWagerState {
  return { activeWager: 'NONE', vitalityTarget: 'HP', usedThisEvent: false };
}

export function createEmptyRunMetrics(): RunMetrics {
  return {
    rerollsUsedThisYear: 0,
    totalRerollsUsed: 0,
    totalCashSpent: 0,
    deterministicChoicesTaken: 0,
    karmaNodesCleared: 0
  };
}

export function createActiveSkillState(effectKey: NatalTrait['effectKey']): ActiveSkillState {
  const def = ACTIVE_SKILL_DEFS[effectKey] ?? ACTIVE_SKILL_DEFS.BREAKTHROUGH;
  return {
    skillId: def.skillId,
    name: def.name,
    description: def.description,
    cooldownMax: 3,
    cooldownRemaining: 0,
    activeBuffThisEvent: false,
    chosenSocChoiceId: null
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

export function getMaxVitality(state: GameState): number {
  return (state.ascensionLevel ?? 0) >= 5 ? 90 : 100;
}

export function getBankruptThreshold(state: GameState): number {
  return (state.ascensionLevel ?? 0) >= 5 ? -60 : -100;
}

export function getRelicById(id: string): Relic | undefined {
  return RELICS.find(r => r.id === id);
}

function hasRelic(state: GameState, id: string): boolean {
  return state.relicIds.includes(id);
}

export function isAwakenedRelic(id: string): boolean {
  return getRelicById(id)?.rarity === 'AWAKENED';
}

export function standardRelicIds(state: GameState): string[] {
  return state.relicIds.filter(id => !isAwakenedRelic(id));
}

export function awakenedRelicIds(state: GameState): string[] {
  return state.relicIds.filter(id => isAwakenedRelic(id));
}

function relicsWithTag(state: GameState, tag: NonNullable<Relic['specialTag']>): Relic[] {
  return state.relicIds
    .map(getRelicById)
    .filter((r): r is Relic => !!r)
    .filter(r => r.specialTag === tag);
}

/* ───────── 流派羈絆引擎（Synergy Engine） ───────── */
export function getArchetypeCounts(state: GameState): Record<ArchetypeTag, number> {
  const counts: Record<ArchetypeTag, number> = {
    SHA_PO_LANG: 0,
    JI_YUE_TONG_LIANG: 0,
    ZI_FU_WU_XIANG: 0,
    JU_MEN_TAN_LANG: 0
  };
  for (const id of state.relicIds) {
    const relic = getRelicById(id);
    if (!relic?.archetypes) continue;
    for (const tag of relic.archetypes) {
      counts[tag] += 1;
    }
  }
  return counts;
}

export interface ActiveSynergy {
  tag: ArchetypeTag;
  name: string;
  shortName: string;
  count: number;
  tier: 0 | 2 | 3;
  activeText: string;
  nextText?: string;
}

export function getActiveSynergies(state: GameState): ActiveSynergy[] {
  const counts = getArchetypeCounts(state);
  const tags: ArchetypeTag[] = ['SHA_PO_LANG', 'JI_YUE_TONG_LIANG', 'ZI_FU_WU_XIANG', 'JU_MEN_TAN_LANG'];
  const out: ActiveSynergy[] = [];
  for (const tag of tags) {
    const count = counts[tag];
    if (count === 0) continue;
    const meta = ARCHETYPE_META[tag];
    const tier: 0 | 2 | 3 = count >= 3 ? 3 : count >= 2 ? 2 : 0;
    const activeText = tier === 3 ? `${meta.twoSetDesc} ${meta.threeSetDesc}` : tier === 2 ? meta.twoSetDesc : '';
    const nextText = tier === 0 ? `2件：${meta.twoSetDesc}` : tier === 2 ? `3件：${meta.threeSetDesc}` : undefined;
    out.push({ tag, name: meta.name, shortName: meta.shortName, count, tier, activeText, nextText });
  }
  return out.sort((a, b) => b.tier - a.tier || b.count - a.count);
}

export function hasSynergy(state: GameState, tag: ArchetypeTag, minCount: 2 | 3): boolean {
  return getArchetypeCounts(state)[tag] >= minCount;
}

/* ───────── 統一資金花費入口（紫府金冊聯動） ───────── */
export function spendCash(state: GameState, amount: number, notes?: string[]): void {
  const cost = Math.max(0, Math.round(amount));
  if (cost <= 0) return;
  state.resources.CASH -= cost;
  if (!state.runMetrics) state.runMetrics = createEmptyRunMetrics();
  state.runMetrics.totalCashSpent += cost;

  if (hasRelic(state, 'starter-imperial-ledger')) {
    const rs = ensureRelicState(state);
    rs.imperialCashSpentCarry += cost;
    const repGain = Math.floor(rs.imperialCashSpentCarry / 20);
    if (repGain > 0) {
      rs.imperialCashSpentCarry -= repGain * 20;
      state.resources.REP += repGain;
      notes?.push(`紫府金冊：消費累積換得聲望 +${repGain}`);
    }
  }
}

/* ───────── 舊存檔遷移（Migration v1.x -> v2.0.0） ───────── */
export function migrateGameState(raw: Partial<GameState>): GameState {
  const s = raw as GameState;
  s.version = GAME_VERSION;
  if (typeof s.ascensionLevel !== 'number' || !Number.isFinite(s.ascensionLevel)) s.ascensionLevel = 0;
  if (typeof s.maxRelicSlots !== 'number' || !Number.isFinite(s.maxRelicSlots)) s.maxRelicSlots = DEFAULT_MAX_RELIC_SLOTS;
  if (typeof s.karmaGauge !== 'number' || !Number.isFinite(s.karmaGauge)) s.karmaGauge = s.karmaAwakened ? 100 : 0;
  if (!Array.isArray(s.yearlyPalaceNodes)) s.yearlyPalaceNodes = [];
  if (s.selectedPalaceNodeId === undefined) s.selectedPalaceNodeId = null;
  if (!s.fateWager) s.fateWager = createEmptyFateWager();
  if (!s.activeSkill && s.profile?.natalTrait) s.activeSkill = createActiveSkillState(s.profile.natalTrait.effectKey);
  if (s.marketState === undefined) s.marketState = null;
  if (s.bossTrialState === undefined) s.bossTrialState = null;
  if (!Array.isArray(s.delayedEventsQueue)) s.delayedEventsQueue = [];
  if (!s.runMetrics) s.runMetrics = createEmptyRunMetrics();
  if (!Array.isArray(s.relicIds)) s.relicIds = [];
  if (!Array.isArray(s.flags)) s.flags = [];
  if (!Array.isArray(s.seenEventIds)) s.seenEventIds = [];
  ensureRelicState(s);
  return s;
}

/* ───────── 屬性計算 ───────── */
export function sumRelicStatBonus(state: GameState, key: StatKey): number {
  let sum = state.relicIds.reduce((acc, id) => acc + (getRelicById(id)?.statBonuses?.[key] ?? 0), 0);
  const rs = state.relicState;
  if (key === 'FIN' && rs?.abacusBoostActiveYearIndex === state.currentYearIndex) {
    sum += 8;
  }
  if (hasRelic(state, 'qisha-blade') && state.resources.HP < 80) {
    const steps = Math.floor((80 - state.resources.HP) / 10);
    sum += Math.min(14, steps * 2);
  }
  return sum;
}

function rawEffectiveStatValue(state: GameState, key: StatKey): number {
  return state.stats[key]
    + (state.currentHoroscope.statModifiers[key] ?? 0)
    + sumRelicStatBonus(state, key);
}

/** 有效屬性：面板 + 流年修正 + 遺物加成；支援借宮移星主動技與 MIRROR_ADAPT。 */
export function effectiveStat(state: GameState, key: StatKey): number {
  const mirrorSkillActive = state.activeSkill?.activeBuffThisEvent && state.activeSkill.skillId === 'skill-mirror-sync';
  if (mirrorSkillActive) {
    return Math.max(...STAT_KEYS.map(k => rawEffectiveStatValue(state, k)));
  }
  const raw = rawEffectiveStatValue(state, key);
  if (state.profile.natalTrait.effectKey === 'MIRROR_ADAPT' && raw < 65) {
    const maxEffective = Math.max(...STAT_KEYS.map(k => rawEffectiveStatValue(state, k)));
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

export function getSelectedPalaceNode(state: GameState): PalaceNode | null {
  if (!state.selectedPalaceNodeId || !Array.isArray(state.yearlyPalaceNodes)) return null;
  return state.yearlyPalaceNodes.find(n => n.id === state.selectedPalaceNodeId) ?? null;
}

/* ───────── 選項可見性與門檻檢查 ───────── */
export function isChoiceVisible(state: GameState, choice: EventChoice): boolean {
  if (choice.requiredRelicId && !state.relicIds.includes(choice.requiredRelicId)) return false;
  if (choice.requiredFlags && !choice.requiredFlags.every(f => state.flags.includes(f))) return false;
  if (choice.requireAnyFlags && choice.requireAnyFlags.length > 0 && !choice.requireAnyFlags.some(f => state.flags.includes(f))) return false;
  if (choice.excludeFlags && choice.excludeFlags.some(f => state.flags.includes(f))) return false;
  return true;
}

export interface ChoiceGateResult {
  ok: boolean;
  reasons: string[];
  effectiveMinCash?: number;
  effectiveMinRep?: number;
  ignoredByEdict: boolean;
}

export function checkChoiceGate(state: GameState, choice: EventChoice): ChoiceGateResult {
  const edictBypass = Boolean(state.activeSkill?.activeBuffThisEvent && state.activeSkill.skillId === 'skill-ziwei-edict');
  const reasons: string[] = [];
  let effectiveMinCash = choice.requiredMinCash;
  const effectiveMinRep = choice.requiredMinRep;

  if (effectiveMinCash !== undefined) {
    if (hasRelic(state, 'wuqu-vault')) effectiveMinCash = Math.floor(effectiveMinCash * 0.7);
    if (!edictBypass && state.resources.CASH < effectiveMinCash) {
      reasons.push(`需資金 ≥ ${effectiveMinCash}${state.currencyUnit}`);
    }
  }
  if (effectiveMinRep !== undefined && !edictBypass && state.resources.REP < effectiveMinRep) {
    reasons.push(`需聲望 ≥ ${effectiveMinRep}`);
  }
  if (choice.requiredMinStat) {
    for (const [k, minVal] of Object.entries(choice.requiredMinStat) as Array<[StatKey, number]>) {
      if (effectiveStat(state, k) < minVal) {
        reasons.push(`需${STAT_LABEL[k]} ≥ ${minVal}`);
      }
    }
  }
  // 確定性生命/心智成本保護：避免自殘至 <= 0
  if (choice.costDelta?.HP && choice.costDelta.HP < 0 && state.resources.HP + choice.costDelta.HP <= 0) {
    reasons.push(`健康不足（需 > ${Math.abs(choice.costDelta.HP)}）`);
  }
  if (choice.costDelta?.SAN && choice.costDelta.SAN < 0 && state.resources.SAN + choice.costDelta.SAN <= 0) {
    reasons.push(`心智不足（需 > ${Math.abs(choice.costDelta.SAN)}）`);
  }

  return {
    ok: reasons.length === 0,
    reasons,
    effectiveMinCash,
    effectiveMinRep,
    ignoredByEdict: edictBypass && (choice.requiredMinCash !== undefined || choice.requiredMinRep !== undefined)
  };
}

/* ───────── 天機介入（Fate Wager） ───────── */
export interface WagerAvailability {
  cashCost: number;
  repCost: number;
  vitalityCost: number;
  canBribeCash: boolean;
  canBurnHp: boolean;
  canBurnSan: boolean;
  canSpendRep: boolean;
  lockedByBond: boolean;
}

export function getWagerAvailability(state: GameState): WagerAvailability {
  const zfTwo = hasSynergy(state, 'ZI_FU_WU_XIANG', 2);
  const splTwo = hasSynergy(state, 'SHA_PO_LANG', 2);
  const cashCost = zfTwo ? 15 : 30;
  const repCost = zfTwo ? 4 : 8;
  const vitalityCost = splTwo ? 6 : 12;
  const lockedByBond = isKarmaBondReady(state);
  return {
    cashCost,
    repCost,
    vitalityCost,
    canBribeCash: !lockedByBond && state.resources.CASH >= cashCost,
    canBurnHp: !lockedByBond && state.resources.HP > 15,
    canBurnSan: !lockedByBond && state.resources.SAN > 15,
    canSpendRep: !lockedByBond && state.resources.REP >= repCost,
    lockedByBond
  };
}

export function setFateWager(
  state: GameState,
  wagerType: FateWagerType,
  vitalityTarget: 'HP' | 'SAN' = 'HP'
): { ok: boolean; message: string } {
  if (!state.fateWager) state.fateWager = createEmptyFateWager();
  if (wagerType === 'NONE') {
    state.fateWager.activeWager = 'NONE';
    return { ok: true, message: '已取消天機介入。' };
  }
  const av = getWagerAvailability(state);
  if (av.lockedByBond) {
    state.fateWager.activeWager = 'NONE';
    return { ok: false, message: '已啟動業力債券簿鎖定大成功，天機介入自動鎖定以免浪費。' };
  }
  if (wagerType === 'BRIBE_CASH' && !av.canBribeCash) {
    return { ok: false, message: `資金不足 ${av.cashCost}${state.currencyUnit}，無法破財消災。` };
  }
  if (wagerType === 'BURN_VITALITY') {
    if (vitalityTarget === 'HP' && !av.canBurnHp) return { ok: false, message: '健康需大於 15 方可燃命加注。' };
    if (vitalityTarget === 'SAN' && !av.canBurnSan) return { ok: false, message: '心智需大於 15 方可燃命加注。' };
    state.fateWager.vitalityTarget = vitalityTarget;
  }
  if (wagerType === 'SPEND_REP' && !av.canSpendRep) {
    return { ok: false, message: `聲望不足 ${av.repCost}，無法動用人脈。` };
  }
  state.fateWager.activeWager = wagerType;
  return {
    ok: true,
    message:
      wagerType === 'BRIBE_CASH'
        ? `已啟用破財消災（消耗資金 -${av.cashCost}，難度 -14、翻車身心減半）`
        : wagerType === 'BURN_VITALITY'
          ? `已啟用燃命博弈（消耗${vitalityTarget === 'HP' ? '健康' : '心智'} -${av.vitalityCost}，勝率 +18%、成功升格大成功）`
          : `已啟用動用人脈（消耗聲望 -${av.repCost}，翻車自動重骰取較高）`
  };
}

/* ───────── 本命星宿主動技 ───────── */
export function activateNatalSkill(state: GameState, targetChoiceId?: string | null): { ok: boolean; message: string } {
  if (!state.activeSkill) state.activeSkill = createActiveSkillState(state.profile.natalTrait.effectKey);
  const sk = state.activeSkill;
  if (sk.activeBuffThisEvent) {
    return { ok: false, message: `【${sk.name}】本事件已啟動。` };
  }
  if (sk.cooldownRemaining > 0) {
    return { ok: false, message: `【${sk.name}】冷卻中（尚餘 ${sk.cooldownRemaining} 年）。` };
  }
  sk.activeBuffThisEvent = true;
  sk.cooldownRemaining = sk.cooldownMax;
  sk.chosenSocChoiceId = targetChoiceId ?? null;
  return { ok: true, message: `已施放本命星術【${sk.name}】！${sk.description}` };
}

/* ───────── 檢定核心公式 ───────── */
export function getEffectiveCheckStat(
  state: GameState,
  choice: EventChoice,
  event?: EventCard | null
): { stat: StatKey | undefined; mirroredEmpty: boolean; forcedSoc: boolean } {
  if (!choice.checkStat) return { stat: undefined, mirroredEmpty: false, forcedSoc: false };
  const jumenActive = state.activeSkill?.activeBuffThisEvent
    && state.activeSkill.skillId === 'skill-jumen-shift'
    && (!state.activeSkill.chosenSocChoiceId || state.activeSkill.chosenSocChoiceId === choice.id);
  if (jumenActive) {
    return { stat: 'SOC', mirroredEmpty: false, forcedSoc: true };
  }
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
    return { stat: bestKey, mirroredEmpty: true, forcedSoc: false };
  }
  return { stat: choice.checkStat, mirroredEmpty: false, forcedSoc: false };
}

export function computeEffectiveDifficulty(
  state: GameState,
  choice: EventChoice,
  event?: EventCard | null,
  opts: { ignoreWager?: boolean } = {}
): number {
  let diff = choice.difficulty ?? 60;
  for (const rule of matchedDifficultyRules(state, event)) {
    diff += rule.delta;
  }
  if (hasRelic(state, 'tianliang-talisman') && state.relicState?.tianliangPenaltyYearIndex === state.currentYearIndex) {
    diff += 8;
  }
  // v2.0 宮位節點難度修正（Boss 戰期間不套用宮位節點）
  const node = state.phase === 'BOSS_TRIAL' || event?.isBossStage ? null : getSelectedPalaceNode(state);
  if (node && !event?.isDelayedOutcome) {
    diff += node.difficultyMod;
  }
  // 第二幕（第 5～8 年）與第三幕整體難度 +5（Boss 戰自有平衡）
  if (state.currentYearIndex >= 4 && !event?.isBossStage && !event?.isSanctuaryEvent) {
    diff += 5;
  }
  // 天劫 2：所有事件 +4、Boss 戰 +6
  if ((state.ascensionLevel ?? 0) >= 2 && !event?.isSanctuaryEvent) {
    diff += event?.isBossStage ? 6 : 4;
  }
  // 貪狼千面鏡：重抽後新事件難度 -8
  if (hasRelic(state, 'tanlang-mask') && event && state.relicState?.tanlangMaskEventId === event.id) {
    diff -= 8;
  }
  // 紫府武相 3 件套：每持有 50 資金難度 -2（最多 -12）
  if (hasSynergy(state, 'ZI_FU_WU_XIANG', 3) && state.resources.CASH >= 50) {
    diff -= Math.min(12, Math.floor(state.resources.CASH / 50) * 2);
  }
  // 天機介入：破財消災難度 -14
  if (!opts.ignoreWager && state.fateWager?.activeWager === 'BRIBE_CASH') {
    diff -= 14;
  }
  return Math.round(clampNum(20, 95, diff));
}

export function isBlindModeActive(state: GameState): boolean {
  return hasRelic(state, 'tianji-meter') && Boolean(state.relicState?.tianjiBlindMode);
}

export function isKarmaBondReady(state: GameState): boolean {
  return hasRelic(state, 'karma-bond') && Boolean(state.relicState?.karmaBondArmed) && state.resources.HP > 15;
}

export function computeSuccessRate(
  state: GameState,
  choice: EventChoice,
  event?: EventCard | null,
  opts: { ignoreWager?: boolean } = {}
): number {
  if (isKarmaBondReady(state) && choice.checkStat) return 100;
  if (!choice.checkStat) return 100;
  const rs = ensureRelicState(state);
  const { stat } = getEffectiveCheckStat(state, choice, event);
  const eff = effectiveStat(state, stat!);
  const difficulty = computeEffectiveDifficulty(state, choice, event, opts);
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
  // v2.0 巨門星骰：本年每重抽 1 次 +6%
  if (hasRelic(state, 'starter-silver-dice') && (state.runMetrics?.rerollsUsedThisYear ?? 0) > 0) {
    rate += state.runMetrics.rerollsUsedThisYear * 6;
  }
  // v2.0 休整宮「觀星蓄勢」下一節點 +10%
  if (rs.restNextBoost) {
    rate += 10;
  }
  // v2.0 紫微勅令主動技 +15%
  if (state.activeSkill?.activeBuffThisEvent && state.activeSkill.skillId === 'skill-ziwei-edict') {
    rate += 15;
  }
  // v2.0 天機介入加成
  if (!opts.ignoreWager) {
    if (state.fateWager?.activeWager === 'BURN_VITALITY') {
      rate += 18;
    } else if (state.fateWager?.activeWager === 'SPEND_REP') {
      const hasRepOrPeople = choice.requiredMinRep !== undefined || choice.styleTag === '人情'
        || Boolean(event?.choices.some(c => c.requiredMinRep !== undefined || c.styleTag === '人情'));
      if (hasRepOrPeople) rate += 10;
    }
  }

  return Math.round(clampNum(15, 95, rate));
}

export function critThreshold(state: GameState, successRate: number): number {
  if (successRate >= 100 && isKarmaBondReady(state)) return 100;
  const bloodSealBonus = hasRelic(state, 'starter-blood-seal') && state.resources.HP < 60 ? 0.15 : 0;
  const ratio = 0.22 + (effectiveLuk(state) - 50) * 0.002 + (hasCritBoost(state) ? 0.08 : 0) + bloodSealBonus;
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

/** 天梁護身符專用：將翻車改寫為「勉強達成」並保留 SUCCESS 半數正向收益。 */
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

/** 觸發化忌覺醒時贈與一件尚未持有的覺醒遺物。 */
export function grantAwakenedRelicIfPossible(state: GameState): Relic | null {
  const pool = RELICS.filter(r => r.rarity === 'AWAKENED' && !state.relicIds.includes(r.id));
  if (pool.length === 0) return null;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  addRelic(state, pick.id);
  return pick;
}

/** 套用 outcome 到 state（含天賦、所有規則遺物、流派羈絆與主動技修飾）。 */
export function applyOutcome(state: GameState, event: EventCard, choice: EventChoice, outcome: EventOutcome, tier?: OutcomeTier): AppliedOutcome {
  const rs = ensureRelicState(state);
  const notes: string[] = [];
  let delta: Partial<Record<ResourceKey, number>> = { ...outcome.resourceDelta };
  const trait = state.profile.natalTrait.effectKey;
  const isFail = tier === 'FAIL';
  const isCrit = tier === 'CRIT';
  const isSuccessOrCrit = tier === 'CRIT' || tier === 'SUCCESS';
  const isDeterministic = !choice.checkStat;

  // 貪狼博弈籌碼：重抽後難度更高的事件大成功獎勵變 2 倍
  if (isCrit && hasRelic(state, 'tanlang-chip') && rs.tanlangDoubleCritEventId === event.id) {
    delta = scalePositiveDeltas(delta, RESOURCE_KEYS, 2);
    rs.tanlangDoubleCritEventId = null;
    notes.push('貪狼博弈籌碼：高難重抽大成功獎勵 ×2');
  }

  // 巨門貪狼 3 件套：本年每重抽 1 次，CRIT 正向收益倍率額外 +0.25
  if (isCrit && hasSynergy(state, 'JU_MEN_TAN_LANG', 3) && (state.runMetrics?.rerollsUsedThisYear ?? 0) > 0) {
    const mult = 1 + state.runMetrics.rerollsUsedThisYear * 0.25;
    delta = scalePositiveDeltas(delta, RESOURCE_KEYS, mult);
    notes.push(`巨門貪狼(3/3)：重抽操盤大成功收益 ×${mult.toFixed(2)}`);
  }

  // 太陰玉籌 + 機月同梁 3 件套：確定性不擲骰選項強化
  if (isDeterministic && !event.isSanctuaryEvent) {
    if (hasRelic(state, 'starter-jade-abacus')) {
      delta = scalePositiveDeltas(delta, RESOURCE_KEYS, 1.25);
      notes.push('太陰玉籌：確定選項正向收益 ×1.25');
    }
    if (hasSynergy(state, 'JI_YUE_TONG_LIANG', 3)) {
      delta = scalePositiveDeltas(delta, RESOURCE_KEYS, 1.4);
      delta.SAN = (delta.SAN ?? 0) + 5;
      notes.push('機月同梁(3/3)：確定選項收益 ×1.4 並回復心智 +5');
    }
  }

  // 破軍斬局主動技：全押狀態
  if (state.activeSkill?.activeBuffThisEvent && state.activeSkill.skillId === 'skill-pojun-allin') {
    if (isSuccessOrCrit) {
      delta = scalePositiveDeltas(delta, RESOURCE_KEYS, 1.8);
      notes.push('破軍斬局：全押成功收益 ×1.8');
    } else if (isFail) {
      delta = scaleNegativeDeltas(delta, 1.5);
      notes.push('破軍斬局：全押失手懲罰 ×1.5');
    }
  }

  // 動態難度因果旗標（例：deep_debt 讓大成功獎勵翻倍）
  if (isCrit && matchedDifficultyRules(state, event).some(r => r.doubleCritReward)) {
    delta = scalePositiveDeltas(delta, RESOURCE_KEYS, 2);
    notes.push('深陷債局逆襲：大成功獎勵 ×2');
  }

  // BREAKTHROUGH：豪賭/硬剛 → 大成功/成功 資金 ×1.35、翻車資金 ×1.2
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

  // 廉貞烈火契約：連勝 2 次後進入連勝狀態（資金/聲望獲取 +40%），翻車負面懲罰加倍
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

  // 殺破狼 3 件套：每次 CRIT 回復 HP +8、CASH +25
  if (isCrit && hasSynergy(state, 'SHA_PO_LANG', 3)) {
    delta.HP = (delta.HP ?? 0) + 8;
    delta.CASH = (delta.CASH ?? 0) + 25;
    notes.push('殺破狼(3/3)：大成功逆轉，健康 +8、資金 +25');
  }

  // 巨門貪狼 3 件套：CRIT 60% 機率返還 1 次重抽
  if (isCrit && hasSynergy(state, 'JU_MEN_TAN_LANG', 3) && Math.random() < 0.6) {
    state.rerollsLeft = Math.min(8, state.rerollsLeft + 1);
    notes.push('巨門貪狼(3/3)：大成功返還 1 次重抽天機');
  }

  // 破財消災：翻車負向健康/心智減半
  if (isFail && state.fateWager?.activeWager === 'BRIBE_CASH') {
    for (const k of ['HP', 'SAN'] as ResourceKey[]) {
      const v = delta[k];
      if (v !== undefined && v < 0) delta[k] = -Math.floor(Math.abs(v) * 0.5);
    }
    notes.push('破財消災：翻車身心損失減半');
  }

  // STAMINA_SAVER：負向 健康/心智 減少 25%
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

  // iron-contract / karma-eye：免疫合夥與財務陷阱類翻車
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

  // 破軍孤星印：選「豪賭」翻車免扣心智改扣等量聲望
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

  // 斷弦金算盤（覺醒遺物）
  if (hasRelic(state, 'broken-abacus') && isDebtOrFavorEvent(event) && (delta.CASH ?? 0) < 0 && state.resources.REP >= 6) {
    delta.CASH = -Math.floor(Math.abs(delta.CASH!) * 0.5);
    delta.REP = (delta.REP ?? 0) - 6;
    rs.abacusFinBoostFromYearIndex = state.currentYearIndex;
    notes.push('斷弦金算盤：耗 6 聲望減半資金損失・下年財經 +8');
  }

  // 太陰暗帳冊
  if (hasRelic(state, 'taiyin-ledger')) {
    const sanLoss = (delta.SAN ?? 0) < 0 ? Math.abs(delta.SAN!) : 0;
    const repLoss = (delta.REP ?? 0) < 0 ? Math.abs(delta.REP!) : 0;
    const gain = Math.round((sanLoss + repLoss) * 0.5);
    if (gain > 0 && rs.taiyinShadow < 24) {
      rs.taiyinShadow = Math.min(24, rs.taiyinShadow + gain);
      notes.push(`太陰暗帳冊：陰影值累計至 +${rs.taiyinShadow}%`);
    }
  }

  // 巨門破局舌
  if (hasRelic(state, 'jumen-tongue') && (choice.styleTag === '人情' || choice.styleTag === '巧思') && (tier === 'CRIT' || tier === 'SUCCESS' || tier === 'PARTIAL')) {
    if (!state.flags.includes('jumen_insight')) {
      state.flags.push('jumen_insight');
      notes.push('巨門破局舌：寫入正面因果旗標「破局舌鋒」');
    }
  }

  // 追蹤是否負傷（供天同養生盞判定）
  if ((delta.HP ?? 0) < 0 || (delta.SAN ?? 0) < 0) {
    rs.damagedThisYear = true;
  }

  // 寫入資源（HP/SAN 上限控管，僅在回復時限制上限）
  const maxVit = getMaxVitality(state);
  for (const k of RESOURCE_KEYS) {
    const v = delta[k];
    if (v === undefined) continue;
    if (k === 'HP' || k === 'SAN') {
      const next = state.resources[k] + v;
      state.resources[k] = v > 0 ? Math.min(maxVit, next) : next;
    } else {
      state.resources[k] += v;
    }
  }
  // 屬性變化
  if (outcome.statDelta) {
    for (const [k, v] of Object.entries(outcome.statDelta)) {
      const key = k as StatKey;
      if (v !== undefined) state.stats[key] = clampNum(35, 95, state.stats[key] + v);
    }
  }
  // 遺物獲得 / 失去（非覺醒遺物嚴守 5 格上限，滿格折現金 +25）
  if (outcome.addRelicId) {
    const added = addRelic(state, outcome.addRelicId);
    if (!added && !state.relicIds.includes(outcome.addRelicId) && !isAwakenedRelic(outcome.addRelicId)) {
      state.resources.CASH += 25;
      delta.CASH = (delta.CASH ?? 0) + 25;
      notes.push('信物槽位已滿（5/5），自動折換資金 +25');
    }
  }
  if (outcome.removeRelicId) state.relicIds = state.relicIds.filter(id => id !== outcome.removeRelicId);
  // 旗標
  if (outcome.addFlags) {
    for (const f of outcome.addFlags) if (!state.flags.includes(f)) state.flags.push(f);
  }
  // 化忌覺醒
  if (outcome.awakenKarma) {
    state.karmaAwakened = true;
    state.karmaGauge = 100;
  }

  // 若為業力反噬卡，結算後清除待觸發標記
  if (event.isKarmaBacklash) {
    rs.karmaBacklashDueYearIndex = null;
  }

  return { outcome, resourceDelta: delta, notes };
}

/** 獲得遺物（含即時效果；標準槽位嚴格上限 maxRelicSlots，覺醒遺物獨立）。 */
export function addRelic(state: GameState, relicId: string, opts: { replaceRelicId?: string } = {}): boolean {
  const relic = getRelicById(relicId);
  if (!relic) return false;
  if (state.relicIds.includes(relicId)) return false;

  const isAwakened = relic.rarity === 'AWAKENED';
  const maxSlots = state.maxRelicSlots ?? DEFAULT_MAX_RELIC_SLOTS;
  if (!isAwakened && standardRelicIds(state).length >= maxSlots) {
    if (opts.replaceRelicId && state.relicIds.includes(opts.replaceRelicId) && !isAwakenedRelic(opts.replaceRelicId)) {
      state.relicIds = state.relicIds.filter(id => id !== opts.replaceRelicId);
    } else {
      return false;
    }
  }

  state.relicIds.push(relicId);
  const rs = ensureRelicState(state);
  if (relicId === 'viral-post') state.resources.REP += 12;
  if (relicId === 'fortune-compass') state.rerollsLeft += 2;
  if (relicId === 'tanlang-chip') state.rerollsLeft += 1;
  if (relicId === 'tianliang-talisman') rs.tianliangCharges = 2;
  return true;
}

/** 紫微敕令璽：轉移流年化忌至最高屬性對應宮位，並同步重整本年星盤節點。 */
export function activateZiweiEdict(state: GameState): { ok: boolean; palace?: string; message: string } {
  const rs = ensureRelicState(state);
  if (!hasRelic(state, 'ziwei-edict')) return { ok: false, message: '尚未持有紫微敕令璽。' };
  if (rs.ziweiShiftedYearIndex === state.currentYearIndex) return { ok: false, message: '本年已啟動紫微敕令。' };

  let bestKey: StatKey = 'DEC';
  let bestVal = effectiveStat(state, bestKey);
  for (const k of STAT_KEYS) {
    const v = effectiveStat(state, k);
    if (v > bestVal) { bestVal = v; bestKey = k; }
  }
  const targetPalace = STAT_TO_PALACE[bestKey];
  const jiPalace = state.currentHoroscope.jiPalace;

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
  if (state.phase === 'YEAR_INTRO' || state.phase === 'PALACE_SELECT') {
    state.yearlyPalaceNodes = generateYearlyPalaceNodes(state);
  }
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
  if (rs.karmaBondArmed && state.fateWager) {
    state.fateWager.activeWager = 'NONE';
  }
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

export let lastAnnualNotes: string[] = [];

export interface EffectiveStatBreakdown {
  base: number;
  relicBonus: number;
  yearBonus: number;
  total: number;
  mirrored: boolean;
}

export function getEffectiveStats(state: GameState): Record<StatKey, EffectiveStatBreakdown> {
  const mirrorSkillActive = state.activeSkill?.activeBuffThisEvent && state.activeSkill.skillId === 'skill-mirror-sync';
  const maxRaw = Math.max(...STAT_KEYS.map(k => rawEffectiveStatValue(state, k)));
  const out = {} as Record<StatKey, EffectiveStatBreakdown>;
  for (const k of STAT_KEYS) {
    const base = state.stats[k];
    const yearBonus = state.currentHoroscope.statModifiers[k] ?? 0;
    const relicBonus = sumRelicStatBonus(state, k);
    const raw = base + yearBonus + relicBonus;
    if (mirrorSkillActive) {
      out[k] = { base, relicBonus, yearBonus, total: maxRaw, mirrored: raw < maxRaw };
    } else {
      const mirrored = state.profile.natalTrait.effectKey === 'MIRROR_ADAPT' && raw < 65;
      out[k] = { base, relicBonus, yearBonus, total: mirrored ? Math.round(maxRaw * 0.8) : raw, mirrored };
    }
  }
  return out;
}

export interface RateBreakdown {
  checkStat: StatKey;
  mirroredEmpty: boolean;
  forcedSoc: boolean;
  difficulty: number;
  effStat: number;
  baseRate: number;
  statPart: number;
  traitPart: number;
  bonusPart: number;
  successRate: number;
  baseSuccessRateWithoutWager: number;
  critThreshold: number;
  noPartial: boolean;
  notes: string[];
}

export function explainRate(state: GameState, choice: EventChoice, event?: EventCard | null): RateBreakdown | null {
  if (!choice.checkStat) return null;
  const rs = ensureRelicState(state);
  const { stat, mirroredEmpty, forcedSoc } = getEffectiveCheckStat(state, choice, event);
  const difficulty = computeEffectiveDifficulty(state, choice, event);
  const effStat = effectiveStat(state, stat!);
  const statPart = Math.round((effStat - difficulty) * 0.8 * 10) / 10;
  const traitPart = state.profile.natalTrait.effectKey === 'STAGE_CHARISMA' && (choice.styleTag === '人情' || choice.styleTag === '巧思') ? 12 : 0;

  let bonusPart = 0;
  const notes: string[] = [];
  if (forcedSoc) notes.push('巨門化煞：改用社交檢定，保底勉強達成');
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
  if (hasRelic(state, 'starter-silver-dice') && (state.runMetrics?.rerollsUsedThisYear ?? 0) > 0) {
    const b = state.runMetrics.rerollsUsedThisYear * 6;
    bonusPart += b;
    notes.push(`巨門星骰 +${b}%`);
  }
  if (rs.restNextBoost) {
    bonusPart += 10;
    notes.push('觀星蓄勢 +10%');
  }
  if (state.activeSkill?.activeBuffThisEvent && state.activeSkill.skillId === 'skill-ziwei-edict') {
    bonusPart += 15;
    notes.push('紫微勅令 +15%');
  }
  if (state.fateWager?.activeWager === 'BRIBE_CASH') {
    notes.push('破財消災：難度 -14');
  } else if (state.fateWager?.activeWager === 'BURN_VITALITY') {
    bonusPart += 18;
    notes.push('燃命博弈 +18%（成功升格大成功）');
  } else if (state.fateWager?.activeWager === 'SPEND_REP') {
    const hasRepOrPeople = choice.requiredMinRep !== undefined || choice.styleTag === '人情'
      || Boolean(event?.choices.some(c => c.requiredMinRep !== undefined || c.styleTag === '人情'));
    if (hasRepOrPeople) {
      bonusPart += 10;
      notes.push('動用人脈 +10%（翻車重骰一次）');
    } else {
      notes.push('動用人脈：翻車重骰一次');
    }
  }
  if (hasRelic(state, 'tianliang-talisman') && rs.tianliangPenaltyYearIndex === state.currentYearIndex) {
    notes.push('天梁護身代價：難度 +8');
  }
  const node = state.phase === 'BOSS_TRIAL' || event?.isBossStage ? null : getSelectedPalaceNode(state);
  if (node && node.difficultyMod !== 0 && !event?.isDelayedOutcome) {
    notes.push(`${node.title}：難度 ${node.difficultyMod >= 0 ? '+' : ''}${node.difficultyMod}`);
  }
  if (state.currentYearIndex >= 4 && !event?.isBossStage && !event?.isSanctuaryEvent) {
    notes.push('大限變局：難度 +5');
  }
  if ((state.ascensionLevel ?? 0) >= 2 && !event?.isSanctuaryEvent) {
    notes.push(`天劫難度：+${event?.isBossStage ? 6 : 4}`);
  }
  if (hasRelic(state, 'tanlang-mask') && event && rs.tanlangMaskEventId === event.id) {
    notes.push('貪狼千面鏡：難度 -8');
  }
  if (hasSynergy(state, 'ZI_FU_WU_XIANG', 3) && state.resources.CASH >= 50) {
    const red = Math.min(12, Math.floor(state.resources.CASH / 50) * 2);
    notes.push(`紫府武相(3/3)：難度 -${red}`);
  }
  for (const rule of matchedDifficultyRules(state, event)) {
    notes.push(rule.note);
  }

  const successRate = computeSuccessRate(state, choice, event);
  const baseSuccessRateWithoutWager = computeSuccessRate(state, choice, event, { ignoreWager: true });
  const noPartial = !!(event && hasRelic(state, 'empty-mirror') && isEmptyPalaceEvent(state, event));
  return {
    checkStat: stat!,
    mirroredEmpty,
    forcedSoc,
    difficulty,
    effStat,
    baseRate: 60,
    statPart,
    traitPart,
    bonusPart,
    successRate,
    baseSuccessRateWithoutWager,
    critThreshold: Math.round(critThreshold(state, successRate) * 10) / 10,
    noPartial,
    notes
  };
}

/* ───────── 年度星盤行動盤（PALACE_SELECT） ───────── */
export function generateYearlyPalaceNodes(state: GameState): PalaceNode[] {
  const hs = state.currentHoroscope;
  const countMap = new Map<string, number>();
  const mutagenPalaces = [hs.luPalace, hs.quanPalace, hs.kePalace, hs.jiPalace];
  for (const p of mutagenPalaces) {
    countMap.set(p, (countMap.get(p) ?? 0) + 1);
  }
  const isDual = (p: string) => (countMap.get(p) ?? 0) >= 2;
  const dualMod = (p: string) => (isDual(p) ? 4 : 0);
  const dualMult = (p: string) => (isDual(p) ? 0.25 : 0);
  const dualSuffix = (p: string) => (isDual(p) ? '・雙星會照' : '');

  const isLuMarket = Math.random() < 0.5;
  const y = state.currentYearIndex + 1;

  const unusedPalaces = ALL_TWELVE_PALACES.filter(p => !mutagenPalaces.includes(p));
  const restPalace = unusedPalaces[Math.floor(Math.random() * unusedPalaces.length)] ?? '福德宮';

  return [
    {
      id: `y${y}-lu`,
      palaceName: hs.luPalace,
      mutagenType: 'LU',
      mutagenStar: hs.luStar,
      nodeActionType: isLuMarket ? 'MARKET' : 'EVENT',
      title: isLuMarket ? `化祿・星市商機${dualSuffix(hs.luPalace)}` : `化祿・生財機緣${dualSuffix(hs.luPalace)}`,
      previewHint: isLuMarket
        ? `開啟流年星市，可購置流派信物與修煉屬性${isDual(hs.luPalace) ? '（雙星同宮：進場額外 +25 資金）' : ''}`
        : `正向資金收益 ×${(1.35 + dualMult(hs.luPalace)).toFixed(2)}${isDual(hs.luPalace) ? '・難度 +4' : ''}`,
      difficultyMod: dualMod(hs.luPalace),
      rewardMultiplier: 1.35 + dualMult(hs.luPalace),
      visited: false,
      isDualStar: isDual(hs.luPalace)
    },
    {
      id: `y${y}-quan`,
      palaceName: hs.quanPalace,
      mutagenType: 'QUAN',
      mutagenStar: hs.quanStar,
      nodeActionType: 'TRAINING',
      title: `化權・磨礪突破${dualSuffix(hs.quanPalace)}`,
      previewHint: `難度 +${6 + dualMod(hs.quanPalace)}；成功或大成功永久提升對應檢定屬性 +3`,
      difficultyMod: 6 + dualMod(hs.quanPalace),
      rewardMultiplier: 1 + dualMult(hs.quanPalace),
      visited: false,
      isDualStar: isDual(hs.quanPalace)
    },
    {
      id: `y${y}-ke`,
      palaceName: hs.kePalace,
      mutagenType: 'KE',
      mutagenStar: hs.keStar,
      nodeActionType: 'EVENT',
      title: `化科・貴人因果${dualSuffix(hs.kePalace)}`,
      previewHint: `優先觸發因果與貴人事件；未翻車額外回復心智 +8、聲望 +4${isDual(hs.kePalace) ? '（雙星同宮：難度 +4）' : ''}`,
      difficultyMod: dualMod(hs.kePalace),
      rewardMultiplier: 1 + dualMult(hs.kePalace),
      visited: false,
      isDualStar: isDual(hs.kePalace)
    },
    {
      id: `y${y}-ji`,
      palaceName: hs.jiPalace,
      mutagenType: 'JI',
      mutagenStar: hs.jiStar,
      nodeActionType: 'KARMA_GAUNTLET',
      title: `化忌・險中求道${dualSuffix(hs.jiPalace)}`,
      previewHint: `難度 +${12 + dualMod(hs.jiPalace)}、翻車 ×1.25；不失敗獲業力 +35 與收益 ×${(1.5 + dualMult(hs.jiPalace)).toFixed(2)}`,
      difficultyMod: 12 + dualMod(hs.jiPalace),
      rewardMultiplier: 1.5 + dualMult(hs.jiPalace),
      visited: false,
      isDualStar: isDual(hs.jiPalace)
    },
    {
      id: `y${y}-rest`,
      palaceName: restPalace,
      mutagenType: 'REST',
      nodeActionType: 'SANCTUARY',
      title: '休整・行腳觀星',
      previewHint: '不擲骰三選一：調養身心 +18／籌措盤纏 +35／觀星蓄勢（重抽 +1、下節點勝率 +10%）',
      difficultyMod: 0,
      rewardMultiplier: 1,
      visited: false,
      isDualStar: false
    }
  ];
}

export function buildSanctuaryEvent(state: GameState, palaceName: string): EventCard {
  const unit = state.currencyUnit;
  return {
    id: `sanctuary-y${state.currentYearIndex + 1}`,
    scenarioId: state.scenarioId,
    title: `行腳休整・${palaceName}`,
    category: 'HEALTH',
    palaceAffinity: [palaceName],
    isSanctuaryEvent: true,
    once: true,
    body: `你在紛擾的流年中暫時停下腳步，走進${palaceName}的一隅靜思。這裡沒有是非與考驗，只有一段由你自己支配的留白——要修復耗損的身心、籌措盤纏，或是蓄勢待發？`,
    choices: [
      {
        id: 'sanctuary-heal',
        label: '閉關調養身心',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '你好好睡了幾場飽覺、把雜訊全數關掉，氣血與心神明顯回升。', resourceDelta: { HP: 18, SAN: 18 } },
          FAIL: { text: '調養略受干擾，仍小有恢復。', resourceDelta: { HP: 8, SAN: 8 } }
        }
      },
      {
        id: 'sanctuary-cash',
        label: '接案籌措盤纏',
        styleTag: '豪賭',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -3 },
        outcomes: {
          SUCCESS: { text: `你接了幾筆急單換得 ${35}${unit}，雖略耗招牌，但現金流寬裕不少。`, resourceDelta: { CASH: 35 } },
          FAIL: { text: '勉強湊得些許銀兩。', resourceDelta: { CASH: 15 } }
        }
      },
      {
        id: 'sanctuary-stargaze',
        label: '觀星蓄勢待發',
        styleTag: '巧思',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '你靜觀星軌推演來勢，獲得 1 次重抽天機，且下一場檢定勝率 +10%。', resourceDelta: {} },
          FAIL: { text: '星象晦暗，仍有所悟。', resourceDelta: {} }
        }
      }
    ]
  };
}

export function beginYear(state: GameState): void {
  if (!Array.isArray(state.yearlyPalaceNodes) || state.yearlyPalaceNodes.length === 0) {
    state.yearlyPalaceNodes = generateYearlyPalaceNodes(state);
  }
  state.selectedPalaceNodeId = null;
  state.fateWager = createEmptyFateWager();
  if (state.activeSkill) {
    state.activeSkill.activeBuffThisEvent = false;
    state.activeSkill.chosenSocChoiceId = null;
  }
  state.phase = 'PALACE_SELECT';
}

export function selectPalaceNode(state: GameState, nodeId: string): 'EVENT' | 'MARKET' | 'BOSS' | 'INVALID' {
  const node = state.yearlyPalaceNodes.find(n => n.id === nodeId);
  if (!node || node.visited) return 'INVALID';

  // 若為第 10 年第 2 個行動，強制觸發終局化忌三連劫 Boss
  if (state.currentYearIndex === TOTAL_YEARS - 1 && state.eventsCompletedThisYear >= 1 && !state.flags.includes('final-karma-boss-done')) {
    node.visited = true;
    state.selectedPalaceNodeId = node.id;
    startBossTrial(state, 'final-karma-boss');
    return 'BOSS';
  }

  node.visited = true;
  state.selectedPalaceNodeId = node.id;
  state.fateWager = createEmptyFateWager();
  if (state.activeSkill) {
    state.activeSkill.activeBuffThisEvent = false;
    state.activeSkill.chosenSocChoiceId = null;
  }

  const rs = ensureRelicState(state);
  rs.activeDelayedSource = null;

  // 若該年第一次選宮位且有到期延遲事件，強制插入為宿命迴響
  if (state.eventsCompletedThisYear === 0 && Array.isArray(state.delayedEventsQueue) && state.delayedEventsQueue.length > 0) {
    const dueIdx = state.delayedEventsQueue.findIndex(d => d.dueYearIndex <= state.currentYearIndex);
    if (dueIdx >= 0) {
      const due = state.delayedEventsQueue.splice(dueIdx, 1)[0];
      const delayedCard = EVENT_MAP.get(due.eventId);
      if (delayedCard && !state.seenEventIds.includes(delayedCard.id)) {
        rs.activeDelayedSource = due.sourceTitle;
        state.currentEvent = delayedCard;
        state.phase = 'EVENT_SELECT';
        return 'EVENT';
      }
    }
  }

  if (node.nodeActionType === 'MARKET') {
    if (node.isDualStar) {
      state.resources.CASH += 25;
    }
    openStarMarket(state, 'NODE');
    return 'MARKET';
  }

  if (node.nodeActionType === 'SANCTUARY') {
    state.currentEvent = buildSanctuaryEvent(state, node.palaceName);
    state.phase = 'EVENT_SELECT';
    return 'EVENT';
  }

  state.currentEvent = drawNextEvent(state, [], {
    preferPalace: node.palaceName,
    preferArcOrRep: node.mutagenType === 'KE'
  });
  if (!state.currentEvent) {
    state.currentEvent = buildSanctuaryEvent(state, node.palaceName);
  }
  state.phase = 'EVENT_SELECT';
  return 'EVENT';
}

/* ───────── 遺物草案與星市系統（STAR_MARKET） ───────── */
export function rollRelicDraft(state: GameState, count = 3, opts: { minRarity?: 'RARE' | 'EPIC' } = {}): Relic[] {
  const pool = RELICS.filter(r => {
    if (r.rarity === 'AWAKENED' || state.relicIds.includes(r.id)) return false;
    if (opts.minRarity === 'RARE' && r.rarity === 'COMMON') return false;
    if (opts.minRarity === 'EPIC' && r.rarity !== 'EPIC') return false;
    return true;
  });
  const archCounts = getArchetypeCounts(state);
  const weightOf = (r: Relic) => {
    const base = r.rarity === 'COMMON' ? 35 : r.rarity === 'RARE' ? 40 : 22;
    const ruleMult = r.isRuleRelic ? 1.8 : 1;
    const archMatch = (r.archetypes ?? []).some(a => archCounts[a] > 0) ? 2.1 : 1;
    return base * ruleMult * archMatch;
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
  while (picked.length < Math.min(2, count) && remaining.some(r => r.isRuleRelic)) {
    const chosen = pickFrom(remaining.filter(r => r.isRuleRelic));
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

export function getMarketPriceMultiplier(state: GameState): number {
  let mult = 1;
  if ((state.ascensionLevel ?? 0) >= 4) mult *= 1.2;
  if (hasSynergy(state, 'ZI_FU_WU_XIANG', 3)) mult *= 0.8;
  return mult;
}

export function getRelicShopPrice(relic: Relic): number {
  if (relic.shopPrice) return relic.shopPrice;
  if (relic.rarity === 'EPIC') return 115;
  if (relic.rarity === 'RARE') return 75;
  return 45;
}

export function getRelicSellValue(relic: Relic): number {
  if (relic.sellValue) return relic.sellValue;
  return Math.floor(getRelicShopPrice(relic) * 0.5);
}

function buildMarketOffers(state: GameState): MarketOffer[] {
  const mult = getMarketPriceMultiplier(state);
  const price = (base: number) => Math.max(10, Math.round(base * mult));
  const relics = rollRelicDraft(state, 3);
  const offers: MarketOffer[] = relics.map((r, i) => ({
    id: `m-relic-${i}-${r.id}`,
    kind: 'RELIC',
    relicId: r.id,
    label: r.name,
    description: r.description,
    priceCash: price(getRelicShopPrice(r)),
    sold: false
  }));

  offers.push({
    id: `m-train-y${state.currentYearIndex}`,
    kind: 'STAT_TRAIN',
    label: '星盤修煉（自選屬性 +4）',
    description: '擇一項五維屬性永久 +4（每年限修煉 1 次）。',
    priceCash: price(50),
    sold: ensureRelicState(state).lastTrainedYearIndex === state.currentYearIndex
  });

  const supplyPick = Math.floor(Math.random() * 3);
  if (supplyPick === 0) {
    offers.push({
      id: 'm-heal-hp',
      kind: 'HEAL_HP',
      label: '養生調理',
      description: '立即回復健康 +22。',
      priceCash: price(35),
      sold: false
    });
  } else if (supplyPick === 1) {
    offers.push({
      id: 'm-heal-san',
      kind: 'HEAL_SAN',
      label: '靜心問道',
      description: '立即回復心智 +22。',
      priceCash: price(35),
      sold: false
    });
  } else {
    offers.push({
      id: 'm-buy-reroll',
      kind: 'BUY_REROLL',
      label: '購買天機重抽',
      description: '立即獲得重抽天機 +2。',
      priceCash: price(40),
      sold: false
    });
  }

  return offers;
}

export function openStarMarket(state: GameState, source: 'NODE' | 'MANDATORY'): MarketState {
  const mult = getMarketPriceMultiplier(state);
  const market: MarketState = {
    source,
    offers: buildMarketOffers(state),
    refreshCount: 0,
    refreshCostCash: Math.round(20 * mult),
    trainedThisYear: ensureRelicState(state).lastTrainedYearIndex === state.currentYearIndex
  };
  state.marketState = market;
  state.phase = 'STAR_MARKET';
  return market;
}

export function refreshStarMarket(state: GameState): { ok: boolean; message: string } {
  const market = state.marketState;
  if (!market) return { ok: false, message: '目前不在星市。' };
  const cost = market.refreshCostCash;
  if (state.resources.CASH < cost) {
    return { ok: false, message: `資金不足 ${cost}${state.currencyUnit}，無法刷新貨架。` };
  }
  const notes: string[] = [];
  spendCash(state, cost, notes);
  market.refreshCount += 1;
  const mult = getMarketPriceMultiplier(state);
  market.refreshCostCash = Math.round((20 + market.refreshCount * 15) * mult);
  market.offers = buildMarketOffers(state);
  return { ok: true, message: `已刷新星市貨架（花費 ${cost}${state.currencyUnit}${notes.length ? `，${notes.join('；')}` : ''}）。` };
}

export function buyMarketOffer(
  state: GameState,
  offerId: string,
  opts: { statKey?: StatKey; replaceRelicId?: string } = {}
): { ok: boolean; needsSwap?: boolean; message: string } {
  const market = state.marketState;
  if (!market) return { ok: false, message: '目前不在星市。' };
  const offer = market.offers.find(o => o.id === offerId);
  if (!offer || offer.sold) return { ok: false, message: '此商品已售出。' };
  if (state.resources.CASH < offer.priceCash) {
    return { ok: false, message: `資金不足 ${offer.priceCash}${state.currencyUnit}。` };
  }

  const rs = ensureRelicState(state);
  const maxSlots = state.maxRelicSlots ?? DEFAULT_MAX_RELIC_SLOTS;

  if (offer.kind === 'RELIC' && offer.relicId) {
    if (standardRelicIds(state).length >= maxSlots && !opts.replaceRelicId) {
      return { ok: false, needsSwap: true, message: '信物槽位已滿（5/5），請先選擇要替換的舊信物。' };
    }
    const notes: string[] = [];
    spendCash(state, offer.priceCash, notes);
    const added = addRelic(state, offer.relicId, { replaceRelicId: opts.replaceRelicId });
    if (!added) {
      // 理論上不發生，退回資金保護
      state.resources.CASH += offer.priceCash;
      return { ok: false, message: '無法收納此信物。' };
    }
    offer.sold = true;
    return { ok: true, message: `已購得「${offer.label}」${notes.length ? `（${notes.join('；')}）` : ''}。` };
  }

  if (offer.kind === 'STAT_TRAIN') {
    if (market.trainedThisYear || rs.lastTrainedYearIndex === state.currentYearIndex) {
      return { ok: false, message: '今年已修煉過屬性，每年限 1 次。' };
    }
    const key = opts.statKey ?? 'DEC';
    const notes: string[] = [];
    spendCash(state, offer.priceCash, notes);
    state.stats[key] = clampNum(35, 95, state.stats[key] + 4);
    rs.lastTrainedYearIndex = state.currentYearIndex;
    market.trainedThisYear = true;
    offer.sold = true;
    return { ok: true, message: `修煉完成！${STAT_LABEL[key]}永久 +4${notes.length ? `（${notes.join('；')}）` : ''}。` };
  }

  const notes: string[] = [];
  spendCash(state, offer.priceCash, notes);
  const maxVit = getMaxVitality(state);
  if (offer.kind === 'HEAL_HP') state.resources.HP = Math.min(maxVit, state.resources.HP + 22);
  if (offer.kind === 'HEAL_SAN') state.resources.SAN = Math.min(maxVit, state.resources.SAN + 22);
  if (offer.kind === 'BUY_REROLL') state.rerollsLeft += 2;
  offer.sold = true;
  return { ok: true, message: `已購買「${offer.label}」${notes.length ? `（${notes.join('；')}）` : ''}。` };
}

export function sellRelic(state: GameState, relicId: string): { ok: boolean; message: string; value?: number } {
  const relic = getRelicById(relicId);
  if (!relic || !state.relicIds.includes(relicId)) return { ok: false, message: '未持有此遺物。' };
  if (relic.rarity === 'AWAKENED') return { ok: false, message: '覺醒遺物不可出售。' };
  const val = getRelicSellValue(relic);
  state.relicIds = state.relicIds.filter(id => id !== relicId);
  state.resources.CASH += val;
  return { ok: true, value: val, message: `已出售「${relic.name}」，獲得資金 +${val}${state.currencyUnit}。` };
}

export function closeStarMarket(state: GameState): 'PALACE_SELECT' | 'ADVANCE_YEAR' {
  const market = state.marketState;
  state.marketState = null;
  if (market?.source === 'NODE') {
    state.eventsCompletedThisYear += 1;
    if (state.eventsCompletedThisYear >= EVENTS_PER_YEAR) {
      return 'ADVANCE_YEAR';
    }
    state.selectedPalaceNodeId = null;
    state.phase = 'PALACE_SELECT';
    return 'PALACE_SELECT';
  }
  return 'ADVANCE_YEAR';
}

/* ───────── 雙 Boss 戰流程（BOSS_TRIAL） ───────── */
export function startBossTrial(state: GameState, trialId: 'mid-boss-y4' | 'final-karma-boss'): BossTrialState {
  const events = trialId === 'mid-boss-y4'
    ? buildMidBossEvents(state.scenarioId)
    : buildFinalKarmaBossEvents(state.scenarioId, state.profile.karmaPalace, state.profile.karmaStar);

  const boss: BossTrialState = {
    trialId,
    title: trialId === 'mid-boss-y4' ? '小限試煉' : '終極化忌三連劫',
    totalStages: events.length,
    currentStageIndex: 0,
    stagesPassed: 0,
    karmaPalace: state.profile.karmaPalace,
    stageEventIds: events.map(e => e.id)
  };
  state.bossTrialState = boss;
  state.fateWager = createEmptyFateWager();
  if (state.activeSkill) {
    state.activeSkill.activeBuffThisEvent = false;
    state.activeSkill.chosenSocChoiceId = null;
  }
  state.currentEvent = events[0];
  state.phase = 'BOSS_TRIAL';
  return boss;
}

export function getCurrentBossStageEvent(state: GameState): EventCard | null {
  const boss = state.bossTrialState;
  if (!boss) return null;
  const events = boss.trialId === 'mid-boss-y4'
    ? buildMidBossEvents(state.scenarioId)
    : buildFinalKarmaBossEvents(state.scenarioId, state.profile.karmaPalace, state.profile.karmaStar);
  return events[boss.currentStageIndex] ?? null;
}

/* ───────── 年度收益與年末結算 ───────── */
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

  // 巨門貪狼 2 件套：每年年初補充 +1 重抽天機（上限 5）
  if (state.currentYearIndex > 0 && hasSynergy(state, 'JU_MEN_TAN_LANG', 2) && state.rerollsLeft < 5) {
    state.rerollsLeft = Math.min(5, state.rerollsLeft + 1);
    notes.push('巨門貪狼(2/3)：年初補充 +1 次重抽天機');
  }

  const maxVit = getMaxVitality(state);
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
        if (v === undefined) continue;
        if (k === 'HP' || k === 'SAN') state.resources[k] = v > 0 ? Math.min(maxVit, state.resources[k] + v) : state.resources[k] + v;
        else state.resources[k as ResourceKey] += v;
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

export function applyYearEndEffects(state: GameState): string[] {
  const rs = ensureRelicState(state);
  const notes: string[] = [];
  const maxVit = getMaxVitality(state);

  // 機月同梁 2 件套：年末 10% 複利利息（上限 +60）
  if (hasSynergy(state, 'JI_YUE_TONG_LIANG', 2) && state.resources.CASH > 0) {
    const interest = Math.min(60, Math.floor(state.resources.CASH * 0.1));
    if (interest > 0) {
      state.resources.CASH += interest;
      notes.push(`機月同梁(2/3)：年末複利利息 +${interest}`);
    }
  }

  // 天同養生盞：未受負傷年末 HP+6, SAN+6
  if (hasRelic(state, 'tiantong-tea') && !rs.damagedThisYear) {
    state.resources.HP = Math.min(maxVit, state.resources.HP + 6);
    state.resources.SAN = Math.min(maxVit, state.resources.SAN + 6);
    notes.push('天同養生盞：本年未負傷，健康 +6、心智 +6');
  }

  // 天劫 1：基礎生活費 -15 資金
  if ((state.ascensionLevel ?? 0) >= 1) {
    spendCash(state, 15, notes);
    notes.push('天劫【世道維艱】：年度生活費 -15');
  }

  return notes;
}

/* ───────── 事件抽取 ───────── */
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

export function drawNextEvent(
  state: GameState,
  excludeIds: string[] = [],
  opts: { preferPalace?: string; preferArcOrRep?: boolean } = {}
): EventCard | null {
  const rs = ensureRelicState(state);
  const yIdx = state.currentYearIndex;
  const currentYear = yIdx + 1;
  const allScenarioCards = scenarioEvents(state);

  // 業力債券簿反噬保底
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
    if (e.isDelayedOutcome) return false; // 延遲事件不進入隨機池
    if (e.isBossStage || e.isSanctuaryEvent) return false;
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

  // 單局不重複：優先從未見過的牌抽
  const unseen = candidates.filter(e => !state.seenEventIds.includes(e.id));
  if (unseen.length > 0) candidates = unseen;

  // 化忌試煉保底（第 5–8 年）：因果鏈第 3 幕優先；一般化忌試煉僅在化忌宮或未指定宮位時觸發
  const trialSeen = state.seenEventIds.some(id => allScenarioCards.find(e => e.id === id)?.category === 'KARMA_TRIAL');
  if (yIdx >= 4 && yIdx <= 7 && !state.karmaAwakened && !trialSeen && state.eventsCompletedThisYear === 0) {
    const trials = candidates.filter(e => e.category === 'KARMA_TRIAL');
    const arcTrials = trials.filter(e => e.stage === 3 && e.arcId);
    if (arcTrials.length > 0) return arcTrials[0];
    const allowGenericTrial = !state.selectedPalaceNodeId || getSelectedPalaceNode(state)?.mutagenType === 'JI';
    if (allowGenericTrial) {
      const targeted = trials.filter(e => (e.karmaPalaceTarget ?? []).includes(state.profile.karmaPalace));
      const generic = trials.filter(e => !(e.karmaPalaceTarget ?? []).length);
      const pool = targeted.length > 0 ? targeted : (generic.length > 0 ? generic : trials);
      if (pool.length > 0) return pool[Math.floor(Math.random() * pool.length)];
    }
  }

  const allowKarmaCard = yIdx >= 4 && yIdx <= 7 && !state.karmaAwakened && (!state.selectedPalaceNodeId || getSelectedPalaceNode(state)?.mutagenType === 'JI');
  candidates = candidates.filter(e => e.category !== 'KARMA_TRIAL' || allowKarmaCard);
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

  // 權重：若玩家在星盤選擇特定宮位，該宮位事件權重 ×6；化科宮因果/旗標事件額外 ×4；其餘命中四化 ×3
  const { luPalace, quanPalace, kePalace, jiPalace } = state.currentHoroscope;
  const hits = [luPalace, quanPalace, kePalace, jiPalace];
  const weighted = candidates.map(card => {
    let w = 1;
    const palaces = eventPalaces(card);
    if (opts.preferPalace && palaces.includes(opts.preferPalace)) w *= 6;
    else if (palaces.some(p => hits.includes(p))) w *= 3;
    if (opts.preferArcOrRep && (card.arcId || card.choices.some(c => c.outcomes.SUCCESS.addFlags?.length))) w *= 4;
    return { card, weight: w };
  });
  return weightedPick(weighted);
}

/** 重抽當前事件（消耗 1 次重抽天機；Boss/休整/延遲事件不可重抽）。 */
export function rerollCurrentEvent(state: GameState): boolean {
  if (state.rerollsLeft <= 0 || !state.currentEvent) return false;
  if (state.phase === 'BOSS_TRIAL' || state.currentEvent.isBossStage || state.currentEvent.isSanctuaryEvent) return false;
  const oldEvent = state.currentEvent;
  const oldDiff = averageCardDifficulty(oldEvent);
  const rs = ensureRelicState(state);
  const node = getSelectedPalaceNode(state);

  let next = drawNextEvent(state, [oldEvent.id, ...state.seenEventIds], {
    preferPalace: node?.palaceName,
    preferArcOrRep: node?.mutagenType === 'KE'
  });
  if (!next) {
    next = drawNextEvent(state, [oldEvent.id], { preferPalace: node?.palaceName });
    if (!next) return false;
  }
  state.rerollsLeft -= 1;
  if (!state.runMetrics) state.runMetrics = createEmptyRunMetrics();
  state.runMetrics.rerollsUsedThisYear += 1;
  state.runMetrics.totalRerollsUsed += 1;
  state.currentEvent = next;
  state.fateWager = createEmptyFateWager();

  if (hasRelic(state, 'tanlang-chip') && averageCardDifficulty(next) > oldDiff) {
    rs.tanlangDoubleCritEventId = next.id;
  } else if (rs.tanlangDoubleCritEventId === oldEvent.id) {
    rs.tanlangDoubleCritEventId = null;
  }
  if (hasRelic(state, 'tanlang-mask')) {
    rs.tanlangMaskEventId = next.id;
  }
  return true;
}

/* ───────── 開局建立 ───────── */
export function createNewGame(input: PlayerBirthInput, scenarioId: ScenarioId, ascensionLevel = 0): GameState {
  const asc = Math.round(clampNum(0, 5, ascensionLevel));
  const cfg = SCENARIO_CONFIG[scenarioId];
  const profile = buildNatalProfile(input);
  const currentHoroscope = buildYearHoroscope(input, cfg.startYear);
  const stats = { ...profile.baseStats };
  const resources = { ...profile.initialResources };

  if (asc >= 4) resources.CASH -= 25;
  if (asc >= 5) {
    resources.HP = Math.max(40, resources.HP - 10);
    resources.SAN = Math.max(40, resources.SAN - 10);
  }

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
    chronicle: [],
    ascensionLevel: asc,
    maxRelicSlots: DEFAULT_MAX_RELIC_SLOTS,
    karmaGauge: 0,
    yearlyPalaceNodes: [],
    selectedPalaceNodeId: null,
    fateWager: createEmptyFateWager(),
    activeSkill: createActiveSkillState(profile.natalTrait.effectKey),
    marketState: null,
    bossTrialState: null,
    delayedEventsQueue: [],
    runMetrics: createEmptyRunMetrics()
  };

  // v2.0 開局即有 Build：贈送對應本命信物（佔 1/5 槽位）
  const starterId = STARTER_RELIC_BY_TRAIT[profile.natalTrait.effectKey];
  if (starterId) addRelic(state, starterId);

  state.yearlyPalaceNodes = generateYearlyPalaceNodes(state);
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

/* ───────── 選擇結算（含天機介入、主動技、宮位加成、延遲因果、Boss 進度） ───────── */
export function resolveChoice(state: GameState, choice: EventChoice): void {
  const event = state.currentEvent;
  if (!event) return;
  const rs = ensureRelicState(state);
  if (!state.fateWager) state.fateWager = createEmptyFateWager();
  if (!state.runMetrics) state.runMetrics = createEmptyRunMetrics();

  const extraNotes: string[] = [];
  const isBoss = state.phase === 'BOSS_TRIAL' || Boolean(event.isBossStage);
  const node = isBoss ? null : getSelectedPalaceNode(state);
  const isDeterministic = !choice.checkStat;
  const edictBypass = Boolean(state.activeSkill?.activeBuffThisEvent && state.activeSkill.skillId === 'skill-ziwei-edict');

  // 1) 前置確定性花費（即使檢定失敗也會扣除）
  const prePaidDelta: Partial<Record<ResourceKey, number>> = {};
  if (choice.costDelta) {
    if (choice.costDelta.CASH && choice.costDelta.CASH < 0 && !(edictBypass && choice.choiceKind === 'GATED')) {
      spendCash(state, Math.abs(choice.costDelta.CASH), extraNotes);
      prePaidDelta.CASH = (prePaidDelta.CASH ?? 0) + choice.costDelta.CASH;
    } else if (choice.costDelta.CASH && choice.costDelta.CASH < 0 && edictBypass) {
      spendCash(state, Math.abs(choice.costDelta.CASH), extraNotes);
      prePaidDelta.CASH = (prePaidDelta.CASH ?? 0) + choice.costDelta.CASH;
    }
    for (const k of ['HP', 'SAN', 'REP'] as ResourceKey[]) {
      const cv = choice.costDelta[k];
      if (cv !== undefined && cv !== 0) {
        state.resources[k] += cv;
        prePaidDelta[k] = (prePaidDelta[k] ?? 0) + cv;
        if (cv < 0 && (k === 'HP' || k === 'SAN')) rs.damagedThisYear = true;
      }
    }
  }

  // 2) 天機介入前置成本（僅檢定選項消耗）
  const av = getWagerAvailability(state);
  const wager = isDeterministic ? 'NONE' : state.fateWager.activeWager;
  if (wager === 'BRIBE_CASH') {
    spendCash(state, av.cashCost, extraNotes);
    prePaidDelta.CASH = (prePaidDelta.CASH ?? 0) - av.cashCost;
    state.fateWager.usedThisEvent = true;
    extraNotes.push(`破財消災：支付資金 -${av.cashCost}`);
  } else if (wager === 'BURN_VITALITY') {
    const target = state.fateWager.vitalityTarget ?? 'HP';
    state.resources[target] -= av.vitalityCost;
    prePaidDelta[target] = (prePaidDelta[target] ?? 0) - av.vitalityCost;
    rs.damagedThisYear = true;
    state.fateWager.usedThisEvent = true;
    extraNotes.push(`燃命博弈：透支${RESOURCE_LABEL[target]} -${av.vitalityCost}`);
  } else if (wager === 'SPEND_REP') {
    state.resources.REP -= av.repCost;
    prePaidDelta.REP = (prePaidDelta.REP ?? 0) - av.repCost;
    state.fateWager.usedThisEvent = true;
    extraNotes.push(`動用人脈：消耗聲望 -${av.repCost}`);
  }

  const bondActive = isKarmaBondReady(state) && !isDeterministic;
  const successRate = computeSuccessRate(state, choice, event);
  const critRate = !isDeterministic ? Math.round(critThreshold(state, successRate) * 10) / 10 : 0;
  const noPartial = !!(hasRelic(state, 'empty-mirror') && isEmptyPalaceEvent(state, event));

  let roll = bondActive ? 0 : Math.random() * 100;
  let tier: OutcomeTier = isDeterministic ? 'SUCCESS' : rollTier(state, choice, roll, event);

  // 動用人脈：FAIL 時自動重骰一次取較佳
  const tierScore: Record<OutcomeTier, number> = { FAIL: 0, PARTIAL: 1, SUCCESS: 2, CRIT: 3 };
  if (!isDeterministic && wager === 'SPEND_REP' && tier === 'FAIL') {
    const roll2 = Math.random() * 100;
    const tier2 = rollTier(state, choice, roll2, event);
    if (tierScore[tier2] >= tierScore[tier]) {
      roll = roll2;
      tier = tier2;
    }
    extraNotes.push(`動用人脈：自動重骰（新落點 ${roll2.toFixed(1)}）`);
  }

  // 燃命博弈：SUCCESS 強制升格為 CRIT
  if (!isDeterministic && wager === 'BURN_VITALITY' && tier === 'SUCCESS') {
    tier = 'CRIT';
    extraNotes.push('燃命博弈：成功升格為大成功！');
  }

  // 巨門化煞主動技：絕不落入 FAIL（最低 PARTIAL）
  const jumenActive = state.activeSkill?.activeBuffThisEvent
    && state.activeSkill.skillId === 'skill-jumen-shift'
    && (!state.activeSkill.chosenSocChoiceId || state.activeSkill.chosenSocChoiceId === choice.id);
  if (jumenActive && tier === 'FAIL') {
    tier = 'PARTIAL';
    extraNotes.push('巨門化煞：逢凶化吉，保底為勉強達成');
  }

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

  // 3) 宮位節點獎勵／懲罰倍率調整（化祿 / 化忌）
  if (node && !event.isSanctuaryEvent && !event.isDelayedOutcome) {
    if (node.mutagenType === 'LU' && node.nodeActionType === 'EVENT') {
      rawOutcome = {
        ...rawOutcome,
        resourceDelta: scalePositiveDeltas(rawOutcome.resourceDelta, ['CASH'], node.rewardMultiplier)
      };
      extraNotes.push(`化祿宮加成：資金正向收益 ×${node.rewardMultiplier.toFixed(2)}`);
    } else if (node.mutagenType === 'JI') {
      if (tier === 'FAIL') {
        rawOutcome = {
          ...rawOutcome,
          resourceDelta: scaleNegativeDeltas(rawOutcome.resourceDelta, 1.25)
        };
        extraNotes.push('化忌宮反噬：翻車懲罰 ×1.25');
      } else {
        rawOutcome = {
          ...rawOutcome,
          resourceDelta: scalePositiveDeltas(rawOutcome.resourceDelta, RESOURCE_KEYS, node.rewardMultiplier)
        };
        extraNotes.push(`化忌宮險中求道：正向收益 ×${node.rewardMultiplier.toFixed(2)}`);
      }
    } else if (node.isDualStar && tier !== 'FAIL') {
      rawOutcome = {
        ...rawOutcome,
        resourceDelta: scalePositiveDeltas(rawOutcome.resourceDelta, RESOURCE_KEYS, 1 + 0.25)
      };
      extraNotes.push('雙星會照：正向收益額外 +25%');
    }
  }

  const applied = applyOutcome(state, event, choice, rawOutcome, tier);
  const displayDelta = { ...applied.resourceDelta };
  for (const k of RESOURCE_KEYS) {
    if (prePaidDelta[k]) displayDelta[k] = (displayDelta[k] ?? 0) + prePaidDelta[k]!;
  }
  if (bondActive) displayDelta.HP = (displayDelta.HP ?? 0) - 15;

  // 休整宮「觀星蓄勢」特殊效果
  if (event.isSanctuaryEvent && choice.id === 'sanctuary-stargaze') {
    state.rerollsLeft = Math.min(8, state.rerollsLeft + 1);
    rs.restNextBoost = true;
    extraNotes.push('觀星蓄勢：重抽天機 +1，下一個宮位檢定勝率 +10%');
  } else if (!event.isSanctuaryEvent && rs.restNextBoost && !isDeterministic) {
    rs.restNextBoost = false;
  }

  // 4) 統計確定性選擇
  if (isDeterministic && !event.isSanctuaryEvent) {
    state.runMetrics.deterministicChoicesTaken += 1;
  }

  // 5) 化權宮：成功或大成功永久提升對應檢定屬性 +3
  if (node?.mutagenType === 'QUAN' && (tier === 'CRIT' || tier === 'SUCCESS') && choice.checkStat && !event.isDelayedOutcome) {
    const checkKey = getEffectiveCheckStat(state, choice, event).stat ?? choice.checkStat;
    state.stats[checkKey] = clampNum(35, 95, state.stats[checkKey] + 3);
    applied.outcome.statDelta = { ...(applied.outcome.statDelta ?? {}), [checkKey]: (applied.outcome.statDelta?.[checkKey] ?? 0) + 3 };
    extraNotes.push(`化權磨礪：${STAT_LABEL[checkKey]}永久 +3`);
  }

  // 6) 化科宮：未失敗回復 SAN +8, REP +4
  if (node?.mutagenType === 'KE' && tier !== 'FAIL' && !event.isDelayedOutcome) {
    const maxVit = getMaxVitality(state);
    state.resources.SAN = Math.min(maxVit, state.resources.SAN + 8);
    state.resources.REP += 4;
    displayDelta.SAN = (displayDelta.SAN ?? 0) + 8;
    displayDelta.REP = (displayDelta.REP ?? 0) + 4;
    extraNotes.push('化科護持：心智 +8、聲望 +4');
  }

  // 7) 化忌宮：不失敗獲得業力 +35，達 100 觸發化忌覺醒並贈與覺醒遺物
  if (node?.mutagenType === 'JI' && tier !== 'FAIL' && !event.isDelayedOutcome) {
    state.karmaGauge = Math.min(100, (state.karmaGauge ?? 0) + 35);
    state.runMetrics.karmaNodesCleared += 1;
    extraNotes.push(`化忌突破：業力值 +35（目前 ${state.karmaGauge}/100）`);
    if (state.karmaGauge >= 100 && !state.karmaAwakened) {
      state.karmaAwakened = true;
      applied.outcome.awakenKarma = true;
      const gifted = grantAwakenedRelicIfPossible(state);
      if (gifted) {
        applied.outcome.addRelicId = gifted.id;
        extraNotes.push(`業力滿溢覺醒！免費獲得【${gifted.name}】`);
      }
    }
  }

  // 8) 天劫 3：踏入化忌宮或檢定翻車額外扣除 SAN -4
  if ((state.ascensionLevel ?? 0) >= 3 && (node?.mutagenType === 'JI' || tier === 'FAIL') && !event.isSanctuaryEvent) {
    state.resources.SAN -= 4;
    displayDelta.SAN = (displayDelta.SAN ?? 0) - 4;
    rs.damagedThisYear = true;
    extraNotes.push('天劫【化忌噬心】：額外扣心智 -4');
  }

  // 9) 延遲因果排程
  if (choice.scheduleDelayedEvent) {
    const dueYearIndex = Math.min(TOTAL_YEARS - 1, state.currentYearIndex + choice.scheduleDelayedEvent.delayYears);
    if (!state.delayedEventsQueue.some(d => d.eventId === choice.scheduleDelayedEvent!.eventId)) {
      state.delayedEventsQueue.push({
        dueYearIndex,
        eventId: choice.scheduleDelayedEvent.eventId,
        sourceTitle: `${state.currentHoroscope.year}年「${event.title}」`
      });
      extraNotes.push(`因果埋伏：${choice.scheduleDelayedEvent.warningText}`);
    }
  }

  // 清理本事件一次性狀態
  state.fateWager = createEmptyFateWager();
  if (state.activeSkill) {
    state.activeSkill.activeBuffThisEvent = false;
    state.activeSkill.chosenSocChoiceId = null;
  }

  // 10) 更新進度（Boss 試煉獨立於每年 2 個宮位計數）
  if (!event.isSanctuaryEvent && !state.seenEventIds.includes(event.id)) {
    state.seenEventIds.push(event.id);
  }
  if (isBoss && state.bossTrialState) {
    if (tier !== 'FAIL') state.bossTrialState.stagesPassed += 1;
  } else {
    state.eventsCompletedThisYear += 1;
  }

  const allNotes = [...extraNotes, ...applied.notes];
  const entry: ChronicleEntry = {
    year: state.currentHoroscope.year,
    stemBranch: state.currentHoroscope.stemBranch,
    eventId: event.id,
    eventTitle: event.title,
    choiceLabel: choice.label,
    outcomeTier: tier,
    summary: applied.outcome.text,
    resourceDelta: { ...displayDelta },
    isHighlight: tier === 'CRIT' || isBoss || Math.abs(displayDelta.CASH ?? 0) >= 50 || event.category === 'BLACK_SWAN' || event.category === 'KARMA_TRIAL'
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

/* ───────── 結算後統一推進狀態機 ───────── */
export type PostResolutionAction =
  | { type: 'ENDING'; trigger?: EarlyTrigger }
  | { type: 'NEXT_BOSS_STAGE' }
  | { type: 'MID_BOSS_REWARD_DRAFT' }
  | { type: 'OPEN_MARKET' }
  | { type: 'START_MID_BOSS' }
  | { type: 'PALACE_SELECT' }
  | { type: 'ADVANCE_YEAR' };

export function determineNextActionAfterResolution(state: GameState): PostResolutionAction {
  const trigger = checkEarlyTrigger(state);
  if (trigger) return { type: 'ENDING', trigger };

  // 若正在進行 Boss 試煉
  if (state.bossTrialState) {
    const boss = state.bossTrialState;
    boss.currentStageIndex += 1;
    if (boss.currentStageIndex < boss.totalStages) {
      const nextEvent = getCurrentBossStageEvent(state);
      if (nextEvent) {
        state.currentEvent = nextEvent;
        state.phase = 'BOSS_TRIAL';
        return { type: 'NEXT_BOSS_STAGE' };
      }
    }
    // Boss 試煉結束
    if (boss.trialId === 'mid-boss-y4') {
      const passed = boss.stagesPassed;
      state.bossTrialState = null;
      if (!state.flags.includes('mid-boss-y4-done')) state.flags.push('mid-boss-y4-done');
      if (passed === 2) {
        state.resources.CASH += 40;
        return { type: 'MID_BOSS_REWARD_DRAFT' };
      }
      if (passed === 0) {
        state.resources.HP -= 15;
        state.resources.SAN -= 15;
        ensureRelicState(state).damagedThisYear = true;
        const postTrigger = checkEarlyTrigger(state);
        if (postTrigger) return { type: 'ENDING', trigger: postTrigger };
      }
      return { type: 'ADVANCE_YEAR' };
    }
    // final-karma-boss 結束
    const passed = boss.stagesPassed;
    state.bossTrialState = null;
    if (!state.flags.includes('final-karma-boss-done')) state.flags.push('final-karma-boss-done');
    if (passed === 3) {
      if (!state.flags.includes('karma_boss_conquered')) state.flags.push('karma_boss_conquered');
    } else if (passed <= 1) {
      if (!state.flags.includes('karma_boss_faltered')) state.flags.push('karma_boss_faltered');
    }
    return { type: 'ENDING' };
  }

  // 年末檢查
  if (state.eventsCompletedThisYear >= EVENTS_PER_YEAR) {
    const yIdx = state.currentYearIndex;
    // 第 2、5、8 年末強制開啟星市
    const marketFlag = yIdx === 1 ? 'market-y2-done' : yIdx === 4 ? 'market-y5-done' : yIdx === 7 ? 'market-y8-done' : null;
    if (marketFlag && !state.flags.includes(marketFlag)) {
      state.flags.push(marketFlag);
      openStarMarket(state, 'MANDATORY');
      return { type: 'OPEN_MARKET' };
    }
    // 第 4 年末強制開啟小限試煉
    if (yIdx === 3 && !state.flags.includes('mid-boss-y4-done')) {
      startBossTrial(state, 'mid-boss-y4');
      return { type: 'START_MID_BOSS' };
    }
    return { type: 'ADVANCE_YEAR' };
  }

  // 第 10 年完成第 1 個宮位後，直接進入星盤或由選第 2 宮位自動轉入終局三連劫
  state.selectedPalaceNodeId = null;
  state.phase = 'PALACE_SELECT';
  return { type: 'PALACE_SELECT' };
}

export type YearAdvanceResult = 'ADVANCED' | 'ENDING_BANKRUPT' | 'RUN_COMPLETE';

/** 結束本年、套用年末效果並進入次年。 */
export function advanceYear(state: GameState): YearAdvanceResult {
  const rs = ensureRelicState(state);
  const yearEndNotes = applyYearEndEffects(state);

  if (state.resources.CASH < getBankruptThreshold(state)) state.consecutiveDebtYears += 1;
  else state.consecutiveDebtYears = 0;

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
  rs.damagedThisYear = false;
  rs.activeDelayedSource = null;
  if (rs.tianliangPenaltyYearIndex !== null && rs.tianliangPenaltyYearIndex !== nextIndex) {
    rs.tianliangPenaltyYearIndex = null;
  }
  if (state.runMetrics) state.runMetrics.rerollsUsedThisYear = 0;
  if (state.activeSkill) {
    state.activeSkill.activeBuffThisEvent = false;
    state.activeSkill.chosenSocChoiceId = null;
    if (state.activeSkill.cooldownRemaining > 0) state.activeSkill.cooldownRemaining -= 1;
  }
  state.fateWager = createEmptyFateWager();
  state.selectedPalaceNodeId = null;
  state.marketState = null;

  state.currentHoroscope = buildYearHoroscope(state.birthInput, state.startYear + nextIndex);
  state.yearlyPalaceNodes = generateYearlyPalaceNodes(state);
  state.currentEvent = null;
  state.lastResolution = null;
  state.historyResources.push({
    year: state.startYear + nextIndex,
    CASH: state.resources.CASH,
    HP: state.resources.HP,
    SAN: state.resources.SAN,
    REP: state.resources.REP
  });
  lastAnnualNotes = [...yearEndNotes, ...applyAnnualEffects(state)];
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

function conditionMatches(e: EndingDefinition, state: GameState, discount = 1): boolean {
  const c = e.condition;
  if (c.earlyTrigger) return false;
  const scale = (e.rank === 'SSS' || e.rank === 'S') ? discount : 1;
  if (c.minCash !== undefined && state.resources.CASH < Math.round(c.minCash * scale)) return false;
  if (c.maxCash !== undefined && state.resources.CASH > c.maxCash) return false;
  if (c.minRep !== undefined && state.resources.REP < Math.round(c.minRep * scale)) return false;
  if (c.minSan !== undefined && state.resources.SAN < c.minSan) return false;
  if (c.minHp !== undefined && state.resources.HP < c.minHp) return false;
  if (c.minRelics !== undefined && state.relicIds.length < c.minRelics) return false;
  if (c.requireKarmaAwakened && !state.karmaAwakened) return false;
  if (c.requiredFlags && !c.requiredFlags.every(f => state.flags.includes(f))) return false;
  return true;
}

const DEMOTE_RANK: Partial<Record<EndingRank, EndingRank>> = {
  SSS: 'S',
  HIDDEN: 'A',
  S: 'A',
  A: 'B'
};

export function matchNaturalEnding(state: GameState): EndingDefinition {
  const conquered = state.flags.includes('karma_boss_conquered');
  const faltered = state.flags.includes('karma_boss_faltered');
  const discount = conquered ? 0.85 : 1;
  const effPriority = (e: EndingDefinition) => e.priority + (conquered && e.rank === 'SSS' ? 10 : 0);
  const sorted = [...ENDINGS].sort((a, b) => effPriority(b) - effPriority(a));

  let matched = sorted.find(e => conditionMatches(e, state, discount)) ?? ENDINGS.find(e => e.id === 'b-survivor')!;
  if (faltered) {
    const targetRank = DEMOTE_RANK[matched.rank];
    if (targetRank) {
      const lower = sorted.find(e => !e.condition.earlyTrigger && e.rank === targetRank && conditionMatches(e, state, 1))
        ?? ENDINGS.find(e => e.id === 'b-survivor')!;
      matched = lower;
    }
  }
  return matched;
}

export function getMatchedEnding(state: GameState): EndingDefinition | null {
  if (!state.matchedEndingId) return null;
  return ENDINGS.find(e => e.id === state.matchedEndingId) ?? null;
}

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
    const data = JSON.parse(json) as Partial<GameState>;
    if (typeof data !== 'object' || data === null) return null;
    if (!data.version || !data.scenarioId || !data.profile) return null;
    return migrateGameState(data);
  } catch {
    return null;
  }
}
