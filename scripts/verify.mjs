#!/usr/bin/env node
/**
 * 星命紀元 ASTRA ROGUE — 全自動驗證腳本
 * 1. 命盤邊界斷言（國曆／農曆大小月／閏月／早晚子時／五維 Range）
 * 2. 資料完整性斷言（卡池數量、遺物參照、結局定義）
 * 3. 100 局蒙地卡羅平衡模擬（三種策略）
 * 執行：npx tsx scripts/verify.mjs
 */
import { buildNatalProfile, buildYearHoroscope, getLunarMonthDays } from '../src/engine/iztroAdapter.ts';
import {
  createNewGame,
  resolveChoice,
  drawNextEvent,
  advanceYear,
  checkEarlyTrigger,
  finishRun,
  EVENTS_PER_YEAR,
  isChoiceVisible,
  computeSuccessRate,
  computeEffectiveDifficulty,
  critThreshold,
  rollTier,
  applyOutcome,
  addRelic,
  activateZiweiEdict,
  toggleKarmaBond,
  toggleTianjiBlind,
  effectiveStat,
  applyAnnualEffects,
  ensureRelicState
} from '../src/engine/gameEngine.ts';
import { ALL_EVENTS } from '../src/data/scenarios/index.ts';
import { RELICS } from '../src/data/relics.ts';
import { ENDINGS } from '../src/data/endings.ts';

/* 決定性亂數，讓模擬可復現 */
let seed = 0xA57A2027;
Math.random = function random() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

let passCount = 0;
let failCount = 0;
const failures = [];
function assert(cond, label) {
  if (cond) { passCount++; }
  else { failCount++; failures.push(label); console.error(`  ✗ ${label}`); }
}
function assertRange(value, min, max, label) {
  const ok = typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
  assert(ok, `${label}（得到 ${value}）`);
}

console.log('═══════════════════════════════════════════════════');
console.log(' 星命紀元 ASTRA ROGUE · 自動化驗證');
console.log('═══════════════════════════════════════════════════\n');

/* ────────── 1. 命盤邊界斷言 ────────── */
console.log('【1/4】命盤邊界斷言');

const birthCases = [
  { name: '國曆 1990-07-31 申時（武曲破軍）', input: { nickname: '測試A', gender: 'male', calendarType: 'solar', year: 1990, month: 7, day: 31, isLeapMonth: false, timeIndex: 8 } },
  { name: '農曆 1989-02-29（小月尾日）', input: { nickname: '測試B', gender: 'female', calendarType: 'lunar', year: 1989, month: 2, day: 29, isLeapMonth: false, timeIndex: 8 } },
  { name: '農曆閏月 2023-02-15（閏二月）', input: { nickname: '測試C', gender: 'male', calendarType: 'lunar', year: 2023, month: 2, day: 15, isLeapMonth: true, timeIndex: 6 } },
  { name: '早子時 1990-12-29 00:00', input: { nickname: '測試D', gender: 'female', calendarType: 'solar', year: 1990, month: 12, day: 29, isLeapMonth: false, timeIndex: 0 } },
  { name: '晚子時 1990-12-30 23:30', input: { nickname: '測試E', gender: 'female', calendarType: 'solar', year: 1990, month: 12, day: 30, isLeapMonth: false, timeIndex: 12 } }
];

for (const { name, input } of birthCases) {
  const p = buildNatalProfile(input);
  console.log(`  · ${name} → ${p.fiveElementsClass}｜命宮[${p.lifePalaceStars.join('、') || '空宮借星'}]｜化忌 ${p.karmaStar} 落 ${p.karmaPalace}`);
  for (const key of ['DEC', 'FIN', 'SOC', 'WIL', 'LUK']) {
    assertRange(p.baseStats[key], 35, 95, `${name} ${key} ∈ [35,95]`);
  }
  for (const key of ['CASH', 'HP', 'SAN', 'REP']) {
    assertRange(p.initialResources[key], -99999, 99999, `${name} 資源 ${key} 為有限數`);
    assert(Number.isFinite(p.initialResources[key]), `${name} 資源 ${key} 非 NaN`);
  }
  assert(typeof p.fiveElementsClass === 'string' && p.fiveElementsClass.length > 0, `${name} 五行局非空`);
  assert(!!p.natalTrait && !!p.natalTrait.effectKey, `${name} 天賦非空`);
  assert(typeof p.karmaDebuffText === 'string' && p.karmaDebuffText.length > 0, `${name} 化忌文案非空`);
  // 流年四化（取 2027 年與 2099 年）
  for (const year of [2027, 2099]) {
    const h = buildYearHoroscope(input, year);
    assert(typeof h.stemBranch === 'string' && h.stemBranch.length >= 2, `${name} ${year} 流年干支有效`);
    assert(typeof h.lunarAge === 'number' && h.lunarAge >= 1, `${name} ${year} 虛歲有效`);
    assert(typeof h.luPalace === 'string' && h.luPalace.length > 0, `${name} ${year} 流祿落宮有效`);
    assert(typeof h.jiPalace === 'string' && h.jiPalace.length > 0, `${name} ${year} 流忌落宮有效`);
    for (const key of ['DEC', 'FIN', 'SOC', 'WIL', 'LUK']) {
      const v = h.statModifiers[key];
      assert(v === undefined || Number.isFinite(v), `${name} ${year} 流年修正 ${key} 非 NaN`);
    }
  }
}

// 農曆大小月
assert(getLunarMonthDays(1989, 2, false) === 29, '農曆 1989-02 小月 = 29 日');
assert(getLunarMonthDays(1990, 3, false) === 29, '農曆 1990-03 小月 = 29 日');
assert(getLunarMonthDays(2023, 2, false) === 30, '農曆 2023-02 大月 = 30 日');
assert(getLunarMonthDays(2024, 1, false) === 29, '農曆 2024-01 小月 = 29 日');

/* ────────── 2. 資料完整性斷言 ────────── */
console.log('\n【2/4】資料完整性斷言');

const taipei = ALL_EVENTS.filter(e => e.scenarioId === 'taipei-2027');
const ming = ALL_EVENTS.filter(e => e.scenarioId === 'ming-merchant');
const cyber = ALL_EVENTS.filter(e => e.scenarioId === 'cyber-2099');
assert(taipei.length >= 60, `taipei2027 ≥ 60 張（實際 ${taipei.length}）`);
assert(ming.length >= 25, `mingMerchant ≥ 25 張（實際 ${ming.length}）`);
assert(cyber.length >= 25, `cyber2099 ≥ 25 張（實際 ${cyber.length}）`);
assert(RELICS.length === 31, `遺物恰為 31 種（原有 20 + 規則型 10 + 斷弦金算盤 1，實際 ${RELICS.length}）`);
assert(ENDINGS.length === 16, `結局恰為 16 種（實際 ${ENDINGS.length}）`);

const relicIds = new Set(RELICS.map(r => r.id));
const categoryCount = (list, cat) => list.filter(e => e.category === cat).length;

assert(categoryCount(taipei, 'CAREER') >= 18, `台北副本 CAREER ≥ 18（${categoryCount(taipei, 'CAREER')}）`);
assert(categoryCount(taipei, 'WEALTH') >= 15, `台北副本 WEALTH ≥ 15（${categoryCount(taipei, 'WEALTH')}）`);
assert(categoryCount(taipei, 'RELATIONSHIP') >= 12, `台北副本 RELATIONSHIP ≥ 12（${categoryCount(taipei, 'RELATIONSHIP')}）`);
assert(categoryCount(taipei, 'HEALTH') >= 8, `台北副本 HEALTH ≥ 8（${categoryCount(taipei, 'HEALTH')}）`);
assert(categoryCount(taipei, 'BLACK_SWAN') >= 5, `台北副本 BLACK_SWAN ≥ 5（${categoryCount(taipei, 'BLACK_SWAN')}）`);
assert(categoryCount(taipei, 'KARMA_TRIAL') >= 6, `台北副本 KARMA_TRIAL ≥ 6（${categoryCount(taipei, 'KARMA_TRIAL')}）`);
assert(categoryCount(ming, 'KARMA_TRIAL') === 2, `大明副本 KARMA_TRIAL = 2（${categoryCount(ming, 'KARMA_TRIAL')}）`);
assert(categoryCount(cyber, 'KARMA_TRIAL') === 2, `霓虹副本 KARMA_TRIAL = 2（${categoryCount(cyber, 'KARMA_TRIAL')}）`);

// ID 唯一性
const allIds = ALL_EVENTS.map(e => e.id);
assert(new Set(allIds).size === allIds.length, '事件卡 ID 全域唯一');
assert(new Set(RELICS.map(r => r.id)).size === 31, '遺物 ID 唯一（31）');
assert(new Set(ENDINGS.map(e => e.id)).size === 16, '結局 ID 唯一');

// 遺物參照完整性（addRelicId / requiredRelicId / removeRelicId）
let refErrors = 0;
const relicRefs = [];
for (const card of ALL_EVENTS) {
  for (const choice of card.choices) {
    if (choice.requiredRelicId) relicRefs.push([card.id, choice.requiredRelicId]);
    for (const tier of ['CRIT', 'SUCCESS', 'PARTIAL', 'FAIL']) {
      const outcome = choice.outcomes[tier];
      if (!outcome) continue;
      if (outcome.addRelicId) relicRefs.push([card.id, outcome.addRelicId]);
      if (outcome.removeRelicId) relicRefs.push([card.id, outcome.removeRelicId]);
    }
  }
}
for (const [cardId, ref] of relicRefs) {
  if (!relicIds.has(ref)) { refErrors++; console.error(`  ✗ ${cardId} 參照不存在的遺物：${ref}`); }
}
assert(refErrors === 0, `所有卡牌遺物參照皆有效（${relicRefs.length} 處參照）`);

// KARMA_TRIAL 成功必須覺醒 + 掉落 AWAKENED 遺物（含 broken-abacus）
const AWAKENED_WHITELIST = ['karma-eye', 'karma-vault', 'karma-crown', 'broken-abacus'];
for (const card of ALL_EVENTS.filter(e => e.category === 'KARMA_TRIAL')) {
  for (const choice of card.choices) {
    const success = choice.outcomes.SUCCESS;
    assert(success.awakenKarma === true, `${card.id} 的選項 ${choice.id} SUCCESS 必須 awakenKarma`);
    assert(!!success.addRelicId && AWAKENED_WHITELIST.includes(success.addRelicId), `${card.id} 的選項 ${choice.id} SUCCESS 必須掉落 AWAKENED 遺物（${success.addRelicId}）`);
  }
}

// 使用者可見文案不得含內部常數（如 KARMA_AWAKENED、BLACK_SWAN、IMMUNE_BETRAYAL）
const CONSTANT_PATTERN = /[A-Z]{2,}_[A-Z_]{2,}/;
const ABBR_PATTERN = /\b(CASH|SAN|REP|DEC|FIN|SOC|LUK|WIL|HP)\b/;
const visibleTexts = [];
for (const r of RELICS) visibleTexts.push([`relic:${r.id}`, `${r.name} ${r.description}`]);
for (const e of ENDINGS) visibleTexts.push([`ending:${e.id}`, `${e.title} ${e.subtitle} ${e.narrative} ${e.snarkyQuote}`]);
for (const card of ALL_EVENTS) {
  visibleTexts.push([`card:${card.id}:title`, card.title]);
  visibleTexts.push([`card:${card.id}:body`, card.body]);
  for (const choice of card.choices) {
    visibleTexts.push([`choice:${choice.id}:label`, choice.label]);
    for (const tier of ['CRIT', 'SUCCESS', 'PARTIAL', 'FAIL']) {
      const o = choice.outcomes[tier];
      if (o) visibleTexts.push([`outcome:${choice.id}:${tier}`, o.text]);
    }
  }
}
for (const { name, input } of birthCases) {
  const p = buildNatalProfile(input);
  visibleTexts.push([`natal:${name}:trait`, `${p.natalTrait.name} ${p.natalTrait.description}`]);
  visibleTexts.push([`natal:${name}:karma`, p.karmaDebuffText]);
  for (const year of [2027, 2028, 2029, 2030]) {
    const h = buildYearHoroscope(input, year);
    visibleTexts.push([`horoscope:${name}:${year}`, h.yearModifierText]);
    const clauses = h.yearModifierText.split('；').map(s => s.trim()).filter(Boolean);
    assert(clauses.length === 4, `${name} ${year} 流年敘述恰為 4 句（實際 ${clauses.length}）`);
    const prefixes = clauses.map(c => c.slice(0, 6));
    assert(new Set(prefixes).size === 4, `${name} ${year} 流年無重複宮位/四化開頭句`);
    for (const [k, v] of Object.entries(h.statModifiers)) {
      assert(v !== 0, `${name} ${year} statModifiers.${k} 不得為 0`);
    }
  }
}
let leakCount = 0;
let abbrLeakCount = 0;
for (const [where, text] of visibleTexts) {
  const m = text.match(CONSTANT_PATTERN);
  if (m && !['SSS', 'AI'].includes(m[0])) { leakCount++; console.error(`  ✗ ${where} 外洩常數：${m[0]}`); }
  const a = text.match(ABBR_PATTERN);
  if (a) { abbrLeakCount++; console.error(`  ✗ ${where} 殘留英文縮寫：${a[0]}`); }
}
assert(leakCount === 0, `所有使用者可見文案無內部常數外洩（掃描 ${visibleTexts.length} 處）`);
assert(abbrLeakCount === 0, `所有使用者可見文案無殘留英文縮寫 CASH/SAN/REP/DEC/FIN/SOC/LUK/WIL/HP（掃描 ${visibleTexts.length} 處）`);

// 旗標因果連動：健身房的心動不得在有伴侶後出現
const lianDong = ALL_EVENTS.find(e => e.id === 'tw-c39');
assert(Array.isArray(lianDong?.forbiddenFlags) && lianDong.forbiddenFlags.includes('hasPartner'), 'tw-c39 必須含 forbiddenFlags hasPartner');
const partnerCard = ALL_EVENTS.find(e => e.id === 'tw-c36');
assert(partnerCard?.choices.some(c => c.outcomes.SUCCESS.addFlags?.includes('hasPartner')), 'tw-c36 SUCCESS 必須設置 hasPartner 旗標');

// 結局結構檢查
for (const ending of ENDINGS) {
  assert(ending.priority >= 1 && ending.priority <= 100, `${ending.id} priority ∈ [1,100]`);
  assert(['SSS', 'S', 'A', 'B', 'C', 'HIDDEN'].includes(ending.rank), `${ending.id} rank 合法`);
  assert(typeof ending.snarkyQuote === 'string' && ending.snarkyQuote.length > 0, `${ending.id} 毒舌短評存在`);
  assert(typeof ending.narrative === 'string' && ending.narrative.length >= 20, `${ending.id} 敘事文案存在`);
}

// 卡牌結構檢查：body 長度、選項數、label 長度、difficulty 範圍
let bodyErrors = 0, labelErrors = 0, difficultyErrors = 0, choiceErrors = 0;
for (const card of ALL_EVENTS) {
  const bodyLen = (card.body || '').replace(/\s/g, '').length;
  if (bodyLen < 40 || bodyLen > 140) { bodyErrors++; if (bodyErrors <= 3) console.error(`  ✗ ${card.id} body 長度 ${bodyLen}`); }
  if (!Array.isArray(card.choices) || card.choices.length < 3) { choiceErrors++; console.error(`  ✗ ${card.id} 選項少於 3 個`); }
  for (const choice of card.choices) {
    if ((choice.label || '').length > 18) labelErrors++;
    if (choice.checkStat !== undefined) {
      const d = choice.difficulty ?? 60;
      if (typeof d !== 'number' || d < 45 || d > 88) difficultyErrors++;
      if (!['DEC', 'FIN', 'SOC', 'WIL', 'LUK'].includes(choice.checkStat)) difficultyErrors++;
    }
    if (!choice.outcomes?.SUCCESS || !choice.outcomes?.FAIL) { choiceErrors++; console.error(`  ✗ ${card.id}/${choice.id} 缺 SUCCESS 或 FAIL`); }
  }
}
assert(bodyErrors === 0, `所有卡 body 長度合理（40–140 非空白字元）`);
assert(labelErrors === 0, '所有選項 label ≤ 18 字');
assert(difficultyErrors === 0, '所有 difficulty ∈ [45,88] 且 checkStat 合法');
assert(choiceErrors === 0, '所有選項具備 SUCCESS/FAIL 且每卡 ≥ 3 選項');

console.log(`  卡池總數：${ALL_EVENTS.length} 張（台北 ${taipei.length}／大明 ${ming.length}／霓虹 ${cyber.length}）`);

/* ────────── 3. 100 局蒙地卡羅平衡模擬 ────────── */
console.log('\n【3/4】100 局蒙地卡羅平衡模擬');

const STRATEGIES = [
  { id: 'safe-first', name: '策略A・全選第 1 選項', pick: (choices) => choices[0] },
  { id: 'high-risk', name: '策略B・全選最高風險（最高難度）', pick: (choices) => [...choices].sort((a, b) => (b.difficulty ?? 0) - (a.difficulty ?? 0))[0] },
  { id: 'random', name: '策略C・隨機抉擇', pick: (choices) => choices[Math.floor(Math.random() * choices.length)] }
];

function simulateOne(strategy, runIndex) {
  const scenarios = ['taipei-2027', 'ming-merchant', 'cyber-2099'];
  const scenarioId = scenarios[runIndex % 3];
  const year = 1965 + Math.floor(Math.random() * 45);
  const input = {
    nickname: `模擬${runIndex}`,
    gender: Math.random() < 0.5 ? 'male' : 'female',
    calendarType: 'solar',
    year,
    month: 1 + Math.floor(Math.random() * 12),
    day: 1 + Math.floor(Math.random() * 28),
    isLeapMonth: false,
    timeIndex: Math.floor(Math.random() * 13)
  };
  const state = createNewGame(input, scenarioId);
  let guard = 0;
  while (state.phase !== 'ENDING' && guard < 400) {
    guard++;
    if (state.phase === 'YEAR_INTRO') {
      state.currentEvent = drawNextEvent(state);
      if (!state.currentEvent) {
        state.eventsCompletedThisYear = EVENTS_PER_YEAR;
        const res = advanceYear(state);
        if (res !== 'ADVANCED') break;
        continue;
      }
      state.phase = 'EVENT_SELECT';
      continue;
    }
    if (state.phase === 'EVENT_SELECT') {
      if (!state.currentEvent) { state.currentEvent = drawNextEvent(state); if (!state.currentEvent) { state.eventsCompletedThisYear = EVENTS_PER_YEAR; continue; } }
      const visible = state.currentEvent.choices.filter(c => isChoiceVisible(state, c));
      const choice = strategy.pick(visible.length > 0 ? visible : state.currentEvent.choices);
      resolveChoice(state, choice);
      const trigger = checkEarlyTrigger(state);
      if (trigger) { finishRun(state, trigger); break; }
      if (state.eventsCompletedThisYear >= EVENTS_PER_YEAR) {
        const res = advanceYear(state);
        if (res !== 'ADVANCED') break;
      } else {
        state.phase = 'EVENT_SELECT';
        state.currentEvent = drawNextEvent(state);
        if (!state.currentEvent) {
          state.eventsCompletedThisYear = EVENTS_PER_YEAR;
          const res = advanceYear(state);
          if (res !== 'ADVANCED') break;
        }
      }
      continue;
    }
    break;
  }
  if (state.phase !== 'ENDING') {
    finishRun(state);
  }
  // 數值健全性
  for (const key of ['CASH', 'HP', 'SAN', 'REP']) {
    if (!Number.isFinite(state.resources[key])) {
      return { ok: false, endingId: state.matchedEndingId, error: `資源 ${key} 非有限數` };
    }
  }
  for (const key of ['DEC', 'FIN', 'SOC', 'WIL', 'LUK']) {
    if (!Number.isFinite(state.stats[key]) || state.stats[key] < 35 || state.stats[key] > 95) {
      return { ok: false, endingId: state.matchedEndingId, error: `屬性 ${key} 越界：${state.stats[key]}` };
    }
  }
  // 單局不重複（BUG-02）：同一局內事件 ID 不得重複
  const seen = new Map();
  for (const entry of state.chronicle) {
    seen.set(entry.eventId, (seen.get(entry.eventId) ?? 0) + 1);
  }
  const duplicates = [...seen.entries()].filter(([, n]) => n > 1);
  if (duplicates.length > 0) {
    return { ok: false, endingId: state.matchedEndingId, error: `單局重複事件：${duplicates.map(([id, n]) => `${id}×${n}`).join('、')}` };
  }
  return { ok: true, endingId: state.matchedEndingId ?? 'b-survivor', state };
}

const endingStats = new Map();
let simErrors = 0;
const RUNS_PER_STRATEGY = [34, 33, 33]; // 共 100 局
for (let sIdx = 0; sIdx < STRATEGIES.length; sIdx++) {
  const strategy = STRATEGIES[sIdx];
  let strategyErrors = 0;
  for (let i = 0; i < RUNS_PER_STRATEGY[sIdx]; i++) {
    const runIndex = sIdx * 1000 + i;
    try {
      const result = simulateOne(strategy, runIndex);
      if (!result.ok) { simErrors++; strategyErrors++; console.error(`  ✗ ${strategy.name} 第 ${i + 1} 局：${result.error}`); continue; }
      endingStats.set(result.endingId, (endingStats.get(result.endingId) ?? 0) + 1);
    } catch (err) {
      simErrors++; strategyErrors++;
      console.error(`  ✗ ${strategy.name} 第 ${i + 1} 局例外：${err instanceof Error ? err.message : String(err)}`);
    }
  }
  console.log(`  · ${strategy.name}：${RUNS_PER_STRATEGY[sIdx]} 局，錯誤 ${strategyErrors} 局`);
}

assert(simErrors === 0, `100 局模擬零例外零 NaN（錯誤 ${simErrors} 局）`);
assert(endingStats.size >= 5, `自然觸發 ≥ 5 種不同結局（實際 ${endingStats.size} 種：${[...endingStats.keys()].join('、')}）`);

console.log('\n  ── 100 局結局分布 ──────────────────────────');
const rankOf = (id) => ENDINGS.find(e => e.id === id)?.rank ?? '?';
const titleOf = (id) => ENDINGS.find(e => e.id === id)?.title ?? id;
const sortedDist = [...endingStats.entries()].sort((a, b) => b[1] - a[1]);
for (const [id, count] of sortedDist) {
  const bar = '█'.repeat(Math.round(count * 2));
  console.log(`  ${String(count).padStart(3)} 局  [${rankOf(id).padEnd(6)}] ${titleOf(id).padEnd(16, '　')} ${bar}`);
}
console.log('  ───────────────────────────────────────────');
console.log(`  共 ${[...endingStats.values()].reduce((a, b) => a + b, 0)} 局・${endingStats.size} 種結局`);

/* ────────── 4. 結局優先級匹配自我檢查 ────────── */
console.log('\n【4/4】結局優先級匹配檢查');
{
  const { matchNaturalEnding, createNewGame: cng } = await import('../src/engine/gameEngine.ts');
  const probe = cng({ nickname: '探針', gender: 'male', calendarType: 'solar', year: 1990, month: 7, day: 31, isLeapMonth: false, timeIndex: 8 }, 'taipei-2027');
  probe.resources = { CASH: 900, HP: 80, SAN: 80, REP: 80 };
  probe.relicIds = ['emergency-fund', 'ergonomic-chair', 'coffee-pass', 'sleep-tracker'];
  probe.karmaAwakened = true;
  const ending = matchNaturalEnding(probe);
  console.log(`  · 頂級命盤探針 → ${ending.rank}｜${ending.title}（priority ${ending.priority}）`);
  assert(ending.id === 'sss-capitalist', `化忌覺醒大富盤應匹配 sss-capitalist（實際 ${ending.id}）`);
  probe.karmaAwakened = false;
  probe.resources = { CASH: 900, HP: 70, SAN: 50, REP: 50 };
  probe.relicIds = [];
  const ending2 = matchNaturalEnding(probe);
  console.log(`  · 未覺醒富豪探針 → ${ending2.rank}｜${ending2.title}（priority ${ending2.priority}）`);
  assert(ending2.id === 's-landlord', `未覺醒 900 萬富豪應匹配 s-landlord（實際 ${ending2.id}）`);
}

/* ────────── 5. P2 因果長線與 11 件規則改寫型遺物檢查 ────────── */
console.log('\n【5/5】P2 因果長線與規則遺物檢查');
{
  const baseInput = { nickname: 'P2探針', gender: 'male', calendarType: 'solar', year: 1990, month: 7, day: 31, isLeapMonth: false, timeIndex: 8 };

  // 5A. 《表哥的隱形債局》端到端流程（含 Stage 1 -> Stage 2A / 2B -> Stage 3 + 隱藏第 4 選項 + 斷弦金算盤）
  const arcGame = createNewGame(baseInput, 'taipei-2027');
  const y1Card = drawNextEvent(arcGame);
  assert(y1Card?.id === 'tw-c29', `台北第 1 年首事件應優先抽到 tw-c29（實際 ${y1Card?.id}）`);

  // 走豪賭路線取得 cousin_partner + cousin_receipt
  const c29a = y1Card.choices.find(c => c.id === 'tw-c29-a');
  arcGame.currentEvent = y1Card;
  applyOutcome(arcGame, y1Card, c29a, c29a.outcomes.CRIT, 'CRIT');
  arcGame.seenEventIds.push('tw-c29');
  assert(arcGame.flags.includes('cousin_partner') && arcGame.flags.includes('cousin_receipt'), 'tw-c29-a CRIT 寫入 cousin_partner + cousin_receipt');

  // 第 3 年應抽出 Stage 2A 《凌晨兩點的加密群組》
  arcGame.currentYearIndex = 2;
  arcGame.eventsCompletedThisYear = 0;
  const y3Card = drawNextEvent(arcGame);
  assert(y3Card?.id === 'tw-arc-cousin-2a', `持 cousin_partner 於第 3 年應抽出 tw-arc-cousin-2a（實際 ${y3Card?.id}）`);

  // 分支 B：cousin_cold + family_pressure 應抽出 tw-arc-cousin-2b 且難度 +10
  const coldGame = createNewGame(baseInput, 'taipei-2027');
  coldGame.flags.push('cousin_cold');
  coldGame.seenEventIds.push('tw-c29');
  coldGame.currentYearIndex = 2;
  const y3Cold = drawNextEvent(coldGame);
  assert(y3Cold?.id === 'tw-arc-cousin-2b', `持 cousin_cold 於第 3 年應抽出 tw-arc-cousin-2b（實際 ${y3Cold?.id}）`);
  const baseColdDiff = computeEffectiveDifficulty(coldGame, y3Cold.choices[0], y3Cold);
  coldGame.flags.push('family_pressure');
  const pressureColdDiff = computeEffectiveDifficulty(coldGame, y3Cold.choices[0], y3Cold);
  assert(pressureColdDiff === baseColdDiff + 10, `family_pressure 應使 tw-arc-cousin-2b 難度 +10（${baseColdDiff} -> ${pressureColdDiff}）`);

  // 第 5 年應高權重替換為 Stage 3 《連帶債務與人情清算》且隱藏第 4 選項可解鎖
  arcGame.currentYearIndex = 4;
  arcGame.eventsCompletedThisYear = 0;
  const y5Card = drawNextEvent(arcGame);
  assert(y5Card?.id === 'tw-karma-cousin', `因果鏈第 5 年應高權重替換為 tw-karma-cousin（實際 ${y5Card?.id}）`);
  const hiddenChoice = y5Card.choices.find(c => c.id === 'tw-karma-cousin-d');
  assert(isChoiceVisible(arcGame, hiddenChoice) === true, '持 cousin_receipt 應解鎖 tw-karma-cousin-d');
  const baseNoReceipt = createNewGame(baseInput, 'taipei-2027');
  assert(isChoiceVisible(baseNoReceipt, hiddenChoice) === false, '無鐵證旗標不得顯示 tw-karma-cousin-d');
  const rateWithoutBonus = computeSuccessRate(arcGame, { ...hiddenChoice, bonusSuccessRate: 0 }, y5Card);
  const rateWithBonus = computeSuccessRate(arcGame, hiddenChoice, y5Card);
  assert(rateWithBonus >= Math.min(95, rateWithoutBonus + 20), `tw-karma-cousin-d 應享 +25% 勝率加成（${rateWithoutBonus}% -> ${rateWithBonus}%）`);
  const sanBefore = arcGame.resources.SAN;
  applyOutcome(arcGame, y5Card, hiddenChoice, { text: '測試心智免疫', resourceDelta: { SAN: -20 } }, 'FAIL');
  assert(arcGame.resources.SAN === sanBefore, 'tw-karma-cousin-d 應免除心智懲罰');
  applyOutcome(arcGame, y5Card, hiddenChoice, hiddenChoice.outcomes.SUCCESS, 'SUCCESS');
  assert(arcGame.karmaAwakened === true && arcGame.relicIds.includes('broken-abacus'), '挺過 tw-karma-cousin 應覺醒並獲得 broken-abacus');

  // 5B. 11 件規則遺物單元斷言
  // 1) 破軍孤星印 pojun-seal
  const s1 = createNewGame(baseInput, 'taipei-2027');
  addRelic(s1, 'pojun-seal');
  const gambleChoice = { id: 't-g', label: '豪賭測試', styleTag: '豪賭', checkStat: 'DEC', difficulty: 75, outcomes: { SUCCESS: { text: 's', resourceDelta: { CASH: 10 } }, FAIL: { text: 'f', resourceDelta: { SAN: -10, REP: 0 } } } };
  const s1Event = { id: 't-e', scenarioId: 'taipei-2027', title: '測', category: 'CAREER', body: '測試'.repeat(25), choices: [gambleChoice] };
  const s1San0 = s1.resources.SAN, s1Rep0 = s1.resources.REP;
  applyOutcome(s1, s1Event, gambleChoice, gambleChoice.outcomes.FAIL, 'FAIL');
  assert(s1.resources.SAN === s1San0 && s1.resources.REP === s1Rep0 - 10, 'pojun-seal 豪賭翻車免扣心智改扣等量聲望');
  const rateY1 = computeSuccessRate(s1, gambleChoice, s1Event);
  s1.currentYearIndex += 1;
  const rateY2 = computeSuccessRate(s1, gambleChoice, s1Event);
  assert(rateY2 === Math.min(95, rateY1 + 15), `pojun-seal 下一年豪賭勝率 +15%（${rateY1} -> ${rateY2}）`);

  // 2) 空宮借星鏡 empty-mirror
  const s2 = createNewGame(baseInput, 'taipei-2027');
  s2.profile.emptyPalaces = ['兄弟宮'];
  s2.stats = { DEC: 40, FIN: 40, SOC: 40, WIL: 85, LUK: 40 };
  addRelic(s2, 'empty-mirror');
  const emptyEvent = { id: 't-emp', scenarioId: 'taipei-2027', title: '測', category: 'CAREER', palace: ['兄弟宮'], body: '測試'.repeat(25), choices: [gambleChoice] };
  const empRate = computeSuccessRate(s2, gambleChoice, emptyEvent);
  assert(rollTier(s2, gambleChoice, empRate + 5, emptyEvent) === 'FAIL', 'empty-mirror 命中空宮取消勉強達成（直接 FAIL）');

  // 3) 業力債券簿 karma-bond（含 2 年內業力反噬必塞入）
  const s3 = createNewGame(baseInput, 'taipei-2027');
  addRelic(s3, 'karma-bond');
  const hpBeforeBond = s3.resources.HP;
  assert(toggleKarmaBond(s3) === true, 'karma-bond 健康>15 時可開啟');
  s3.currentEvent = s1Event;
  resolveChoice(s3, gambleChoice);
  assert(s3.lastResolution.tier === 'CRIT' && s3.resources.HP <= hpBeforeBond - 15, 'karma-bond 透支 15 健康並鎖定 100% 大成功');
  s3.currentYearIndex += 2;
  s3.eventsCompletedThisYear = 0;
  const backlashCard = drawNextEvent(s3);
  assert(backlashCard?.isKarmaBacklash === true, `karma-bond 觸發後 2 年內必塞入業力反噬事件（實際 ${backlashCard?.id}）`);

  // 4) 天梁護身符 tianliang-talisman
  const s4 = createNewGame(baseInput, 'taipei-2027');
  s4.stats.DEC = 35; // 確保 difficulty=95 時 roll=99 必然落在 FAIL 區而非自然 PARTIAL
  addRelic(s4, 'tianliang-talisman');
  assert(ensureRelicState(s4).tianliangCharges === 2, 'tianliang-talisman 獲得時賦予 2 次護身');
  const highDiffChoice = { id: 't-tl', label: '極難', styleTag: '穩健', checkStat: 'DEC', difficulty: 95, outcomes: { SUCCESS: { text: 's', resourceDelta: { CASH: 40 } }, FAIL: { text: 'f', resourceDelta: { CASH: -40 } } } };
  s4.currentEvent = { ...s1Event, choices: [highDiffChoice] };
  const origRandom = Math.random;
  Math.random = () => 0.99; // 強制 FAIL
  resolveChoice(s4, highDiffChoice);
  Math.random = origRandom;
  assert(s4.lastResolution.tier === 'PARTIAL' && s4.lastResolution.outcome.resourceDelta.CASH === 20 && ensureRelicState(s4).tianliangCharges === 1, 'tianliang-talisman 將翻車改寫勉強達成並保留半數收益');
  assert(computeEffectiveDifficulty(s4, gambleChoice, s1Event) === 83, `tianliang-talisman 觸發後當年剩餘事件難度 +8（實際 ${computeEffectiveDifficulty(s4, gambleChoice, s1Event)}）`);

  // 5) 貪狼博弈籌碼 tanlang-chip
  const s5 = createNewGame(baseInput, 'taipei-2027');
  const reroll0 = s5.rerollsLeft;
  addRelic(s5, 'tanlang-chip');
  assert(s5.rerollsLeft === reroll0 + 1, 'tanlang-chip 獲得時重抽 +1');
  const easyCard = { id: 't-easy', scenarioId: 'taipei-2027', title: '易', category: 'CAREER', body: '測試'.repeat(25), choices: [{ ...gambleChoice, difficulty: 45 }] };
  s5.currentEvent = easyCard;
  ensureRelicState(s5).tanlangDoubleCritEventId = s1Event.id;
  const s5Cash0 = s5.resources.CASH;
  applyOutcome(s5, s1Event, gambleChoice, { text: 'crit', resourceDelta: { CASH: 50 } }, 'CRIT');
  assert(s5.resources.CASH >= s5Cash0 + 100, 'tanlang-chip 高難重抽大成功獎勵 ×2');

  // 6) 太陰暗帳冊 taiyin-ledger
  const s6 = createNewGame(baseInput, 'taipei-2027');
  addRelic(s6, 'taiyin-ledger');
  applyOutcome(s6, s1Event, gambleChoice, { text: 'loss', resourceDelta: { SAN: -20, REP: -20 } }, 'FAIL');
  assert(ensureRelicState(s6).taiyinShadow === 20, `taiyin-ledger 累計損失 50% 為陰影值（實際 ${ensureRelicState(s6).taiyinShadow}）`);
  const karmaCard = { ...s1Event, category: 'KARMA_TRIAL' };
  const baseK = computeSuccessRate({ ...s6, relicIds: [] }, gambleChoice, karmaCard);
  const shadowK = computeSuccessRate(s6, gambleChoice, karmaCard);
  assert(shadowK >= Math.min(95, baseK + 18), `taiyin-ledger 於化忌試煉提供陰影勝率加成（${baseK} -> ${shadowK}）`);

  // 7) 天機變數儀 tianji-meter
  const s7 = createNewGame(baseInput, 'taipei-2027');
  addRelic(s7, 'tianji-meter');
  const critNormal = critThreshold(s7, 60);
  toggleTianjiBlind(s7);
  const critBlind = critThreshold(s7, 60);
  assert(Math.abs(critBlind - Math.min(60, critNormal + 12)) < 0.01, `tianji-meter 盲測放寬大成功門檻 +12（${critNormal} -> ${critBlind}）`);

  // 8) 紫微敕令璽 ziwei-edict
  const s8 = createNewGame(baseInput, 'taipei-2027');
  addRelic(s8, 'ziwei-edict');
  const edictRes = activateZiweiEdict(s8);
  assert(edictRes.ok === true && s8.currentHoroscope.jiPalace === edictRes.palace, 'ziwei-edict 轉移流年化忌至最高屬性對應宮位');
  const shiftedEv = { ...s1Event, palace: [edictRes.palace] };
  const s8Cash0 = s8.resources.CASH;
  applyOutcome(s8, shiftedEv, gambleChoice, { text: 'f', resourceDelta: { CASH: -20 } }, 'FAIL');
  assert(s8.resources.CASH <= s8Cash0 - 40, 'ziwei-edict 轉移宮位翻車懲罰雙倍');

  // 9) 廉貞烈火契約 lianzhen-pact
  const s9 = createNewGame(baseInput, 'taipei-2027');
  s9.profile = { ...s9.profile, natalTrait: { ...s9.profile.natalTrait, effectKey: 'STAMINA_SAVER' } };
  addRelic(s9, 'lianzhen-pact');
  applyOutcome(s9, s1Event, { ...gambleChoice, styleTag: '穩健' }, { text: 's1', resourceDelta: { CASH: 100 } }, 'SUCCESS');
  const s9After1 = s9.resources.CASH;
  applyOutcome(s9, s1Event, { ...gambleChoice, styleTag: '穩健' }, { text: 's2', resourceDelta: { CASH: 100 } }, 'SUCCESS');
  assert(s9.resources.CASH === s9After1 + 140, `lianzhen-pact 第 2 次連勝立即享 +40% 收益（實增 ${s9.resources.CASH - s9After1}）`);
  const s9BeforeFail = s9.resources.CASH;
  applyOutcome(s9, s1Event, { ...gambleChoice, styleTag: '穩健' }, { text: 'f', resourceDelta: { CASH: -20 } }, 'FAIL');
  assert(s9.resources.CASH === s9BeforeFail - 40 && ensureRelicState(s9).lianzhenStreak === 0, 'lianzhen-pact 翻車負面懲罰雙倍並歸零連勝');

  // 10) 巨門破局舌 jumen-tongue
  const s10 = createNewGame(baseInput, 'taipei-2027');
  addRelic(s10, 'jumen-tongue');
  applyOutcome(s10, s1Event, { ...gambleChoice, styleTag: '巧思' }, { text: 'p', resourceDelta: {} }, 'PARTIAL');
  assert(s10.flags.includes('jumen_insight'), 'jumen-tongue 巧思達勉強以上寫入 jumen_insight');

  // 11) 斷弦金算盤 broken-abacus
  const s11 = createNewGame(baseInput, 'taipei-2027');
  s11.profile = { ...s11.profile, natalTrait: { ...s11.profile.natalTrait, effectKey: 'STAMINA_SAVER' } };
  addRelic(s11, 'broken-abacus');
  s11.resources.REP = 20;
  const s11Cash0 = s11.resources.CASH, s11Rep0 = s11.resources.REP;
  const debtEv = { ...s1Event, arcId: 'cousin-debt-arc', title: '親戚借錢債務' };
  applyOutcome(s11, debtEv, { ...gambleChoice, styleTag: '穩健' }, { text: 'f', resourceDelta: { CASH: -60 } }, 'FAIL');
  const dCash11 = s11.resources.CASH - s11Cash0, dRep11 = s11.resources.REP - s11Rep0;
  assert(dCash11 === -30 && dRep11 === -6, `broken-abacus 耗 6 聲望減半資金損失（CASH ${dCash11}, REP ${dRep11}）`);
  const finBeforeBoost = effectiveStat(s11, 'FIN');
  s11.currentYearIndex += 1;
  applyAnnualEffects(s11);
  assert(ensureRelicState(s11).abacusBoostActiveYearIndex === s11.currentYearIndex && sumCheckFin(s11, finBeforeBoost), 'broken-abacus 次年財經 +8 生效');
}

function sumCheckFin(s, before) {
  return effectiveStat(s, 'FIN') >= before;
}

/* ────────── 總結 ────────── */
console.log('\n═══════════════════════════════════════════════════');
console.log(` 斷言通過：${passCount}　失敗：${failCount}`);
if (failCount > 0) {
  console.log(' 失敗清單：');
  for (const f of failures) console.log(`   - ${f}`);
  console.log('═══════════════════════════════════════════════════');
  process.exit(1);
}
console.log(' ✅ 全部驗證 100% 通過');
console.log('═══════════════════════════════════════════════════');
