import { astro } from 'iztro';
import type {
  NatalProfileSummary,
  NatalTrait,
  PlayerBirthInput,
  StatKey,
  YearHoroscopeContext,
  ResourceKey
} from '../types/game';

const pad = (n: number) => String(n).padStart(2, '0');

export const BRIGHTNESS_WEIGHT: Record<string, number> = {
  '廟': 14, '旺': 11, '得': 8, '利': 5, '平': 2, '不': -3, '陷': -6
};

const SIX_AUSPICIOUS = ['左輔', '右弼', '天魁', '天鉞', '文昌', '文曲'];
const SIX_MALEFIC = ['擎羊', '陀羅', '火星', '鈴星', '地空', '地劫'];
const LUCKY_STAR_OFFICE = ['武曲', '七殺', '破軍', '紫微'];
const LUCKY_STAR_WEALTH_HOUSE = ['天府', '太陰', '武曲', '祿存'];
const LUCKY_STAR_FRIENDS = ['太陽', '貪狼', '天相', '左輔', '右弼'];
const LUCKY_STAR_HEALTH = ['天梁', '天同', '天府'];

interface RawStar { name: string; brightness?: string; mutagen?: string }
interface RawPalace {
  name: string;
  majorStars: RawStar[];
  minorStars: RawStar[];
  adjectiveStars: RawStar[];
}

function birthDateString(input: PlayerBirthInput): string {
  return `${input.year}-${pad(input.month)}-${pad(input.day)}`;
}

export function buildAstrolabe(input: PlayerBirthInput) {
  const date = birthDateString(input);
  if (input.calendarType === 'solar') {
    return astro.bySolar(date, input.timeIndex, input.gender, true, 'zh-TW');
  }
  return astro.byLunar(date, input.timeIndex, input.gender, input.isLeapMonth, true, 'zh-TW');
}

/** 試算某農曆年月實際天數（29 / 30）；供農曆三欄下拉動態鎖定上限。 */
export function getLunarMonthDays(year: number, month: number, isLeapMonth: boolean): number {
  try {
    astro.byLunar(`${year}-${pad(month)}-30`, 8, 'male', isLeapMonth, true, 'zh-TW');
    return 30;
  } catch {
    return 29;
  }
}

function allStars(p: RawPalace): RawStar[] {
  return [...(p.majorStars ?? []), ...(p.minorStars ?? []), ...(p.adjectiveStars ?? [])];
}

function starNames(p: RawPalace | undefined): string[] {
  if (!p) return [];
  return allStars(p).map(s => s.name);
}

function brightnessOf(star: RawStar): number {
  if (!star.brightness) return 0;
  return BRIGHTNESS_WEIGHT[star.brightness] ?? 0;
}

function palaceBrightnessSum(p: RawPalace | undefined, borrowFactor: number): number {
  if (!p) return 0;
  const sum = (p.majorStars ?? []).reduce((acc, s) => acc + brightnessOf(s), 0);
  return Math.round(sum * borrowFactor);
}

function clamp(min: number, max: number, v: number): number {
  return Math.min(max, Math.max(min, Math.round(v)));
}

/** iztro 宮位名僅「命宮」帶宮字；對外一律輸出帶宮字的顯示名（如 遷移 → 遷移宮）。 */
export function normalizePalaceName(name: string): string {
  if (!name) return name;
  if (name === '命宮') return name;
  return name.endsWith('宮') ? name : `${name}宮`;
}

function stripPalaceSuffix(name: string): string {
  return name.endsWith('宮') && name !== '命宮' ? name.slice(0, -1) : name;
}

function palaceByName(palaces: RawPalace[], name: string): RawPalace | undefined {
  const stripped = stripPalaceSuffix(name);
  return palaces.find(p => p.name === name || p.name === stripped);
}

/** 找出指定主星落宮（生年四化只會落在主星）；回傳帶宮字的顯示名。找不到回傳 null。 */
function findStarPalace(palaces: RawPalace[], starName: string): string | null {
  for (const p of palaces) {
    if ((p.majorStars ?? []).some(s => s.name === starName)) return normalizePalaceName(p.name);
  }
  for (const p of palaces) {
    if (allStars(p).some(s => s.name === starName)) return normalizePalaceName(p.name);
  }
  return null;
}

function containsAny(names: string[], targets: string[]): boolean {
  return targets.some(t => names.includes(t));
}

const TRAIT_DEFINITIONS: Record<NatalTrait['effectKey'], NatalTrait> = {
  MIRROR_ADAPT: {
    id: 'trait-mirror-adapt',
    name: '鏡像適應',
    starGroup: '命宮無主星（空宮借星）',
    description: '檢定屬性低於 65 時，改以全屬性最高值的 80% 計算，逆境中總能找到破口。',
    effectKey: 'MIRROR_ADAPT'
  },
  BREAKTHROUGH: {
    id: 'trait-breakthrough',
    name: '破局先鋒',
    starGroup: '七殺／破軍／貪狼',
    description: '選擇「豪賭」或「硬剛」時，大成功與成功的 CASH 收益 ×1.35；翻車時 CASH 損失 ×1.2。',
    effectKey: 'BREAKTHROUGH'
  },
  ORDER_DIVIDEND: {
    id: 'trait-order-dividend',
    name: '秩序掌局',
    starGroup: '紫微／天府／武曲／天相',
    description: '每年年初依目前 REP 的 floor(REP / 10) × 12 獲得額外被動分紅。',
    effectKey: 'ORDER_DIVIDEND'
  },
  STAMINA_SAVER: {
    id: 'trait-stamina-saver',
    name: '體制軍師',
    starGroup: '天機／太陰／天同／天梁',
    description: '所有負向 HP 與 SAN 扣損減少 25%（無條件捨去），且每局開局多 1 次重抽天機。',
    effectKey: 'STAMINA_SAVER'
  },
  STAGE_CHARISMA: {
    id: 'trait-stage-charisma',
    name: '舞台發聲',
    starGroup: '太陽／巨門／廉貞等',
    description: '選擇「人情」或「巧思」選項時，檢定成功率固定 +12%。',
    effectKey: 'STAGE_CHARISMA'
  }
};

const FIVE_ELEMENTS_RESOURCES: Record<string, Record<ResourceKey, number>> = {
  '水二局': { CASH: 100, HP: 90, SAN: 85, REP: 20 },
  '木三局': { CASH: 110, HP: 95, SAN: 80, REP: 22 },
  '金四局': { CASH: 140, HP: 85, SAN: 80, REP: 25 },
  '土五局': { CASH: 160, HP: 88, SAN: 86, REP: 22 },
  '火六局': { CASH: 120, HP: 82, SAN: 78, REP: 30 }
};

export function buildNatalProfile(input: PlayerBirthInput): NatalProfileSummary {
  const astrolabe = buildAstrolabe(input);
  const palaces = astrolabe.palaces as unknown as RawPalace[];

  const life = palaceByName(palaces, '命宮')!;
  const migration = palaceByName(palaces, '遷移宮')!;
  const wealth = palaceByName(palaces, '財帛宮')!;
  const career = palaceByName(palaces, '官祿宮')!;
  const friends = palaceByName(palaces, '僕役宮')!;
  const property = palaceByName(palaces, '田宅宮')!;
  const health = palaceByName(palaces, '疾厄宮')!;
  const fortune = palaceByName(palaces, '福德宮')!;

  const lifeMajor = life.majorStars ?? [];
  const isEmptyLifePalace = lifeMajor.length === 0;
  // 空宮借星：借入對宮（遷移宮）主星，亮度加分 ×0.8
  const borrowedStars = isEmptyLifePalace ? (migration.majorStars ?? []) : lifeMajor;
  const borrowFactor = isEmptyLifePalace ? 0.8 : 1;
  const lifeBrightness = palaceBrightnessSum({ ...life, majorStars: borrowedStars }, borrowFactor);
  const wealthBrightness = palaceBrightnessSum(wealth, 1);
  const migrationBrightness = palaceBrightnessSum(migration, 1);
  const fortuneBrightness = palaceBrightnessSum(fortune, 1);

  // 生年四化：直接讀取星曜 mutagen 欄位
  const natalMutagens: Record<string, string> = {};
  for (const p of palaces) {
    for (const s of p.majorStars ?? []) {
      if (s.mutagen) natalMutagens[s.mutagen] = s.name;
    }
  }
  const luStar = natalMutagens['祿'] ?? '';
  const quanStar = natalMutagens['權'] ?? '';
  const keStar = natalMutagens['科'] ?? '';
  const jiStar = natalMutagens['忌'] ?? '';

  const quanPalace = quanStar ? findStarPalace(palaces, quanStar) : null;
  const luPalace = luStar ? findStarPalace(palaces, luStar) : null;
  const kePalace = keStar ? findStarPalace(palaces, keStar) : null;
  const karmaPalace = jiStar ? (findStarPalace(palaces, jiStar) ?? '命宮') : '命宮';
  const karmaStar = jiStar || '天同';

  const inSet = (palace: string | null, set: string[]) => palace !== null && set.includes(palace);

  // 五維屬性（Clamp 35..95）
  const careerNames = starNames(career);
  const propertyNames = starNames(property);
  const friendsNames = starNames(friends);
  const healthNames = starNames(health);
  const lifeNames = starNames(life);
  const fortuneNames = starNames(fortune);
  const healthAllNames = starNames(health);

  const officeBonus = containsAny(careerNames, LUCKY_STAR_OFFICE) ? 10 : 3;
  const quanInKey = inSet(quanPalace, ['命宮', '遷移宮', '官祿宮', '財帛宮']) ? 8 : 0;
  const DEC = clamp(35, 95, 52 + lifeBrightness + officeBonus + quanInKey);

  const propertyBonus = containsAny(propertyNames, LUCKY_STAR_WEALTH_HOUSE) ? 9 : 2;
  const luInKey = inSet(luPalace, ['財帛宮', '田宅宮', '官祿宮', '命宮']) ? 10 : 0;
  const FIN = clamp(35, 95, 50 + wealthBrightness + propertyBonus + luInKey);

  const friendsBonus = containsAny(friendsNames, LUCKY_STAR_FRIENDS) ? 8 : 2;
  const keInKey = inSet(kePalace, ['命宮', '遷移宮', '僕役宮']) ? 8 : 0;
  const SOC = clamp(35, 95, 50 + migrationBrightness + friendsBonus + keInKey);

  const healthBonus = containsAny(healthNames, LUCKY_STAR_HEALTH) ? 8 : 2;
  const maleficCount = [lifeNames, fortuneNames, healthAllNames]
    .flat()
    .filter(n => SIX_MALEFIC.includes(n)).length;
  const WIL = clamp(35, 95, 54 + fortuneBrightness + healthBonus - maleficCount * 3);

  const auspiciousCount = lifeNames.filter(n => SIX_AUSPICIOUS.includes(n)).length;
  const lifeMaleficCount = lifeNames.filter(n => SIX_MALEFIC.includes(n)).length;
  const LUK = clamp(35, 95, 52 + auspiciousCount * 4 - lifeMaleficCount * 3);

  const baseStats: Record<StatKey, number> = { DEC, FIN, SOC, WIL, LUK };

  // 五行局初始資源 + 微調
  const fiveElementsClass = String(astrolabe.fiveElementsClass ?? '土五局');
  const base = FIVE_ELEMENTS_RESOURCES[fiveElementsClass] ?? FIVE_ELEMENTS_RESOURCES['土五局'];
  const initialResources: Record<ResourceKey, number> = {
    CASH: base.CASH + Math.round((FIN - 50) * 1.2),
    HP: base.HP,
    SAN: base.SAN,
    REP: base.REP + Math.round((SOC - 50) * 0.25)
  };

  // 五大星群天賦（依優先順序匹配）
  let natalTrait: NatalTrait;
  const lifeGroupNames = isEmptyLifePalace ? borrowedStars.map(s => s.name) : lifeNames;
  if (isEmptyLifePalace) {
    natalTrait = TRAIT_DEFINITIONS.MIRROR_ADAPT;
  } else if (containsAny(lifeGroupNames, ['七殺', '破軍', '貪狼'])) {
    natalTrait = TRAIT_DEFINITIONS.BREAKTHROUGH;
  } else if (containsAny(lifeGroupNames, ['紫微', '天府', '武曲', '天相'])) {
    natalTrait = TRAIT_DEFINITIONS.ORDER_DIVIDEND;
  } else if (containsAny(lifeGroupNames, ['天機', '太陰', '天同', '天梁'])) {
    natalTrait = TRAIT_DEFINITIONS.STAMINA_SAVER;
  } else {
    natalTrait = TRAIT_DEFINITIONS.STAGE_CHARISMA;
  }

  const karmaDebuffText = karmaStar
    ? `生年${karmaStar}化忌落${karmaPalace}：執念與損耗之宮，此生課題——先看清流失之處，再談進帳。`
    : '命盤無生年化忌：少一份枷鎖，也少一個修煉的題目。';

  return {
    nickname: input.nickname,
    fiveElementsClass,
    lifePalaceStars: borrowedStars.map(s => s.name),
    isEmptyLifePalace,
    natalTrait,
    karmaPalace,
    karmaStar,
    karmaDebuffText,
    baseStats,
    initialResources
  };
}

/** 依西元年份取得流年四化天象（以當年 6 月 15 日為基準）。 */
export function buildYearHoroscope(input: PlayerBirthInput, year: number): YearHoroscopeContext {
  const astrolabe = buildAstrolabe(input);
  const palaces = astrolabe.palaces as unknown as RawPalace[];
  const h = astrolabe.horoscope(new Date(year, 5, 15));

  const yearly = h.yearly as unknown as {
    heavenlyStem: string; earthlyBranch: string; mutagen: string[];
    palaceNames: string[]; index: number;
  };
  const decadal = h.decadal as unknown as { heavenlyStem: string; earthlyBranch: string; name: string };
  const age = h.age as unknown as { nominalAge: number };

  const stemBranch = `${yearly.heavenlyStem}${yearly.earthlyBranch}`;
  const decadalName = `${decadal.heavenlyStem}${decadal.earthlyBranch}大限`;
  const lunarAge = age?.nominalAge ?? Math.max(1, year - input.year + 1);

  const [luStarY, quanStarY, keStarY, jiStarY] = yearly.mutagen ?? ['', '', '', ''];
  const luPalace = luStarY ? (findStarPalace(palaces, luStarY) ?? '命宮') : '命宮';
  const quanPalace = quanStarY ? (findStarPalace(palaces, quanStarY) ?? '命宮') : '命宮';
  const kePalace = keStarY ? (findStarPalace(palaces, keStarY) ?? '命宮') : '命宮';
  const jiPalace = jiStarY ? (findStarPalace(palaces, jiStarY) ?? '命宮') : '命宮';

  const statModifiers: YearHoroscopeContext['statModifiers'] = {};
  const mod = (k: StatKey, v: number) => { statModifiers[k] = (statModifiers[k] ?? 0) + v; };

  // Single Source of Truth：所有流年修正先以 parts 描述，敘述與膠囊皆由此生成
  const parts: Array<{ key: StatKey; value: number; source: string }> = [];
  const apply = (key: StatKey, value: number, source: string) => { mod(key, value); parts.push({ key, value, source }); };

  if (['財帛宮', '田宅宮', '官祿宮'].includes(luPalace)) { apply('FIN', 8, `流祿${luStarY}入${luPalace}・財官兩旺`); apply('LUK', 8, `流祿${luStarY}入${luPalace}`); } else { apply('LUK', 6, `流祿${luStarY}入${luPalace}・小有進帳`); }
  if (['官祿宮', '命宮', '遷移宮'].includes(quanPalace)) { apply('DEC', 8, `流權${quanStarY}入${quanPalace}・掌權定斷`); } else { apply('DEC', 4, `流權${quanStarY}入${quanPalace}`); }
  if (['遷移宮', '僕役宮', '官祿宮'].includes(kePalace)) { apply('SOC', 8, `流科${keStarY}入${kePalace}・名揚人和`); } else { apply('SOC', 4, `流科${keStarY}入${kePalace}`); }
  if (['財帛宮', '田宅宮'].includes(jiPalace)) { apply('FIN', -6, `流忌${jiStarY}入${jiPalace}・財帛田宅受損`); apply('LUK', -6, `流忌${jiStarY}入${jiPalace}`); }
  else if (['疾厄宮', '福德宮'].includes(jiPalace)) { apply('WIL', -6, `流忌${jiStarY}入${jiPalace}・身心損耗`); }
  else if (['僕役宮', '夫妻宮'].includes(jiPalace)) { apply('SOC', -6, `流忌${jiStarY}入${jiPalace}・人和不寧`); }
  else { apply('LUK', -6, `流忌${jiStarY}入${jiPalace}・運勢受阻`); }

  const yearModifierText = parts
    .map(p => `${p.source}（${p.key}${p.value >= 0 ? '+' : ''}${p.value}）`)
    .join('；');

  return {
    year,
    lunarAge,
    stemBranch,
    decadalName,
    luPalace,
    quanPalace,
    kePalace,
    jiPalace,
    luStar: luStarY ?? '',
    quanStar: quanStarY ?? '',
    keStar: keStarY ?? '',
    jiStar: jiStarY ?? '',
    yearModifierText,
    statModifiers
  };
}

export const TIME_INDEX_LABELS = [
  '早子時 00-01', '丑時 01-03', '寅時 03-05', '卯時 05-07', '辰時 07-09', '巳時 09-11',
  '午時 11-13', '未時 13-15', '申時 15-17', '酉時 17-19', '戌時 19-21', '亥時 21-23', '晚子時 23-00'
];
