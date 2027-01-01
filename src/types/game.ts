export type GameVersion = '2.0.0';
export type ScenarioId = 'taipei-2027' | 'ming-merchant' | 'cyber-2099';
export type StatKey = 'DEC' | 'FIN' | 'SOC' | 'WIL' | 'LUK';
export type ResourceKey = 'CASH' | 'HP' | 'SAN' | 'REP';
export type OutcomeTier = 'CRIT' | 'SUCCESS' | 'PARTIAL' | 'FAIL';
export type EndingRank = 'SSS' | 'S' | 'A' | 'B' | 'C' | 'HIDDEN';
export type RelicRarity = 'COMMON' | 'RARE' | 'EPIC' | 'AWAKENED';

export type GamePhase =
  | 'SETUP'
  | 'YEAR_INTRO'
  | 'PALACE_SELECT'
  | 'EVENT_SELECT'
  | 'ROLL_AND_RESOLVE'
  | 'STAR_MARKET'
  | 'BOSS_TRIAL'
  | 'ENDING';

export type MutagenType = 'LU' | 'QUAN' | 'KE' | 'JI' | 'REST';

export type ArchetypeTag =
  | 'SHA_PO_LANG'       // 殺破狼・高危反殺流
  | 'JI_YUE_TONG_LIANG' // 機月同梁・穩健複利流
  | 'ZI_FU_WU_XIANG'    // 紫府武相・資本權貴流
  | 'JU_MEN_TAN_LANG';  // 巨門貪狼・重抽操盤流

export interface PlayerBirthInput {
  nickname: string;
  gender: 'male' | 'female';
  calendarType: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
  timeIndex: number; // 0=早子, 1=丑, ..., 11=亥, 12=晚子
}

export interface NatalTrait {
  id: string;
  name: string;
  starGroup: string;
  description: string;
  effectKey: 'BREAKTHROUGH' | 'ORDER_DIVIDEND' | 'STAMINA_SAVER' | 'STAGE_CHARISMA' | 'MIRROR_ADAPT';
}

export interface NatalProfileSummary {
  nickname: string;
  fiveElementsClass: string;     // 如 "土五局"
  lifePalaceStars: string[];     // 如 ["武曲", "破軍"]
  isEmptyLifePalace: boolean;
  emptyPalaces?: string[];       // 本命盤所有無主星之空宮
  natalTrait: NatalTrait;
  karmaPalace: string;           // 生年化忌落宮，如 "僕役宮"
  karmaStar: string;             // 生年化忌主星，如 "天同"
  karmaDebuffText: string;
  baseStats: Record<StatKey, number>;
  initialResources: Record<ResourceKey, number>;
}

export interface Relic {
  id: string;
  name: string;
  icon: string;
  rarity: RelicRarity;
  description: string;
  statBonuses?: Partial<Record<StatKey, number>>;
  annualEffects?: Partial<Record<ResourceKey, number>>;
  isRuleRelic?: boolean;
  archetypes?: ArchetypeTag[];
  shopPrice?: number;
  sellValue?: number;
  isStarterSignature?: boolean;
  specialTag?:
    | 'IMMUNE_BETRAYAL'
    | 'EXTRA_REROLL'
    | 'CASH_SHIELD'
    | 'SAN_RECOVERY'
    | 'CRIT_BOOST'
    | 'KARMA_AWAKENED';
}

export type RelicDef = Relic;
export type RelicDefV2 = Relic;

export interface RelicRuleState {
  pojunBoostYearIndex: number | null;
  tianliangCharges: number;
  tianliangPenaltyYearIndex: number | null;
  tanlangDoubleCritEventId: string | null;
  taiyinShadow: number;
  tianjiBlindMode: boolean;
  karmaBondArmed: boolean;
  karmaBacklashDueYearIndex: number | null;
  ziweiShiftedYearIndex: number | null;
  ziweiShiftedPalace: string | null;
  lianzhenStreak: number;
  abacusFinBoostFromYearIndex: number | null;
  abacusBoostActiveYearIndex: number | null;
  damagedThisYear: boolean;
  tanlangMaskEventId: string | null;
  restNextBoost: boolean;
  lastTrainedYearIndex: number | null;
  activeDelayedSource: string | null;
  imperialCashSpentCarry: number;
}

export interface PalaceNode {
  id: string;
  palaceName: string;          // 例如：財帛宮、官祿宮、遷移宮
  mutagenType: MutagenType;    // LU | QUAN | KE | JI | REST
  mutagenStar?: string;        // 流年四化星名
  nodeActionType: 'EVENT' | 'MARKET' | 'TRAINING' | 'SANCTUARY' | 'KARMA_GAUNTLET';
  title: string;
  previewHint: string;
  difficultyMod: number;
  rewardMultiplier: number;
  visited: boolean;
  isDualStar?: boolean;
}

export type FateWagerType = 'NONE' | 'BRIBE_CASH' | 'BURN_VITALITY' | 'SPEND_REP';

export interface FateWagerState {
  activeWager: FateWagerType;
  vitalityTarget?: 'HP' | 'SAN';
  usedThisEvent: boolean;
}

export interface ActiveSkillState {
  skillId: string;
  name: string;
  description: string;
  cooldownMax: number;        // 固定 3 年
  cooldownRemaining: number;  // 0 表示可施放
  activeBuffThisEvent: boolean;
  chosenSocChoiceId?: string | null;
}

export interface BossTrialState {
  trialId: 'mid-boss-y4' | 'final-karma-boss';
  title: string;
  totalStages: number;        // 小限為 2，終極大劫為 3
  currentStageIndex: number;  // 0-based
  stagesPassed: number;
  karmaPalace: string;
  stageEventIds: string[];
}

export interface MarketOffer {
  id: string;
  kind: 'RELIC' | 'STAT_TRAIN' | 'HEAL_SAN' | 'HEAL_HP' | 'BUY_REROLL';
  relicId?: string;
  statKey?: StatKey;
  label: string;
  description: string;
  priceCash: number;
  sold: boolean;
}

export interface MarketState {
  source: 'NODE' | 'MANDATORY';
  offers: MarketOffer[];
  refreshCount: number;
  refreshCostCash: number;    // 初始 20，每次刷新 +15
  trainedThisYear: boolean;   // 每年限修煉屬性 1 次
}

export interface YearHoroscopeContext {
  year: number;                  // 西元年，如 2027
  lunarAge: number;              // 虛歲
  stemBranch: string;            // 流年干支，如 "丁未"
  decadalName: string;           // 所屬大限，如 "戊寅大限"
  luPalace: string;              // 流祿落宮
  quanPalace: string;            // 流權落宮
  kePalace: string;              // 流科落宮
  jiPalace: string;              // 流忌落宮
  luStar: string;
  quanStar: string;
  keStar: string;
  jiStar: string;
  yearModifierText: string;
  statModifiers: Partial<Record<StatKey, number>>;
  cancelledStats?: StatKey[];
}

export interface EventOutcome {
  text: string;
  resourceDelta: Partial<Record<ResourceKey, number>>;
  statDelta?: Partial<Record<StatKey, number>>;
  addRelicId?: string;
  removeRelicId?: string;
  addFlags?: string[];
  awakenKarma?: boolean;
}

export interface DelayedEventSpec {
  delayYears: number;
  eventId: string;
  warningText: string;
}

export interface EventChoice {
  id: string;
  label: string;                 // <= 18 字
  styleTag: '穩健' | '豪賭' | '巧思' | '人情' | '硬剛' | '秘策';
  choiceKind?: 'CHECK' | 'DETERMINISTIC' | 'GATED' | 'DELAYED_DEBT';
  checkStat?: StatKey;           // 省略則為 100% 確定性結果
  difficulty?: number;           // 45..88
  costDelta?: Partial<Record<ResourceKey, number>>;
  requiredRelicId?: string;      // 持有特定遺物才顯示的金色隱藏選項
  requiredMinCash?: number;
  requiredMinRep?: number;
  requiredMinStat?: Partial<Record<StatKey, number>>;
  requiredFlags?: string[];
  requireAnyFlags?: string[];
  excludeFlags?: string[];
  bonusSuccessRate?: number;     // 額外勝率加成（如因果鐵證 +25）
  immuneSanLoss?: boolean;       // 免除心智懲罰
  scheduleDelayedEvent?: DelayedEventSpec;
  outcomes: {
    CRIT?: EventOutcome;
    SUCCESS: EventOutcome;
    PARTIAL?: EventOutcome;
    FAIL: EventOutcome;
  };
}

export type ChoiceOption = EventChoice;
export type ChoiceOptionV2 = EventChoice;

export interface DynamicDifficultyRule {
  flag: string;
  delta: number;
  doubleCritReward?: boolean;
  note: string;
}

export interface EventCard {
  id: string;
  scenarioId: ScenarioId;
  title: string;
  category: 'CAREER' | 'WEALTH' | 'RELATIONSHIP' | 'HEALTH' | 'KARMA_TRIAL' | 'BLACK_SWAN';
  palaceAffinity?: string[];     // 如 ["官祿宮", "財帛宮"]
  palace?: string | string[];    // 因果鏈／規則遺物對應宮位
  arcId?: string;
  stage?: 1 | 2 | 3;
  yearRange?: [number, number];  // 1-based 年份範圍
  karmaPalaceTarget?: string[];  // 僅 KARMA_TRIAL 使用
  once?: boolean;
  minYearIndex?: number;         // 0..9
  maxYearIndex?: number;         // 0..9
  requiredFlags?: string[];
  requireAnyFlags?: string[];
  /** 任一旗標存在則排除此卡 */
  forbiddenFlags?: string[];
  excludeFlags?: string[];
  unlockRelicBonus?: string;
  dynamicDifficultyFlags?: DynamicDifficultyRule[];
  isKarmaBacklash?: boolean;
  isDelayedOutcome?: boolean;    // 專屬延遲因果事件，不進入一般隨機池
  isSanctuaryEvent?: boolean;    // 休整／行腳宮固定事件
  isBossStage?: boolean;         // Boss 試煉階段卡
  body: string;                  // 40..140 非空白字元
  choices: EventChoice[];
}

export interface ChronicleEntry {
  year: number;
  stemBranch: string;
  eventId: string;
  eventTitle: string;
  choiceLabel: string;
  outcomeTier: OutcomeTier;
  summary: string;
  resourceDelta: Partial<Record<ResourceKey, number>>;
  isHighlight: boolean;
  isAiGenerated?: boolean;
}

export interface EndingDefinition {
  id: string;
  rank: EndingRank;
  priority: number;              // 數字越大越優先匹配
  title: string;
  subtitle: string;
  narrative: string;
  snarkyQuote: string;
  condition: {
    earlyTrigger?: 'HP_ZERO' | 'SAN_ZERO' | 'BANKRUPT';
    minCash?: number;
    maxCash?: number;
    minRep?: number;
    minSan?: number;
    minHp?: number;
    minRelics?: number;
    requireKarmaAwakened?: boolean;
    requiredFlags?: string[];
  };
}

export interface DelayedEventQueueItem {
  dueYearIndex: number;
  eventId: string;
  sourceTitle: string;
}

export interface RunMetrics {
  rerollsUsedThisYear: number;
  totalRerollsUsed: number;
  totalCashSpent: number;
  deterministicChoicesTaken: number;
  karmaNodesCleared: number;
}

export interface GameState {
  version: string;
  scenarioId: ScenarioId;
  currencyUnit: '萬' | '兩銀' | '信用點';
  phase: GamePhase;
  birthInput: PlayerBirthInput;
  profile: NatalProfileSummary;
  startYear: number;
  currentYearIndex: number;      // 0..9
  eventsCompletedThisYear: number; // 0..2
  consecutiveDebtYears: number;
  rerollsLeft: number;
  stats: Record<StatKey, number>;
  resources: Record<ResourceKey, number>;
  karmaAwakened: boolean;
  relicIds: string[];
  relicState?: RelicRuleState;
  flags: string[];
  seenEventIds: string[];
  currentHoroscope: YearHoroscopeContext;
  currentEvent: EventCard | null;
  lastResolution: {
    choiceLabel: string;
    tier: OutcomeTier;
    rollValue: number;
    successRate: number;
    critRate?: number;
    noPartial?: boolean;
    outcome: EventOutcome;
    notes?: string[];
    isAiGenerated?: boolean;
  } | null;
  matchedEndingId: string | null;
  historyResources: Array<{ year: number; CASH: number; HP: number; SAN: number; REP: number }>;
  chronicle: ChronicleEntry[];
  // v2.0 擴充欄位
  ascensionLevel: number;
  maxRelicSlots: number;
  karmaGauge: number;
  yearlyPalaceNodes: PalaceNode[];
  selectedPalaceNodeId: string | null;
  fateWager: FateWagerState;
  activeSkill: ActiveSkillState;
  marketState: MarketState | null;
  bossTrialState: BossTrialState | null;
  delayedEventsQueue: DelayedEventQueueItem[];
  runMetrics: RunMetrics;
}

export type GameStateV2 = GameState;

export interface CodexStore {
  unlockedEndingIds: string[];
  unlockedRelicIds: string[];
  maxAscensionUnlocked?: number;
  completedRuns: Array<{
    runId: string;
    finishedAt: string;
    nickname: string;
    scenarioId: ScenarioId;
    endingId: string;
    endingTitle: string;
    rank: EndingRank;
    finalCash: number;
    finalRep: number;
    lifePalaceStars: string[];
    ascensionLevel?: number;
    bossConquered?: boolean;
  }>;
}
