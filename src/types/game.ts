export type ScenarioId = 'taipei-2027' | 'ming-merchant' | 'cyber-2099';
export type StatKey = 'DEC' | 'FIN' | 'SOC' | 'WIL' | 'LUK';
export type ResourceKey = 'CASH' | 'HP' | 'SAN' | 'REP';
export type OutcomeTier = 'CRIT' | 'SUCCESS' | 'PARTIAL' | 'FAIL';
export type EndingRank = 'SSS' | 'S' | 'A' | 'B' | 'C' | 'HIDDEN';
export type RelicRarity = 'COMMON' | 'RARE' | 'EPIC' | 'AWAKENED';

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
  specialTag?:
    | 'IMMUNE_BETRAYAL'
    | 'EXTRA_REROLL'
    | 'CASH_SHIELD'
    | 'SAN_RECOVERY'
    | 'CRIT_BOOST'
    | 'KARMA_AWAKENED';
}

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

export interface EventChoice {
  id: string;
  label: string;                 // <= 18 字
  styleTag: '穩健' | '豪賭' | '巧思' | '人情' | '硬剛' | '秘策';
  checkStat?: StatKey;           // 省略則為 100% 確定性結果
  difficulty?: number;           // 45..88
  requiredRelicId?: string;      // 持有特定遺物才顯示的金色隱藏選項
  requiredMinCash?: number;
  requiredFlags?: string[];
  requireAnyFlags?: string[];
  excludeFlags?: string[];
  bonusSuccessRate?: number;     // 額外勝率加成（如因果鐵證 +25）
  immuneSanLoss?: boolean;       // 免除心智懲罰
  outcomes: {
    CRIT?: EventOutcome;
    SUCCESS: EventOutcome;
    PARTIAL?: EventOutcome;
    FAIL: EventOutcome;
  };
}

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
  yearRange?: [number, number];  // 1-based 年份範圍（例 [1,1], [3,4], [5,8]）
  karmaPalaceTarget?: string[];  // 僅 KARMA_TRIAL 使用
  once?: boolean;
  minYearIndex?: number;         // 0..9
  maxYearIndex?: number;         // 0..9
  requiredFlags?: string[];
  requireAnyFlags?: string[];
  /** 任一旗標存在則排除此卡（用於因果連動，如已有伴侶不再抽到單身邀約） */
  forbiddenFlags?: string[];
  excludeFlags?: string[];
  unlockRelicBonus?: string;
  dynamicDifficultyFlags?: DynamicDifficultyRule[];
  isKarmaBacklash?: boolean;
  body: string;                  // 60..110 字
  choices: EventChoice[];        // 3 個基本選項（可加第 4 個遺物／因果隱藏選項）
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

export interface GameState {
  version: string;
  scenarioId: ScenarioId;
  currencyUnit: '萬' | '兩銀' | '信用點';
  phase: 'SETUP' | 'YEAR_INTRO' | 'EVENT_SELECT' | 'ROLL_AND_RESOLVE' | 'ENDING';
  birthInput: PlayerBirthInput;
  profile: NatalProfileSummary;
  startYear: number;
  currentYearIndex: number;      // 0..9
  eventsCompletedThisYear: number; // 0..1
  consecutiveDebtYears: number;  // CASH < -100 的連續年數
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
}

export interface CodexStore {
  unlockedEndingIds: string[];
  unlockedRelicIds: string[];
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
  }>;
}
