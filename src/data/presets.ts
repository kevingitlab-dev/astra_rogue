import type { PlayerBirthInput, ScenarioId } from '../types/game';

export interface PresetCharacter {
  id: string;
  name: string;
  epithet: string;
  description: string;
  scenarioId: ScenarioId;
  input: PlayerBirthInput;
}

/** 三組預設命盤：武曲破軍（破局先鋒）、紫微貪狼（秩序／魅惑）、空宮借星（鏡像適應）。 */
export const PRESET_CHARACTERS: PresetCharacter[] = [
  {
    id: 'preset-wuqu-pojun',
    name: '武破開疆者',
    epithet: '武曲破軍・破局先鋒',
    description: '殺伐果斷、敢在無人處下重注的開拓型命盤。適合豪賭路線與硬剛型抉擇。',
    scenarioId: 'taipei-2027',
    input: {
      nickname: '武破開疆者',
      gender: 'male',
      calendarType: 'solar',
      year: 1990,
      month: 7,
      day: 31,
      isLeapMonth: false,
      timeIndex: 8
    }
  },
  {
    id: 'preset-ziwei-tanlang',
    name: '紫貪破浪客',
    epithet: '紫微貪狼・帝星桃花',
    description: '天生領袖氣場配上野性魅力，談判桌上的鯊魚。適合人情與巧思路線。',
    scenarioId: 'taipei-2027',
    input: {
      nickname: '紫貪破浪客',
      gender: 'female',
      calendarType: 'solar',
      year: 1988,
      month: 3,
      day: 15,
      isLeapMonth: false,
      timeIndex: 6
    }
  },
  {
    id: 'preset-empty-life',
    name: '空宮借星人',
    epithet: '命宮無主星・鏡像適應',
    description: '命宮空無一物，向遷移宮借星而活。越低谷越神準的逆襲模板。',
    scenarioId: 'taipei-2027',
    input: {
      nickname: '空宮借星人',
      gender: 'male',
      calendarType: 'lunar',
      year: 1992,
      month: 8,
      day: 18,
      isLeapMonth: false,
      timeIndex: 12
    }
  }
];

/** 隨機命盤：產生一組隨機生辰（供「隨機命盤」按鈕使用）。 */
export function randomBirthInput(): PlayerBirthInput {
  const nicknames = ['無名氏', '旅人', '觀星者', '夜航員', '拾荒者', '候鳥', '轉運使'];
  const year = 1965 + Math.floor(Math.random() * 45); // 1965-2009
  const month = 1 + Math.floor(Math.random() * 12);
  const day = 1 + Math.floor(Math.random() * 28);
  return {
    nickname: nicknames[Math.floor(Math.random() * nicknames.length)],
    gender: Math.random() < 0.5 ? 'male' : 'female',
    calendarType: 'solar',
    year,
    month,
    day,
    isLeapMonth: false,
    timeIndex: Math.floor(Math.random() * 13)
  };
}
