import type { Relic } from '../types/game';

/** 完整 20 種遺物（依 SPEC 第六章第 1 節）。 */
export const RELICS: Relic[] = [
  {
    id: 'emergency-fund',
    name: '緊急備用金帳戶',
    icon: '🏦',
    rarity: 'COMMON',
    description: '年度心智 +3；單次負向資金減傷 15%。',
    annualEffects: { SAN: 3 },
    specialTag: 'CASH_SHIELD'
  },
  {
    id: 'ergonomic-chair',
    name: '人體工學神椅',
    icon: '🪑',
    rarity: 'COMMON',
    description: '年度健康 +5；意志 +4。',
    annualEffects: { HP: 5 },
    statBonuses: { WIL: 4 }
  },
  {
    id: 'coffee-pass',
    name: '巷口手沖月票',
    icon: '☕',
    rarity: 'COMMON',
    description: '年度心智 +5。',
    annualEffects: { SAN: 5 }
  },
  {
    id: 'side-project-saas',
    name: '睡後收入小工具',
    icon: '💻',
    rarity: 'RARE',
    description: '年度資金 +25；財經 +6。',
    annualEffects: { CASH: 25 },
    statBonuses: { FIN: 6 }
  },
  {
    id: 'headhunter-vip',
    name: '神秘獵頭私訊',
    icon: '🃏',
    rarity: 'RARE',
    description: '社交 +8；解鎖外商高薪隱藏選項。',
    statBonuses: { SOC: 8 }
  },
  {
    id: 'reliable-deputy',
    name: '靠譜神隊友',
    icon: '🤝',
    rarity: 'RARE',
    description: '決斷 +6、社交 +6；年度健康 +4。',
    statBonuses: { DEC: 6, SOC: 6 },
    annualEffects: { HP: 4 }
  },
  {
    id: 'iron-contract',
    name: '魔鬼細節合約範本',
    icon: '📜',
    rarity: 'RARE',
    description: '財經 +8；免疫合夥與財務陷阱類翻車。',
    statBonuses: { FIN: 8 },
    specialTag: 'IMMUNE_BETRAYAL'
  },
  {
    id: 'sleep-tracker',
    name: '深度睡眠手環',
    icon: '⌚',
    rarity: 'COMMON',
    description: '年度健康 +6、心智 +4。',
    annualEffects: { HP: 6, SAN: 4 }
  },
  {
    id: 'viral-post',
    name: '萬讚爆紅長文',
    icon: '🔥',
    rarity: 'RARE',
    description: '獲得時聲望 +12；社交 +7。',
    statBonuses: { SOC: 7 }
  },
  {
    id: 'etf-snowball',
    name: '複利高股息雪球',
    icon: '📈',
    rarity: 'EPIC',
    description: '每年年初依目前正數資金 × 8% 滾動生息（上限 +80）。'
  },
  {
    id: 'mentor-blessing',
    name: '業界大老背書',
    icon: '🎖️',
    rarity: 'EPIC',
    description: '聲望獲得倍率 +25%；社交 +10。',
    statBonuses: { SOC: 10 }
  },
  {
    id: 'golden-parachute',
    name: '黃金降落傘條款',
    icon: '🪂',
    rarity: 'EPIC',
    description: '遭遇裁員／併購類事件時改獲補償 +80 並心智 +5。'
  },
  {
    id: 'thick-skin',
    name: '黑粉免疫體質',
    icon: '🛡️',
    rarity: 'RARE',
    description: '意志 +10；負向心智減傷 30%。',
    statBonuses: { WIL: 10 },
    specialTag: 'SAN_RECOVERY'
  },
  {
    id: 'fortune-compass',
    name: '天機星盤羅盤',
    icon: '🧭',
    rarity: 'EPIC',
    description: '氣運 +12；每局額外 +2 次重抽天機。',
    statBonuses: { LUK: 12 },
    specialTag: 'EXTRA_REROLL'
  },
  {
    id: 'focus-headphones',
    name: '主動降噪耳機',
    icon: '🎧',
    rarity: 'COMMON',
    description: '意志 +6；決斷 +4。',
    statBonuses: { WIL: 6, DEC: 4 }
  },
  {
    id: 'angel-share',
    name: '新創早期天使股',
    icon: '🚀',
    rarity: 'EPIC',
    description: '財經 +8、氣運 +8；大成功機率 +8%。',
    statBonuses: { FIN: 8, LUK: 8 },
    specialTag: 'CRIT_BOOST'
  },
  {
    id: 'health-coach',
    name: '私人肌力教練',
    icon: '🏋️',
    rarity: 'RARE',
    description: '年度健康 +8；意志 +5。',
    annualEffects: { HP: 8 },
    statBonuses: { WIL: 5 }
  },
  {
    id: 'karma-eye',
    name: '【覺醒】識人慧眼',
    icon: '👁️',
    rarity: 'AWAKENED',
    description: '化忌覺醒專屬：社交 +12、意志 +10；免疫合夥與財務背叛；化忌覺醒共鳴。',
    statBonuses: { SOC: 12, WIL: 10 },
    specialTag: 'IMMUNE_BETRAYAL'
  },
  {
    id: 'karma-vault',
    name: '【覺醒】定海金庫',
    icon: '🏛️',
    rarity: 'AWAKENED',
    description: '化忌覺醒專屬：財經 +15、決斷 +8；年度資金 +35；化忌覺醒共鳴。',
    statBonuses: { FIN: 15, DEC: 8 },
    annualEffects: { CASH: 35 },
    specialTag: 'KARMA_AWAKENED'
  },
  {
    id: 'karma-crown',
    name: '【覺醒】破局王冠',
    icon: '👑',
    rarity: 'AWAKENED',
    description: '化忌覺醒專屬：決斷 +15、氣運 +12；大成功機率 +8%；化忌覺醒共鳴。',
    statBonuses: { DEC: 15, LUK: 12 },
    specialTag: 'CRIT_BOOST'
  },
  // ───────── P2 規則改寫型遺物（10 件）＋ 因果鏈專屬覺醒遺物（1 件）─────────
  {
    id: 'pojun-seal',
    name: '破軍孤星印',
    icon: '🪓',
    rarity: 'EPIC',
    isRuleRelic: true,
    description: '選「豪賭」翻車時免扣心智改扣等量聲望，且下一年「豪賭」選項勝率 +15%。'
  },
  {
    id: 'empty-mirror',
    name: '空宮借星鏡',
    icon: '🪞',
    rarity: 'RARE',
    isRuleRelic: true,
    description: '事件對應宮位落在命盤空宮時，改用最高屬性檢定，但取消「勉強達成」。'
  },
  {
    id: 'karma-bond',
    name: '業力債券簿',
    icon: '📕',
    rarity: 'EPIC',
    isRuleRelic: true,
    description: '擲骰前可勾選透支 15 健康鎖定 100% 大成功；觸發後 2 年內必塞入業力反噬事件。'
  },
  {
    id: 'tianliang-talisman',
    name: '天梁護身符',
    icon: '🧿',
    rarity: 'RARE',
    isRuleRelic: true,
    description: '前 2 次翻車改寫為「勉強達成」並保留半數收益；觸發後當年剩餘事件難度 +8%。'
  },
  {
    id: 'tanlang-chip',
    name: '貪狼博弈籌碼',
    icon: '🎲',
    rarity: 'RARE',
    isRuleRelic: true,
    description: '獲得時重抽天機 +1；若重抽後事件難度高於原事件，大成功獎勵變 2 倍。'
  },
  {
    id: 'taiyin-ledger',
    name: '太陰暗帳冊',
    icon: '🌙',
    rarity: 'EPIC',
    isRuleRelic: true,
    description: '損失心智或聲望的 50% 累計為「陰影值」，化忌試煉時轉為勝率加成（上限 +24%）。'
  },
  {
    id: 'tianji-meter',
    name: '天機變數儀',
    icon: '🎛️',
    rarity: 'RARE',
    isRuleRelic: true,
    description: '提供「盲測擲骰」開關（只看吉凶燈號隱藏勝率），開啟時大成功門檻放寬 +12%。'
  },
  {
    id: 'ziwei-edict',
    name: '紫微敕令璽',
    icon: '💮',
    rarity: 'EPIC',
    isRuleRelic: true,
    description: '流年開場可將流年化忌轉移至最高屬性宮位扛傷，但該宮位事件翻車懲罰雙倍。'
  },
  {
    id: 'lianzhen-pact',
    name: '廉貞烈火契約',
    icon: '⚡',
    rarity: 'EPIC',
    isRuleRelic: true,
    description: '連勝 2 次後進入連勝狀態（資金與聲望獲取 +40%），但翻車時負面懲罰加倍。'
  },
  {
    id: 'jumen-tongue',
    name: '巨門破局舌',
    icon: '🗣️',
    rarity: 'RARE',
    isRuleRelic: true,
    description: '選「人情」或「巧思」檢定達勉強以上時，額外寫入正面因果旗標解鎖隱藏選項。'
  },
  {
    id: 'broken-abacus',
    name: '【覺醒】斷弦金算盤',
    icon: '🧮',
    rarity: 'AWAKENED',
    description: '財經 +10、決斷 +8；遇人情或債務資金損失時，可耗 6 聲望減半損失並轉為下年財經 +8。',
    statBonuses: { FIN: 10, DEC: 8 },
    specialTag: 'KARMA_AWAKENED'
  }
];

export const RELIC_MAP: ReadonlyMap<string, Relic> = new Map(RELICS.map(r => [r.id, r]));
export const getRelic = (id: string): Relic | undefined => RELIC_MAP.get(id);
