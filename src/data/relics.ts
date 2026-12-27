import type { Relic } from '../types/game';

/** 完整 20 種遺物（依 SPEC 第六章第 1 節）。 */
export const RELICS: Relic[] = [
  {
    id: 'emergency-fund',
    name: '緊急備用金帳戶',
    icon: '🏦',
    rarity: 'COMMON',
    description: '年度 SAN +3；單次負向 CASH 減傷 15%（CASH_SHIELD）。',
    annualEffects: { SAN: 3 },
    specialTag: 'CASH_SHIELD'
  },
  {
    id: 'ergonomic-chair',
    name: '人體工學神椅',
    icon: '🪑',
    rarity: 'COMMON',
    description: '年度 HP +5；WIL +4。',
    annualEffects: { HP: 5 },
    statBonuses: { WIL: 4 }
  },
  {
    id: 'coffee-pass',
    name: '巷口手沖月票',
    icon: '☕',
    rarity: 'COMMON',
    description: '年度 SAN +5。',
    annualEffects: { SAN: 5 }
  },
  {
    id: 'side-project-saas',
    name: '睡後收入小工具',
    icon: '💻',
    rarity: 'RARE',
    description: '年度 CASH +25；FIN +6。',
    annualEffects: { CASH: 25 },
    statBonuses: { FIN: 6 }
  },
  {
    id: 'headhunter-vip',
    name: '神秘獵頭私訊',
    icon: '🃏',
    rarity: 'RARE',
    description: 'SOC +8；解鎖外商高薪隱藏選項。',
    statBonuses: { SOC: 8 }
  },
  {
    id: 'reliable-deputy',
    name: '靠譜神隊友',
    icon: '🤝',
    rarity: 'RARE',
    description: 'DEC +6、SOC +6；年度 HP +4。',
    statBonuses: { DEC: 6, SOC: 6 },
    annualEffects: { HP: 4 }
  },
  {
    id: 'iron-contract',
    name: '魔鬼細節合約範本',
    icon: '📜',
    rarity: 'RARE',
    description: 'FIN +8；免疫合夥與財務陷阱類翻車（IMMUNE_BETRAYAL）。',
    statBonuses: { FIN: 8 },
    specialTag: 'IMMUNE_BETRAYAL'
  },
  {
    id: 'sleep-tracker',
    name: '深度睡眠手環',
    icon: '⌚',
    rarity: 'COMMON',
    description: '年度 HP +6、SAN +4。',
    annualEffects: { HP: 6, SAN: 4 }
  },
  {
    id: 'viral-post',
    name: '萬讚爆紅長文',
    icon: '🔥',
    rarity: 'RARE',
    description: '獲得時 REP +12；SOC +7。',
    statBonuses: { SOC: 7 }
  },
  {
    id: 'etf-snowball',
    name: '複利高股息雪球',
    icon: '📈',
    rarity: 'EPIC',
    description: '每年年初依目前正數 CASH × 8% 滾動生息（上限 +80）。'
  },
  {
    id: 'mentor-blessing',
    name: '業界大老背書',
    icon: '🎖️',
    rarity: 'EPIC',
    description: 'REP 獲得倍率 +25%；SOC +10。',
    statBonuses: { SOC: 10 }
  },
  {
    id: 'golden-parachute',
    name: '黃金降落傘條款',
    icon: '🪂',
    rarity: 'EPIC',
    description: '遭遇裁員／併購類事件時改獲補償 +80 並 SAN +5。'
  },
  {
    id: 'thick-skin',
    name: '黑粉免疫體質',
    icon: '🛡️',
    rarity: 'RARE',
    description: 'WIL +10；負向 SAN 減傷 30%（SAN_RECOVERY）。',
    statBonuses: { WIL: 10 },
    specialTag: 'SAN_RECOVERY'
  },
  {
    id: 'fortune-compass',
    name: '天機星盤羅盤',
    icon: '🧭',
    rarity: 'EPIC',
    description: 'LUK +12；每局額外 +2 次重抽天機（EXTRA_REROLL）。',
    statBonuses: { LUK: 12 },
    specialTag: 'EXTRA_REROLL'
  },
  {
    id: 'focus-headphones',
    name: '主動降噪耳機',
    icon: '🎧',
    rarity: 'COMMON',
    description: 'WIL +6；DEC +4。',
    statBonuses: { WIL: 6, DEC: 4 }
  },
  {
    id: 'angel-share',
    name: '新創早期天使股',
    icon: '🚀',
    rarity: 'EPIC',
    description: 'FIN +8、LUK +8；大成功機率 +8%（CRIT_BOOST）。',
    statBonuses: { FIN: 8, LUK: 8 },
    specialTag: 'CRIT_BOOST'
  },
  {
    id: 'health-coach',
    name: '私人肌力教練',
    icon: '🏋️',
    rarity: 'RARE',
    description: '年度 HP +8；WIL +5。',
    annualEffects: { HP: 8 },
    statBonuses: { WIL: 5 }
  },
  {
    id: 'karma-eye',
    name: '【覺醒】識人慧眼',
    icon: '👁️',
    rarity: 'AWAKENED',
    description: '化忌覺醒專屬：SOC +12、WIL +10；IMMUNE_BETRAYAL＋KARMA_AWAKENED。',
    statBonuses: { SOC: 12, WIL: 10 },
    specialTag: 'IMMUNE_BETRAYAL'
  },
  {
    id: 'karma-vault',
    name: '【覺醒】定海金庫',
    icon: '🏛️',
    rarity: 'AWAKENED',
    description: '化忌覺醒專屬：FIN +15、DEC +8；年度 CASH +35＋KARMA_AWAKENED。',
    statBonuses: { FIN: 15, DEC: 8 },
    annualEffects: { CASH: 35 },
    specialTag: 'KARMA_AWAKENED'
  },
  {
    id: 'karma-crown',
    name: '【覺醒】破局王冠',
    icon: '👑',
    rarity: 'AWAKENED',
    description: '化忌覺醒專屬：DEC +15、LUK +12；CRIT_BOOST＋KARMA_AWAKENED。',
    statBonuses: { DEC: 15, LUK: 12 },
    specialTag: 'CRIT_BOOST'
  }
];

export const RELIC_MAP: ReadonlyMap<string, Relic> = new Map(RELICS.map(r => [r.id, r]));
export const getRelic = (id: string): Relic | undefined => RELIC_MAP.get(id);
