# 《星命紀元｜ASTRA ROGUE》工程級總企畫書（OpenCode 本地 AI 一次性開發專用）

- **專案名稱**：星命紀元｜ASTRA ROGUE（紫微命盤 Roguelike 人生副本冒險遊戲）
- **開發環境**：100% 本機資料夾開發（Vite + Vanilla TypeScript + `iztro` + `chart.js`），免後端、免 GitHub 依賴、可離線運行
- **執行方式**：專為 **OpenCode ＋ 本地 AI 模型** 設計的「**單一完整規格（Single Source of Truth）**」，將所有資料型別、精確數值公式、20 種遺物表、16 種結局表、CSS 色票、Web Audio 合成參數、Canvas 繪圖座標、安全防線與自動化測試腳本全部寫死，徹底消除本地模型自行腦補或偷工減料的空間。

---

## 一、產品定位與核心體驗設計

1. **核心玩法定位**：輸入真實生辰（或一鍵選擇預設角色／隨機命盤），透過 `iztro`（固定繁體中文 `zh-TW`）算出真實紫微斗數命盤，轉譯為專屬 **RPG 五維屬性＋命主天賦＋生年化忌課題**，在 **10 年（10 回合，每年 2 事件）** 的真實流年四化天象下做出策略抉擇、構築遺物 Build、克服化忌試煉、解鎖 16 種結局，最終生成可分享的 **9:16 / 16:9 人生通關戰報 PNG**。
2. **雙重遊玩模式**：
   - **經典劇本模式（預設，100% 離線）**：內建 **110+ 張高張力事件卡**（三大世界觀副本）、20 種遺物、16 種分級結局，零延遲、零 API 費用。
   - **AI 說書人模式（選配，BYOK Gemini / 本機 Ollama）**：開啟後每個事件解鎖第 4 格「自由輸入破格行動」，由 LLM 依角色命盤 JSON 即時裁判與續寫劇情；連線異常時自動無縫降級回本地劇本。
3. **本機優先原則**：所有命盤、斷點存檔、命運圖鑑與歷史紀錄僅存於瀏覽器 `localStorage`（支援 JSON 匯入／匯出備份）；BYOK API Key 預設僅存 `sessionStorage`。

---

## 二、完整專案目錄樹與檔案職責

Agent 必須嚴格依照以下結構建立專案（所有檔案皆須完整實作，嚴禁留空或省略）：

```text
astra-rogue/
├── SPEC.md                              # 本規格書（唯一設計準則）
├── index.html                           # 含嚴格 CSP meta 與繁體中文語系設定
├── package.json                         # vite, typescript, iztro, chart.js, tsx
├── tsconfig.json                        # strict: true
├── vite.config.ts                       # base: './'
├── scripts/
│   └── verify.mjs                       # 全自動引擎、卡池參照、100 局平衡模擬驗證腳本
└── src/
    ├── main.ts                          # 應用入口、主題／音效初始化與全域狀態掛載
    ├── types/
    │   └── game.ts                      # 完整 TypeScript 資料契約
    ├── engine/
    │   ├── iztroAdapter.ts              # 農曆大小月換算、iztro 排盤、五維／天賦／流年四化轉譯
    │   ├── gameEngine.ts                # 10 年回合狀態機、加權抽卡、檢定公式、結局評級引擎
    │   └── storage.ts                   # localStorage 斷點存檔、圖鑑解鎖、JSON 匯入匯出、軟刪除
    ├── data/
    │   ├── presets.ts                   # 3 組預設命盤（武曲破軍、紫微貪狼、空宮借星）
    │   ├── relics.ts                    # 完整 20 種遺物定義
    │   ├── endings.ts                   # 完整 16 種分級結局定義
    │   └── scenarios/
    │       ├── taipei2027.ts            # 主副本《台北 2027：科技圈生存實錄》（60+ 張事件卡）
    │       ├── mingMerchant.ts          # 副本二《大明商海：江南第一掌櫃》（25 張事件卡）
    │       └── cyber2099.ts             # 副本三《霓虹九龍 2099：賽博命理師》（25 張事件卡）
    ├── audio/
    │   └── synthSfx.ts                  # 純 Web Audio API 零音檔合成音效
    ├── export/
    │   ├── reportCanvas.ts              # 純原生 Canvas 繪製 9:16 與 16:9 戰報 PNG
    │   └── promptBuilder.ts             # 打包命盤＋編年史 AI Prompt 與 JSON
    ├── ai/
    │   └── storyteller.ts               # Gemini / Ollama BYOK 呼叫、數值 Clamp 與錯誤降級
    ├── ui/
    │   ├── setupView.ts                 # 建卡畫面（國曆／農曆三欄下拉、13 時辰、副本選擇）
    │   ├── stageView.ts                 # 遊戲主舞台（狀態欄、流年天象條、事件卡、選項與自由行動）
    │   ├── rollOverlay.ts               # 0.6 秒星盤流光檢定動畫與資源飄字特效
    │   ├── endingView.ts                # 結局揭示、戰報 PNG 預覽下載、PDF 列印與 AI 匯出
    │   ├── codexDrawer.ts               # 命運圖鑑抽屜（16 結局＋20 遺物收集進度＋備份管理）
    │   └── toast.ts                     # 高對比 Toast 系統（支援 5 秒軟刪除 Undo 按鈕）
    └── styles/
        ├── tokens.css                   # 星夜鎏金（深色）與宣紙卷軸（淺色）完整 CSS 變數
        ├── layout.css                   # 桌面雙欄、行動版 375px 單手 HUD 與互動動畫
        └── print.css                    # 強制白底深字、防孤兒標題與圖表列印樣式
```

---

## 三、完整 TypeScript 資料契約（`src/types/game.ts`）

```ts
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
  specialTag?:
    | 'IMMUNE_BETRAYAL'
    | 'EXTRA_REROLL'
    | 'CASH_SHIELD'
    | 'SAN_RECOVERY'
    | 'CRIT_BOOST'
    | 'KARMA_AWAKENED';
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
  outcomes: {
    CRIT?: EventOutcome;
    SUCCESS: EventOutcome;
    PARTIAL?: EventOutcome;
    FAIL: EventOutcome;
  };
}

export interface EventCard {
  id: string;
  scenarioId: ScenarioId;
  title: string;
  category: 'CAREER' | 'WEALTH' | 'RELATIONSHIP' | 'HEALTH' | 'KARMA_TRIAL' | 'BLACK_SWAN';
  palaceAffinity?: string[];     // 如 ["官祿宮", "財帛宮"]
  karmaPalaceTarget?: string[];  // 僅 KARMA_TRIAL 使用
  once?: boolean;
  minYearIndex?: number;         // 0..9
  maxYearIndex?: number;         // 0..9
  requiredFlags?: string[];
  body: string;                  // 60..110 字
  choices: EventChoice[];        // 3 個基本選項（可加第 4 個遺物隱藏選項）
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
  flags: string[];
  seenEventIds: string[];
  currentHoroscope: YearHoroscopeContext;
  currentEvent: EventCard | null;
  lastResolution: {
    choiceLabel: string;
    tier: OutcomeTier;
    rollValue: number;
    successRate: number;
    outcome: EventOutcome;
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
```

---

## 四、`iztro` 命盤轉譯與精確數值演算法（`src/engine/iztroAdapter.ts`）

### 1. 排盤呼叫與農曆防呆
- 國曆排盤：`astro.bySolar(`${year}-${pad(month)}-${pad(day)}`, timeIndex, gender, true, 'zh-TW')`。
- 農曆排盤：`astro.byLunar(`${year}-${pad(month)}-${pad(day)}`, timeIndex, gender, isLeapMonth, true, 'zh-TW')`。
- 農曆日期選擇器必須動態試算該農曆年月的實際天數（測試第 30 日是否有效；若無效則鎖定上限為 29 日），並在畫面上即時提示「本月共 29 / 30 日」。

### 2. 星曜亮度權重與五維屬性公式
- **亮度基礎加分**：`廟 (+14)`、`旺 (+11)`、`得 (+8)`、`利 (+5)`、`平 (+2)`、`不 (-3)`、`陷 (-6)`。
- **空宮借星**：若命宮無主星，標記 `isEmptyLifePalace = true`，借入對宮（遷移宮）主星並將亮度加分乘以 `0.8`。
- **五維計算（全部 Clamp 至 `[35, 95]`）**：
  - `DEC = 52 + 命宮主星亮度分 + (官祿宮含武曲/七殺/破軍/紫微 ? +10 : +3) + (生年化權在命遷官財 ? +8 : 0)`
  - `FIN = 50 + 財帛宮主星亮度分 + (田宅宮含天府/太陰/武曲/祿存 ? +9 : +2) + (生年化祿在財田官命 ? +10 : 0)`
  - `SOC = 50 + 遷移宮主星亮度分 + (僕役宮含太陽/貪狼/天相/左輔/右弼 ? +8 : +2) + (生年化科在命遷僕 ? +8 : 0)`
  - `WIL = 54 + 福德宮主星亮度分 + (疾厄宮含天梁/天同/天府 ? +8 : +2) - (命福疾宮煞星數 × 3)`
  - `LUK = 52 + (命宮含六吉星數 × 4) - (命宮含六煞星數 × 3)`
- **五行局對應初始資源**：
  - `水二局`：`CASH 100 / HP 90 / SAN 85 / REP 20`
  - `木三局`：`CASH 110 / HP 95 / SAN 80 / REP 22`
  - `金四局`：`CASH 140 / HP 85 / SAN 80 / REP 25`
  - `土五局`：`CASH 160 / HP 88 / SAN 86 / REP 22`
  - `火六局`：`CASH 120 / HP 82 / SAN 78 / REP 30`
  - 額外微調：`CASH += Math.round((FIN - 50) * 1.2)`、`REP += Math.round((SOC - 50) * 0.25)`。

### 3. 五大星群天賦映射規則（依命宮主星優先順序匹配）
1. `isEmptyLifePalace === true` → **`MIRROR_ADAPT`（鏡像適應）**：檢定屬性 `< 65` 時，改以 `Math.round(maxStat * 0.8)` 替代計算。
2. 命宮含 `七殺`、`破軍` 或 `貪狼` → **`BREAKTHROUGH`（破局先鋒）**：選 `豪賭` 或 `硬剛` 選項時，大成功／成功 `CASH` 收益 `×1.35`，翻車 `CASH` 損失 `×1.2`。
3. 命宮含 `紫微`、`天府`、`武曲` 或 `天相` → **`ORDER_DIVIDEND`（秩序掌局）**：每年年初依 `Math.floor(REP / 10) * 12` 獲得額外被動分紅。
4. 命宮含 `天機`、`太陰`、`天同` 或 `天梁` → **`STAMINA_SAVER`（體制軍師）**：所有負向 `HP` 與 `SAN` 扣損減少 `25%`（無條件捨去），且每局開局多 1 次重抽天機。
5. 其餘（含 `太陽`、`巨門`、`廉貞` 單守等） → **`STAGE_CHARISMA`（舞台發聲）**：選 `人情` 或 `巧思` 選項時，檢定成功率固定 `+12%`。

### 4. 流年四化天象轉譯（每年動態讀取）
透過 `astrolabe.horoscope(new Date(year, 5, 15))` 取得該年流年干支與四化（祿／權／科／忌）及其落宮：
- 流祿落 `財帛/田宅/官祿` → `FIN +8, LUK +8`；落其餘宮 → `LUK +6`
- 流權落 `官祿/命宮/遷移` → `DEC +8`；落其餘宮 → `DEC +4`
- 流科落 `遷移/僕役/官祿` → `SOC +8`；落其餘宮 → `SOC +4`
- 流忌落 `財帛/田宅` → `FIN -6, LUK -6`；落 `疾厄/福德` → `WIL -6`；落 `僕役/夫妻` → `SOC -6`；落其餘宮 → `LUK -6`

---

## 五、10 年回合狀態機與檢定引擎（`src/engine/gameEngine.ts`）

### 1. 檢定成功率與四級結果計算
- 有效屬性 `effectiveStat = stats[checkStat] + (currentHoroscope.statModifiers[checkStat] ?? 0) + sumRelicBonus(checkStat)`（若持有 `MIRROR_ADAPT` 且 `effectiveStat < 65`，套用 `Math.round(maxStat * 0.8)`）。
- 成功率公式：
  ```ts
  const baseRate = 60;
  let rate = baseRate + (effectiveStat - difficulty) * 0.8;
  if (trait === 'STAGE_CHARISMA' && (styleTag === '人情' || styleTag === '巧思')) rate += 12;
  const successRate = Math.round(clamp(15, 95, rate));
  ```
- 擲骰判定（`roll = Math.random() * 100`）：
  - `critThreshold = successRate * (0.22 + (effectiveLUK - 50) * 0.002 + (hasCritRelic ? 0.08 : 0))`
  - `roll <= critThreshold` → **`CRIT`**（若未寫專屬 `CRIT` 物件，沿用 `SUCCESS` 並將正向 `CASH/REP` 乘以 `1.5`）
  - `roll <= successRate` → **`SUCCESS`**
  - `roll <= successRate + 12` → **`PARTIAL`**（若未寫專屬 `PARTIAL`，沿用 `SUCCESS` 但收益減半且額外 `HP -6, SAN -6`）
  - 其餘 → **`FAIL`**

### 2. 加權抽卡規則
- 過濾條件：符合當前 `scenarioId`、不在 `seenEventIds`（若 `once: true`）、符合 `minYearIndex <= currentYearIndex <= maxYearIndex`、滿足 `requiredFlags`。
- **化忌試煉保底**：當 `currentYearIndex` 在 `4..7` 且 `!karmaAwakened` 且尚未抽過 `KARMA_TRIAL` 時，強制於本年第 1 事件抽出對應 `karmaPalace`（或通用）的 `KARMA_TRIAL` 事件。
- **流年宮位加權**：若事件的 `palaceAffinity` 命中今年流年四化落宮（`luPalace / quanPalace / kePalace / jiPalace`），抽卡權重 `× 3.0`。

---

## 六、完整遊戲內容規格（全部 20 遺物＋16 結局＋110 事件卡）

### 1. 完整 20 種遺物規格表（`src/data/relics.ts`）

| ID | 名稱 | 圖示 | 稀有度 | 具體效果（必須實作） |
| :--- | :--- | :--- | :--- | :--- |
| `emergency-fund` | 緊急備用金帳戶 | 🏦 | COMMON | 年度 `SAN +3`，單次負向 `CASH` 減傷 15%（`CASH_SHIELD`） |
| `ergonomic-chair` | 人體工學神椅 | 🪑 | COMMON | 年度 `HP +5`，`WIL +4` |
| `coffee-pass` | 巷口手沖月票 | ☕ | COMMON | 年度 `SAN +5` |
| `side-project-saas` | 睡後收入小工具 | 💻 | RARE | 年度 `CASH +25`，`FIN +6` |
| `headhunter-vip` | 神秘獵頭私訊 | 🃏 | RARE | `SOC +8`，解鎖外商高薪隱藏選項 |
| `reliable-deputy` | 靠譜神隊友 | 🤝 | RARE | `DEC +6`，`SOC +6`，年度 `HP +4` |
| `iron-contract` | 魔鬼細節合約範本 | 📜 | RARE | `FIN +8`，免疫合夥與財務陷阱類翻車（`IMMUNE_BETRAYAL`） |
| `sleep-tracker` | 深度睡眠手環 | ⌚ | COMMON | 年度 `HP +6, SAN +4` |
| `viral-post` | 萬讚爆紅長文 | 🔥 | RARE | `REP +12`（獲得時），`SOC +7` |
| `etf-snowball` | 複利高股息雪球 | 📈 | EPIC | 每年年初依當前正數 `CASH × 8%` 滾動生息（上限 +80） |
| `mentor-blessing` | 業界大老背書 | 🎖️ | EPIC | `REP` 獲得倍率 `+25%`，`SOC +10` |
| `golden-parachute` | 黃金降落傘條款 | 🪂 | EPIC | 遭遇裁員／併購類事件時改獲補償 `+80` 並 `SAN +5` |
| `thick-skin` | 黑粉免疫體質 | 🛡️ | RARE | `WIL +10`，`SAN_RECOVERY`（負向 SAN 減傷 30%） |
| `fortune-compass` | 天機星盤羅盤 | 🧭 | EPIC | `LUK +12`，每局額外 `+2` 次重抽天機（`EXTRA_REROLL`） |
| `focus-headphones` | 主動降噪耳機 | 🎧 | COMMON | `WIL +6`，`DEC +4` |
| `angel-share` | 新創早期天使股 | 🚀 | EPIC | `FIN +8`，`LUK +8`，`CRIT_BOOST`（大成功機率 +8%） |
| `health-coach` | 私人肌力教練 | 🏋️ | RARE | 年度 `HP +8`，`WIL +5` |
| `karma-eye` | 【覺醒】識人慧眼 | 👁️ | AWAKENED | 化忌覺醒專屬：`SOC +12, WIL +10`，`IMMUNE_BETRAYAL`＋`KARMA_AWAKENED` |
| `karma-vault` | 【覺醒】定海金庫 | 🏛️ | AWAKENED | 化忌覺醒專屬：`FIN +15, DEC +8`，年度 `CASH +35`＋`KARMA_AWAKENED` |
| `karma-crown` | 【覺醒】破局王冠 | 👑 | AWAKENED | 化忌覺醒專屬：`DEC +15, LUK +12`，`CRIT_BOOST`＋`KARMA_AWAKENED` |

### 2. 完整 16 種分級結局規格表（`src/data/endings.ts`，依 `priority` 由高至低匹配）

| Priority | ID | Rank | 結局稱號 | 觸發條件 | 戰報毒舌短評範例 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 100 | `early-hp` | C | 過勞 VIP 病房常客 | `earlyTrigger: 'HP_ZERO'` | 「年薪再高，點滴也只能打生理食鹽水。」 |
| 99 | `early-bankrupt` | C | 信用破產・刪檔重練 | `earlyTrigger: 'BANKRUPT'` | 「槓桿開得比夢想還大，建議下局先存備用金。」 |
| 98 | `hidden-hualien` | HIDDEN | 看破紅塵・花蓮開咖啡廳 | `earlyTrigger: 'SAN_ZERO'` 且 `minCash: 150` | 「心態崩得很有底氣，至少海景第一排買得起。」 |
| 97 | `early-burnout` | C | 社畜燃盡・原地躺平 | `earlyTrigger: 'SAN_ZERO'` | 「這不是擺爛，是系統強制啟動防燒毀保護。」 |
| 90 | `hidden-grandmaster` | HIDDEN | 命理大宗師 | `minRelics: 5` 且 `requireKarmaAwakened: true` | 「別人在演劇本，你直接把劇本改寫了。」 |
| 85 | `sss-capitalist` | SSS | 破局資本家 | `minCash: 800, minRep: 70, requireKarmaAwakened: true` | 「流年化忌對你來說，只是逢低加碼的進場訊號。」 |
| 84 | `sss-wavemaker` | SSS | 時代造浪者 | `minRep: 85, minCash: 450` | 「你的履歷已經不需要 PDF，業界自己會傳頌。」 |
| 83 | `sss-balanced` | SSS | 人間清醒大贏家 | `minCash: 550, minHp: 75, minSan: 75, minRep: 55` | 「有錢有閒有頭髮，你是所有同齡人的公敵。」 |
| 75 | `s-exec` | S | 外商高管天花板 | `minRep: 70, minCash: 400` | 「英文簡報信手拈來，唯一困擾是跨時區會議。」 |
| 74 | `s-indie` | S | 獨立開發自由人 | `minCash: 450, minSan: 65` | 「沒老闆管的日子真香，睡醒先看收款通知。」 |
| 73 | `s-landlord` | S | 隱形包租公 | `minCash: 600` | 「穿夾腳拖去吃滷肉飯，沒人知道你收租收到手軟。」 |
| 65 | `a-defender` | A | 中產防禦大師 | `minCash: 300, minHp: 60, minSan: 60` | 「黑天鵝飛過好幾隻，你的資產配置紋絲不動。」 |
| 64 | `a-craftsman` | A | 專業職人長青樹 | `minRep: 55, minCash: 220` | 「不靠畫大餅，全靠硬實力把位置坐得像磐石。」 |
| 63 | `a-slash` | A | 斜槓生存專家 | `minRelics: 3, minCash: 200` | 「副業比主業精彩，每個危機都被你玩成新賽道。」 |
| 50 | `b-chill` | B | 準時下班和平主義者 | `minSan: 55, minHp: 55` | 「不捲不內耗，活得比那些拚命三郎還長久。」 |
| 1 | `b-survivor` | B | 大風大浪平安落地 | 保底結局（無門檻） | 「十年雲霄飛車坐完了，恭喜你人財尚在！」 |

### 3. 三大副本事件卡內容配額（禁止省略）
- **《台北 2027：科技圈生存實錄》（`taipei2027.ts`，≥ 60 張）**：`CAREER` ≥ 18、`WEALTH` ≥ 15、`RELATIONSHIP` ≥ 12、`HEALTH` ≥ 8、`BLACK_SWAN` ≥ 5、`KARMA_TRIAL` = 6（涵蓋財帛／官祿／夫妻／僕役／疾厄／通用化忌覺醒，成功將 `awakenKarma: true` 並掉落對應 `AWAKENED` 遺物）。
- **《大明商海：江南第一掌櫃》（`mingMerchant.ts`，25 張）**：鹽引競標、漕運斷航、倭寇劫船、茶樓情報、科舉結交、米價囤積等古風權謀商戰，含 2 張專屬化忌試煉。
- **《霓虹九龍 2099：賽博命理師》（`cyber2099.ts`，25 張）**：腦機介面貸款、巨企資料外洩懸賞、黑市義體改造、地下算命伺服器、失控 AI 交易等賽博龐克事件，含 2 張專屬化忌試煉。

---

## 七、視覺系統、CSS Tokens 與 Web Audio 合成規格

### 1. 雙主題 CSS 變數（`src/styles/tokens.css`）
- **預設深色「星夜鎏金」（`[data-theme="dark"]`）**：
  - `--bg-base: #0b1020`、`--bg-card: #131b31`、`--bg-elevated: #1c2744`、`--border-subtle: rgba(212, 175, 55, 0.22)`
  - `--text-primary: #f1f5f9`、`--text-secondary: #94a3b8`、`--accent-gold: #e5c158`、`--accent-cyan: #38bdf8`、`--accent-emerald: #34d399`、`--accent-rose: #fb7185`
- **淺色「宣紙卷軸」（`[data-theme="light"]`）**：
  - `--bg-base: #f7f4ec`、`--bg-card: #ffffff`、`--bg-elevated: #efeadd`、`--border-subtle: #d6cebd`
  - `--text-primary: #1e293b`、`--text-secondary: #475569`、`--accent-gold: #a16207`、`--accent-cyan: #0369a1`、`--accent-emerald: #047857`、`--accent-rose: #be123c`

### 2. Web Audio 零音檔合成參數（`src/audio/synthSfx.ts`）
使用單例 `AudioContext`（於首次使用者點擊自動 `resume()`，並受靜音開關控制）：
- `playCardFlip()`：60ms 白噪音 buffer 經 `BiquadFilterNode(highpass, 1800Hz)` 快速衰減。
- `playRollTick(step)`：`triangle` 振盪器，頻率 `600 + step * 35` Hz，持續 35ms。
- `playCrit()`：4 音符連續 `sine` 琶音 `523.25 → 659.25 → 783.99 → 1046.50` Hz（間隔 70ms，尾音 350ms）。
- `playFail()`：`sawtooth` 經低通濾波 400Hz，頻率由 `220Hz` 滑降至 `130Hz`（320ms）。
- `playEndingFanfare(rank)`：SSS/S/HIDDEN 播放大七和弦上行；A/B 播放溫暖大三和弦；C 播放小調緩慢下行。

---

## 八、純 Canvas 戰報 PNG 與 `@media print` 規格

### 1. Canvas 戰報 PNG 版面配置（`src/export/reportCanvas.ts`）
- **9:16 限動版（`1080 × 1920`）**：
  - `y: 0..340`：星夜鎏金漸層頂部、副本徽章、大字稱號（`SSS｜破局資本家`）、主星與五行局標籤（**預設絕不印出真實出生年月日**，僅顯示暱稱與主星）。
  - `y: 360..860`：左半繪製五維屬性雷達圖；右半繪製 10 年 `CASH`（金色線）與 `SAN`（青色線）雙折線圖。
  - `y: 890..1480`：自動挑選的 **3 個高光年份轉折卡片**（依 `|deltaCASH| + |deltaREP|*3 + isHighlight` 排序取前 3）＋已收集遺物膠囊列。
  - `y: 1510..1860`：毒舌總評金框卡片 ＋ 底部 `ASTRA ROGUE · 紫微命盤人生副本` 品牌浮水印。
- **16:9 橫版（`1200 × 675`）**：左欄（`x: 0..480`）放稱號、主星徽章、雷達圖與遺物；右欄（`x: 500..1200`）放 10 年資產曲線、3 個高光年份與毒舌總評。
- **強制工具函式**：實作 `wrapCjkText(ctx, text, maxWidth)` 按字元寬度精準換行，確保中文長句絕不溢出畫布。

### 2. `@media print` 編年史列印（`src/styles/print.css`）
- 強制白底 `#ffffff` 與深色文字 `#0f172a`、所有卡片 `opacity: 1 !important`、`break-inside: avoid`、所有章節標題 `break-after: avoid`。
- 監聽 `beforeprint` / `afterprint` 將所有 Chart.js 圖表標籤字色改為 `#1e293b`、長條圖 X 軸固定從 `0` 起算；隱藏所有 `.no-print` 按鈕與互動控制項。

---

## 九、BYOK AI 說書人與資安紅線（`src/ai/storyteller.ts`）

1. **供應商與金鑰安全**：
   - 支援 **Google Gemini API**（預設 `gemini-2.5-flash`）與 **OpenAI 相容／本機 Ollama**（預設 `http://localhost:11434/v1/chat/completions`）。
   - API Key 預設只存 **`sessionStorage`**；僅當使用者主動勾選「於此裝置長期記住金鑰（了解 XSS 風險）」才寫入 `localStorage`。
   - Ollama 模式提供「**測試連線**」鈕與一鍵複製 CORS 設定指令（`OLLAMA_ORIGINS="*"` 或指定本機來源）。
2. **嚴格 JSON 解析與安全夾緊**：
   - 要求 LLM 僅回傳 `{ "tier": "CRIT|SUCCESS|PARTIAL|FAIL", "text": "...", "resourceDelta": { "CASH": 0, "HP": 0, "SAN": 0, "REP": 0 }, "statDelta": {} }`。
   - 前端強制 Clamp：`CASH ∈ [-80, 150]`、`HP ∈ [-30, 25]`、`SAN ∈ [-30, 25]`、`REP ∈ [-20, 25]`、單項屬性 `∈ [-5, 5]`。
   - 逾時（15 秒）、CORS 阻擋或 JSON 解析失敗時，顯示友善 Toast 並無縫降級回本地劇本，絕不卡死遊戲。
3. **XSS 防線**：所有動態文字一律以 `document.createTextNode` 或 `element.textContent` 渲染；`index.html` 加上 CSP meta（允許 `'self'`、`http://localhost:*`、`http://127.0.0.1:*`、`https://generativelanguage.googleapis.com`）。

---

## 十、自動化驗證腳本規格（`scripts/verify.mjs`）

完成開發後必須建立並執行 `node scripts/verify.mjs`（或 `npx tsx scripts/verify.mjs`），所有斷言必須 100% 通過：
1. **命盤邊界斷言**：測試國曆 `1990-07-31 申時`（空宮夫妻／武曲破軍）、農曆 `1989-02-29`（小月）、農曆閏月、早子時（0）與晚子時（12），確認五維皆在 `35..95`、零 `NaN`／`undefined`。
2. **資料完整性斷言**：斷言 `taipei2027.length >= 60`、`mingMerchant.length >= 25`、`cyber2099.length >= 25`、`relics.length === 20`、`endings.length === 16`，且所有事件卡內引用的 `addRelicId` 與 `requiredRelicId` 皆存在於 `relics.ts`。
3. **100 局蒙地卡羅平衡模擬**：自動用 3 種策略（全選選項 0、全選最高風險、隨機選）各跑多局共 100 局，斷言零執行期例外、零 `NaN`，且自然觸發至少 **5 種以上** 不同結局 ID，並在終端機印出結局分布統計表。
4. **編譯與打包檢查**：執行 `npx tsc --noEmit` 與 `npm run build` 皆以 exit code `0` 通過。

---

## 十一、給 OpenCode 本地 AI 的「一次性完整執行總指令」

在專案資料夾啟動 `opencode` 後，直接整段複製貼上以下指令即可：

```markdown
請先完整閱讀本專案根目錄的 `SPEC.md`。你的任務是在本機資料夾中**一次性、端到端完整實作**《星命紀元｜ASTRA ROGUE》，不可分段等待確認、不可偷工減料，嚴禁在任何檔案中使用 `// TODO`、`/* 略 */` 或 `...` 省略內容。

請嚴格按照 `SPEC.md` 第一章至第十章的每一個規格與檔案路徑依序完成建置：
1. 初始化 Vite + Vanilla TypeScript 專案，安裝 `iztro`、`chart.js`（以及執行 TS 驗證腳本所需的 `tsx`），設定 `vite.config.ts` 的 `base: './'` 與嚴格 `tsconfig.json`。
2. 依第三、四、五章實作 `src/types/game.ts`、`src/engine/iztroAdapter.ts`、`src/engine/gameEngine.ts`、`src/engine/storage.ts` 與 `src/data/presets.ts`，確保農曆三欄下拉動態大小月、早晚子時、空宮借星、5 大天賦、生年化忌試煉、流年四化天象與檢定公式 100% 精準。
3. 依第六章完整撰寫所有遊戲內容：
   - `src/data/relics.ts`：完整 20 種遺物（含被動與年度效果）。
   - `src/data/endings.ts`：完整 16 種分級結局（SSS/S/A/B/C/HIDDEN）與優先級條件。
   - `src/data/scenarios/taipei2027.ts`：完整撰寫 **60 張以上**高品質台灣科技圈事件卡（含 6 張化忌試煉、有真實取捨、不重複水字數）。
   - `src/data/scenarios/mingMerchant.ts`：完整撰寫 **25 張**《大明商海》事件卡。
   - `src/data/scenarios/cyber2099.ts`：完整撰寫 **25 張**《霓虹九龍 2099》事件卡。
4. 依第七、八、九章實作：
   - `src/audio/synthSfx.ts`（純 Web Audio API 5 組合成音效＋靜音開關）。
   - `src/export/reportCanvas.ts`（純原生 Canvas 繪製 9:16 與 16:9 戰報 PNG，含 `wrapCjkText` 防溢出、雷達圖、雙折線圖、3 個高光年份，預設嚴格隱藏真實出生年月日）與 `src/export/promptBuilder.ts`。
   - `src/ai/storyteller.ts`（BYOK Gemini 與本機 Ollama、預設 `sessionStorage`、Ollama 測試連線與 CORS 提示、數值安全 Clamp 與錯誤降級）。
   - `src/ui/` 全部介面元件與 `src/styles/` 雙主題（星夜鎏金／宣紙卷軸）、`375px` 行動版單手 HUD、0.6 秒檢定流光動畫、飄字特效、命運圖鑑抽屜、軟刪除 5 秒 Toast 復原與完整 `@media print` 列印樣式；全站動態字串一律用 `textContent` 防 XSS。
5. 依第十章建立並執行 `scripts/verify.mjs`，跑通全部命盤邊界斷言、110+ 張卡池與遺物參照完整性檢查、以及 100 局模擬平衡測試；若發現任何數值失衡、斷鏈或錯誤，請自行修正直到 100% 通過。
6. 執行 `npx tsc --noEmit` 與 `npm run build` 確認零錯誤打包成功。最後請向我彙整：建立的完整檔案清單、`verify.mjs` 100 局結局分布跑分結果，以及本機 `npm run dev` 啟動方式。
```