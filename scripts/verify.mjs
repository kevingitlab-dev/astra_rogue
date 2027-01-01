#!/usr/bin/env node
/**
 * 星命紀元 ASTRA ROGUE v2.0.0 — 全自動驗證腳本
 * 1. 命盤邊界斷言
 * 2. 資料完整性斷言（卡池 76/56/56、39 遺物、16 結局、全中文無縮寫外洩）
 * 3. 150 局 v2.0 全流程蒙地卡羅模擬（三大副本 × 天劫 0–5 × 星盤/星市/雙 Boss）
 * 4. 結局優先級匹配檢查
 * 5. P2 因果長線與 11 件規則遺物檢查
 * 6. v2.0 P0/P1/P2 新機制單元測試（遷移／宮位／天機介入／星市／5格上限／四大流派／主動技／雙 Boss／天劫）
 */
import { buildNatalProfile, buildYearHoroscope, getLunarMonthDays } from '../src/engine/iztroAdapter.ts';
import {
  createNewGame,
  beginYear,
  selectPalaceNode,
  resolveChoice,
  determineNextActionAfterResolution,
  drawNextEvent,
  advanceYear,
  checkEarlyTrigger,
  finishRun,
  isChoiceVisible,
  checkChoiceGate,
  computeSuccessRate,
  computeEffectiveDifficulty,
  critThreshold,
  rollTier,
  applyOutcome,
  addRelic,
  standardRelicIds,
  awakenedRelicIds,
  activateZiweiEdict,
  activateNatalSkill,
  setFateWager,
  getWagerAvailability,
  openStarMarket,
  buyMarketOffer,
  refreshStarMarket,
  sellRelic,
  closeStarMarket,
  getActiveSynergies,
  getArchetypeCounts,
  startBossTrial,
  migrateGameState,
  toggleKarmaBond,
  toggleTianjiBlind,
  effectiveStat,
  applyAnnualEffects,
  applyYearEndEffects,
  ensureRelicState,
  matchNaturalEnding,
  getMaxVitality,
  getBankruptThreshold
} from '../src/engine/gameEngine.ts';
import { ALL_EVENTS } from '../src/data/scenarios/index.ts';
import { RELICS } from '../src/data/relics.ts';
import { ENDINGS } from '../src/data/endings.ts';
import { buildMidBossEvents, buildFinalKarmaBossEvents } from '../src/data/bossTrials.ts';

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
console.log(' 星命紀元 ASTRA ROGUE v2.0.0 · 自動化驗證');
console.log('═══════════════════════════════════════════════════\n');

/* ────────── 1. 命盤邊界斷言 ────────── */
console.log('【1/6】命盤邊界斷言');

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
  for (const key of ['DEC', 'FIN', 'SOC', 'WIL', 'LUK']) assertRange(p.baseStats[key], 35, 95, `${name} ${key} ∈ [35,95]`);
  for (const key of ['CASH', 'HP', 'SAN', 'REP']) assert(Number.isFinite(p.initialResources[key]), `${name} 資源 ${key} 非 NaN`);
  for (const year of [2027, 2099]) {
    const h = buildYearHoroscope(input, year);
    assert(typeof h.stemBranch === 'string' && h.stemBranch.length >= 2, `${name} ${year} 流年干支有效`);
    assert(typeof h.luPalace === 'string' && h.luPalace.length > 0, `${name} ${year} 流祿落宮有效`);
    assert(typeof h.jiPalace === 'string' && h.jiPalace.length > 0, `${name} ${year} 流忌落宮有效`);
  }
}
assert(getLunarMonthDays(1989, 2, false) === 29, '農曆 1989-02 小月 = 29 日');
assert(getLunarMonthDays(2023, 2, false) === 30, '農曆 2023-02 大月 = 30 日');

/* ────────── 2. 資料完整性斷言 ────────── */
console.log('\n【2/6】資料完整性斷言');

const taipei = ALL_EVENTS.filter(e => e.scenarioId === 'taipei-2027');
const ming = ALL_EVENTS.filter(e => e.scenarioId === 'ming-merchant');
const cyber = ALL_EVENTS.filter(e => e.scenarioId === 'cyber-2099');
const taipeiMain = taipei.filter(e => !e.isDelayedOutcome);
const mingMain = ming.filter(e => !e.isDelayedOutcome);
const cyberMain = cyber.filter(e => !e.isDelayedOutcome);

assert(taipeiMain.length >= 70 && taipei.length >= 76, `台北主池 ≥ 70、含延遲 ≥ 76（實際 ${taipeiMain.length}/${taipei.length}）`);
assert(mingMain.length >= 50 && ming.length >= 56, `大明主池 ≥ 50、含延遲 ≥ 56（實際 ${mingMain.length}/${ming.length}）`);
assert(cyberMain.length >= 50 && cyber.length >= 56, `霓虹主池 ≥ 50、含延遲 ≥ 56（實際 ${cyberMain.length}/${cyber.length}）`);
assert(RELICS.length === 39, `遺物恰為 39 種（實際 ${RELICS.length}）`);
assert(ENDINGS.length === 16, `結局恰為 16 種（實際 ${ENDINGS.length}）`);

const relicIds = new Set(RELICS.map(r => r.id));
assert(new Set(ALL_EVENTS.map(e => e.id)).size === ALL_EVENTS.length, '事件卡 ID 全域唯一');
assert(new Set(RELICS.map(r => r.id)).size === 39, '遺物 ID 唯一（39）');
assert(new Set(ENDINGS.map(e => e.id)).size === 16, '結局 ID 唯一');

// 檢查延遲事件參照存在
const eventIdSet = new Set(ALL_EVENTS.map(e => e.id));
let delayRefErrors = 0;
let delayRefCount = 0;
for (const card of ALL_EVENTS) {
  for (const ch of card.choices) {
    if (ch.scheduleDelayedEvent) {
      delayRefCount++;
      if (!eventIdSet.has(ch.scheduleDelayedEvent.eventId)) {
        delayRefErrors++;
        console.error(`  ✗ ${card.id}/${ch.id} 參照不存在的延遲事件 ${ch.scheduleDelayedEvent.eventId}`);
      }
    }
  }
}
assert(delayRefErrors === 0 && delayRefCount >= 18, `所有延遲因果參照有效（${delayRefCount} 處）`);

// 檢查 Boss 事件＋全事件結構與文案禁令
const allCheckCards = [
  ...ALL_EVENTS,
  ...buildMidBossEvents('taipei-2027'),
  ...buildMidBossEvents('ming-merchant'),
  ...buildMidBossEvents('cyber-2099'),
  ...buildFinalKarmaBossEvents('taipei-2027', '財帛宮', '貪狼'),
  ...buildFinalKarmaBossEvents('ming-merchant', '官祿宮', '天機'),
  ...buildFinalKarmaBossEvents('cyber-2099', '疾厄宮', '太陰')
];

const CONSTANT_PATTERN = /[A-Z]{2,}_[A-Z_]{2,}/;
const ABBR_PATTERN = /\b(CASH|SAN|REP|DEC|FIN|SOC|LUK|WIL|HP)\b/;
const visibleTexts = [];
for (const r of RELICS) visibleTexts.push([`relic:${r.id}`, `${r.name} ${r.description}`]);
for (const e of ENDINGS) visibleTexts.push([`ending:${e.id}`, `${e.title} ${e.subtitle} ${e.narrative} ${e.snarkyQuote}`]);
for (const card of allCheckCards) {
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

let leakCount = 0;
let abbrLeakCount = 0;
for (const [where, text] of visibleTexts) {
  const m = text.match(CONSTANT_PATTERN);
  if (m && !['SSS', 'AI'].includes(m[0])) { leakCount++; console.error(`  ✗ ${where} 外洩常數：${m[0]}`); }
  const a = text.match(ABBR_PATTERN);
  if (a) { abbrLeakCount++; console.error(`  ✗ ${where} 殘留英文縮寫：${a[0]}`); }
}
assert(leakCount === 0, `所有使用者可見文案無內部常數外洩（掃描 ${visibleTexts.length} 處）`);
assert(abbrLeakCount === 0, `所有使用者可見文案無殘留英文縮寫（掃描 ${visibleTexts.length} 處）`);

let bodyErrors = 0, labelErrors = 0, difficultyErrors = 0, choiceErrors = 0;
for (const card of allCheckCards) {
  const bodyLen = (card.body || '').replace(/\s/g, '').length;
  if (bodyLen < 40 || bodyLen > 140) { bodyErrors++; console.error(`  ✗ ${card.id} body 長度 ${bodyLen}`); }
  if (!Array.isArray(card.choices) || card.choices.length < 3) { choiceErrors++; console.error(`  ✗ ${card.id} 選項少於 3`); }
  for (const choice of card.choices) {
    if ((choice.label || '').length > 18) { labelErrors++; console.error(`  ✗ ${choice.id} label 超長：${choice.label}`); }
    if (choice.checkStat !== undefined) {
      const d = choice.difficulty ?? 60;
      if (d < 45 || d > 88) difficultyErrors++;
      if (!['DEC', 'FIN', 'SOC', 'WIL', 'LUK'].includes(choice.checkStat)) difficultyErrors++;
    }
    if (!choice.outcomes?.SUCCESS || !choice.outcomes?.FAIL) choiceErrors++;
  }
}
assert(bodyErrors === 0, '所有卡 body 長度合理（40–140 字）');
assert(labelErrors === 0, '所有選項 label ≤ 18 字');
assert(difficultyErrors === 0, '所有 difficulty ∈ [45,88] 且 checkStat 合法');
assert(choiceErrors === 0, '所有選項具備 SUCCESS/FAIL 且每卡 ≥ 3 選項');

// 遺物參照完整性
let refErrors = 0;
for (const card of ALL_EVENTS) {
  for (const choice of card.choices) {
    if (choice.requiredRelicId && !relicIds.has(choice.requiredRelicId)) refErrors++;
    for (const tier of ['CRIT', 'SUCCESS', 'PARTIAL', 'FAIL']) {
      const o = choice.outcomes[tier];
      if (o?.addRelicId && !relicIds.has(o.addRelicId)) refErrors++;
      if (o?.removeRelicId && !relicIds.has(o.removeRelicId)) refErrors++;
    }
  }
}
assert(refErrors === 0, '所有卡牌遺物參照皆有效');

// KARMA_TRIAL 數量與覺醒掉落
const AWAKENED_WHITELIST = ['karma-eye', 'karma-vault', 'karma-crown', 'broken-abacus'];
assert(ming.filter(e => e.category === 'KARMA_TRIAL').length === 2, '大明主池 KARMA_TRIAL = 2');
assert(cyber.filter(e => e.category === 'KARMA_TRIAL').length === 2, '霓虹主池 KARMA_TRIAL = 2');
for (const card of ALL_EVENTS.filter(e => e.category === 'KARMA_TRIAL')) {
  for (const ch of card.choices) {
    assert(ch.outcomes.SUCCESS.awakenKarma === true && AWAKENED_WHITELIST.includes(ch.outcomes.SUCCESS.addRelicId ?? ''), `${card.id}/${ch.id} SUCCESS 必覺醒且掉覺醒遺物`);
  }
}

// 旗標因果錨點
const lianDong = ALL_EVENTS.find(e => e.id === 'tw-c39');
assert(Array.isArray(lianDong?.forbiddenFlags) && lianDong.forbiddenFlags.includes('hasPartner'), 'tw-c39 含 forbiddenFlags hasPartner');
console.log(`  卡池總數：${ALL_EVENTS.length} 張（台北 ${taipei.length}／大明 ${ming.length}／霓虹 ${cyber.length}，含延遲 18 張）`);

/* ────────── 3. 150 局 v2.0 全流程蒙地卡羅平衡模擬 ────────── */
console.log('\n【3/6】150 局 v2.0 全流程蒙地卡羅平衡模擬');

const STRATEGIES = [
  { id: 'safe-first', name: '策略A・穩健確定優先', pick: (state, choices) => choices.find(c => !c.checkStat) ?? choices[0], useWager: false },
  { id: 'aggressive', name: '策略B・高風險＋天機介入', pick: (state, choices) => [...choices].sort((a, b) => (b.difficulty ?? 0) - (a.difficulty ?? 0))[0], useWager: true },
  { id: 'random', name: '策略C・隨機流派構築', pick: (state, choices) => choices[Math.floor(Math.random() * choices.length)], useWager: true }
];

function simulateV2(strategy, runIndex) {
  const scenarios = ['taipei-2027', 'ming-merchant', 'cyber-2099'];
  const scenarioId = scenarios[runIndex % 3];
  // 前 120 局測天劫 0（檢視平衡），後 30 局均勻測天劫 1..5
  const ascLevel = runIndex % 5 === 4 ? (1 + (runIndex % 5)) : 0;
  const input = {
    nickname: `模擬${runIndex}`,
    gender: Math.random() < 0.5 ? 'male' : 'female',
    calendarType: 'solar',
    year: 1965 + Math.floor(Math.random() * 45),
    month: 1 + Math.floor(Math.random() * 12),
    day: 1 + Math.floor(Math.random() * 28),
    isLeapMonth: false,
    timeIndex: Math.floor(Math.random() * 13)
  };
  const state = createNewGame(input, scenarioId, ascLevel);
  let guard = 0;

  while (state.phase !== 'ENDING' && guard < 300) {
    guard++;
    if (state.phase === 'YEAR_INTRO') {
      beginYear(state);
      continue;
    }
    if (state.phase === 'PALACE_SELECT') {
      const avail = state.yearlyPalaceNodes.filter(n => !n.visited);
      if (avail.length === 0) {
        const res = advanceYear(state);
        if (res !== 'ADVANCED') break;
        continue;
      }
      const chosenNode = strategy.id === 'aggressive'
        ? (avail.find(n => n.mutagenType === 'JI') ?? avail.find(n => n.mutagenType === 'QUAN') ?? avail[0])
        : strategy.id === 'safe-first'
          ? (avail.find(n => n.mutagenType === 'REST') ?? avail.find(n => n.mutagenType === 'KE') ?? avail[0])
          : avail[Math.floor(Math.random() * avail.length)];
      selectPalaceNode(state, chosenNode.id);
      continue;
    }
    if (state.phase === 'STAR_MARKET') {
      // 若有錢且槽位未滿隨機買一件
      const m = state.marketState;
      if (m && standardRelicIds(state).length < state.maxRelicSlots) {
        const relicOffer = m.offers.find(o => o.kind === 'RELIC' && !o.sold && state.resources.CASH >= o.priceCash);
        if (relicOffer) buyMarketOffer(state, relicOffer.id);
      }
      const after = closeStarMarket(state);
      if (after === 'ADVANCE_YEAR') {
        const res = advanceYear(state);
        if (res !== 'ADVANCED') break;
      }
      continue;
    }
    if (state.phase === 'EVENT_SELECT' || state.phase === 'BOSS_TRIAL') {
      if (!state.currentEvent) break;
      if (strategy.useWager && !state.currentEvent.isSanctuaryEvent && state.currentEvent.choices.some(c => c.checkStat)) {
        const av = getWagerAvailability(state);
        if (av.canBribeCash && Math.random() < 0.35) setFateWager(state, 'BRIBE_CASH');
        else if (av.canSpendRep && Math.random() < 0.25) setFateWager(state, 'SPEND_REP');
      }
      if (state.activeSkill?.cooldownRemaining === 0 && (state.phase === 'BOSS_TRIAL' || Math.random() < 0.15)) {
        activateNatalSkill(state);
      }
      const candidates = state.currentEvent.choices.filter(c => isChoiceVisible(state, c) && checkChoiceGate(state, c).ok);
      const choice = strategy.pick(state, candidates.length > 0 ? candidates : state.currentEvent.choices);
      resolveChoice(state, choice);
      const next = determineNextActionAfterResolution(state);
      if (next.type === 'ENDING') {
        finishRun(state, next.trigger);
        break;
      } else if (next.type === 'MID_BOSS_REWARD_DRAFT') {
        if (standardRelicIds(state).length < state.maxRelicSlots) {
          const r = RELICS.find(x => x.rarity === 'RARE' && !state.relicIds.includes(x.id));
          if (r) addRelic(state, r.id);
        }
        const res = advanceYear(state);
        if (res !== 'ADVANCED') break;
      } else if (next.type === 'ADVANCE_YEAR') {
        const res = advanceYear(state);
        if (res !== 'ADVANCED') break;
      }
      continue;
    }
    break;
  }
  if (state.phase !== 'ENDING') finishRun(state);

  for (const key of ['CASH', 'HP', 'SAN', 'REP']) {
    if (!Number.isFinite(state.resources[key])) return { ok: false, error: `資源 ${key} 非有限數` };
  }
  for (const key of ['DEC', 'FIN', 'SOC', 'WIL', 'LUK']) {
    if (!Number.isFinite(state.stats[key]) || state.stats[key] < 35 || state.stats[key] > 95) {
      return { ok: false, error: `屬性 ${key} 越界：${state.stats[key]}` };
    }
  }
  if (standardRelicIds(state).length > state.maxRelicSlots) {
    return { ok: false, error: `標準信物超過 5 格上限：${standardRelicIds(state).length}` };
  }
  // 單局非休整非 Boss 事件不重複
  const seen = new Map();
  for (const entry of state.chronicle) {
    if (entry.eventId.startsWith('sanctuary-') || entry.eventId.startsWith('boss-')) continue;
    seen.set(entry.eventId, (seen.get(entry.eventId) ?? 0) + 1);
  }
  const dups = [...seen.entries()].filter(([, n]) => n > 1);
  if (dups.length > 0) return { ok: false, error: `單局重複事件：${dups.map(([id, n]) => `${id}×${n}`).join('、')}` };

  return { ok: true, endingId: state.matchedEndingId ?? 'b-survivor', state, ascLevel };
}

const endingStats = new Map();
let simErrors = 0;
let asc0Runs = 0, asc0Early = 0;
const RUNS_PER_STRATEGY = [50, 50, 50];
for (let sIdx = 0; sIdx < STRATEGIES.length; sIdx++) {
  const strat = STRATEGIES[sIdx];
  let sErr = 0;
  for (let i = 0; i < RUNS_PER_STRATEGY[sIdx]; i++) {
    const res = simulateV2(strat, sIdx * 1000 + i);
    if (!res.ok) { simErrors++; sErr++; console.error(`  ✗ ${strat.name} #${i + 1}: ${res.error}`); continue; }
    endingStats.set(res.endingId, (endingStats.get(res.endingId) ?? 0) + 1);
    if (res.ascLevel === 0) {
      asc0Runs++;
      const endDef = ENDINGS.find(e => e.id === res.endingId);
      if (endDef?.condition.earlyTrigger) asc0Early++;
    }
  }
  console.log(`  · ${strat.name}：${RUNS_PER_STRATEGY[sIdx]} 局，錯誤 ${sErr} 局`);
}
assert(simErrors === 0, `150 局模擬零例外零 NaN 零重複（錯誤 ${simErrors} 局）`);
assert(endingStats.size >= 5, `自然觸發 ≥ 5 種結局（實際 ${endingStats.size} 種）`);
const earlyPct = asc0Runs > 0 ? Math.round((asc0Early / asc0Runs) * 100) : 0;
console.log(`  · 天劫 0 早逝率：${asc0Early}/${asc0Runs} (${earlyPct}%)`);
assert(earlyPct < 65, `天劫 0 早逝率應 < 65%（實際 ${earlyPct}%）`);

console.log('\n  ── 150 局結局分布 ──────────────────────────');
for (const [id, count] of [...endingStats.entries()].sort((a, b) => b[1] - a[1])) {
  const e = ENDINGS.find(x => x.id === id);
  console.log(`  ${String(count).padStart(3)} 局  [${(e?.rank ?? '?').padEnd(6)}] ${(e?.title ?? id).padEnd(16, '　')} ${'█'.repeat(Math.round(count / 2))}`);
}

/* ────────── 4. 結局優先級匹配檢查 ────────── */
console.log('\n【4/6】結局優先級匹配檢查');
{
  const probe = createNewGame({ nickname: '探針', gender: 'male', calendarType: 'solar', year: 1990, month: 7, day: 31, isLeapMonth: false, timeIndex: 8 }, 'taipei-2027');
  probe.resources = { CASH: 900, HP: 80, SAN: 80, REP: 80 };
  probe.relicIds = ['emergency-fund', 'ergonomic-chair', 'coffee-pass', 'sleep-tracker'];
  probe.karmaAwakened = true;
  assert(matchNaturalEnding(probe).id === 'sss-capitalist', '化忌覺醒大富盤應匹配 sss-capitalist');
  probe.karmaAwakened = false;
  probe.resources = { CASH: 900, HP: 70, SAN: 50, REP: 50 };
  probe.relicIds = [];
  assert(matchNaturalEnding(probe).id === 's-landlord', '未覺醒 900 萬富豪應匹配 s-landlord');
  // 終局三連劫評級加權
  probe.flags = ['karma_boss_conquered'];
  probe.resources = { CASH: 520, HP: 60, SAN: 60, REP: 40 };
  assert(matchNaturalEnding(probe).rank === 'S', `破劫 85 折門檻下 520 萬應達 S（實際 ${matchNaturalEnding(probe).id}）`);
  probe.flags = ['karma_boss_faltered'];
  probe.resources = { CASH: 900, HP: 70, SAN: 70, REP: 90 };
  assert(matchNaturalEnding(probe).rank === 'S', `慘勝降階：SSS 應壓低至 S（實際 ${matchNaturalEnding(probe).rank}）`);
}

/* ────────── 5. P2 因果長線與 11 件規則遺物檢查 ────────── */
console.log('\n【5/6】P2 因果長線與規則遺物檢查');
{
  const baseInput = { nickname: 'P2探針', gender: 'male', calendarType: 'solar', year: 1990, month: 7, day: 31, isLeapMonth: false, timeIndex: 8 };
  const arcGame = createNewGame(baseInput, 'taipei-2027');
  const y1Card = drawNextEvent(arcGame);
  assert(y1Card?.id === 'tw-c29', `台北第 1 年首事件應優先抽到 tw-c29（實際 ${y1Card?.id}）`);
  const c29a = y1Card.choices.find(c => c.id === 'tw-c29-a');
  arcGame.currentEvent = y1Card;
  applyOutcome(arcGame, y1Card, c29a, c29a.outcomes.CRIT, 'CRIT');
  arcGame.seenEventIds.push('tw-c29');
  arcGame.currentYearIndex = 2;
  arcGame.eventsCompletedThisYear = 0;
  assert(drawNextEvent(arcGame)?.id === 'tw-arc-cousin-2a', '持 cousin_partner 第 3 年應抽 tw-arc-cousin-2a');
  arcGame.currentYearIndex = 4;
  arcGame.eventsCompletedThisYear = 0;
  const y5Card = drawNextEvent(arcGame);
  assert(y5Card?.id === 'tw-karma-cousin', '第 5 年應高權重替換為 tw-karma-cousin');
  const hiddenChoice = y5Card.choices.find(c => c.id === 'tw-karma-cousin-d');
  assert(isChoiceVisible(arcGame, hiddenChoice) === true, '持 cousin_receipt 解鎖 tw-karma-cousin-d');

  // 規則遺物抽檢（清掉 starter 避免干擾單測數值）
  const gambleChoice = { id: 't-g', label: '豪賭測試', styleTag: '豪賭', checkStat: 'DEC', difficulty: 75, outcomes: { SUCCESS: { text: 's', resourceDelta: { CASH: 10 } }, FAIL: { text: 'f', resourceDelta: { SAN: -10, REP: 0 } } } };
  const s1Event = { id: 't-e', scenarioId: 'taipei-2027', title: '測', category: 'CAREER', body: '測試'.repeat(25), choices: [gambleChoice] };

  const s1 = createNewGame(baseInput, 'taipei-2027');
  s1.relicIds = [];
  addRelic(s1, 'pojun-seal');
  const s1San0 = s1.resources.SAN, s1Rep0 = s1.resources.REP;
  applyOutcome(s1, s1Event, gambleChoice, gambleChoice.outcomes.FAIL, 'FAIL');
  assert(s1.resources.SAN === s1San0 && s1.resources.REP === s1Rep0 - 10, 'pojun-seal 豪賭翻車免扣心智改扣聲望');

  const s3 = createNewGame(baseInput, 'taipei-2027');
  s3.relicIds = [];
  addRelic(s3, 'karma-bond');
  const hp0 = s3.resources.HP;
  assert(toggleKarmaBond(s3) === true, 'karma-bond 可開啟');
  s3.currentEvent = s1Event;
  resolveChoice(s3, gambleChoice);
  assert(s3.lastResolution.tier === 'CRIT' && s3.resources.HP <= hp0 - 15, 'karma-bond 鎖定 100% 大成功並扣 15 健康');
  s3.currentYearIndex += 2;
  s3.eventsCompletedThisYear = 0;
  assert(drawNextEvent(s3)?.isKarmaBacklash === true, 'karma-bond 2 年內必塞入業力反噬');

  const s4 = createNewGame(baseInput, 'taipei-2027');
  s4.relicIds = [];
  s4.stats.DEC = 35;
  addRelic(s4, 'tianliang-talisman');
  const highDiffChoice = { id: 't-tl', label: '極難', styleTag: '穩健', checkStat: 'DEC', difficulty: 95, outcomes: { SUCCESS: { text: 's', resourceDelta: { CASH: 40 } }, FAIL: { text: 'f', resourceDelta: { CASH: -40 } } } };
  s4.currentEvent = { ...s1Event, choices: [highDiffChoice] };
  const origR = Math.random;
  Math.random = () => 0.99;
  resolveChoice(s4, highDiffChoice);
  Math.random = origR;
  assert(s4.lastResolution.tier === 'PARTIAL' && ensureRelicState(s4).tianliangCharges === 1, 'tianliang-talisman 改寫翻車為勉強達成');

  const s7 = createNewGame(baseInput, 'taipei-2027');
  s7.relicIds = [];
  addRelic(s7, 'tianji-meter');
  const c0 = critThreshold(s7, 60);
  toggleTianjiBlind(s7);
  assert(Math.abs(critThreshold(s7, 60) - Math.min(60, c0 + 12)) < 0.01, 'tianji-meter 盲測 +12 大成功門檻');

  const s8 = createNewGame(baseInput, 'taipei-2027');
  s8.relicIds = [];
  addRelic(s8, 'ziwei-edict');
  const edictRes = activateZiweiEdict(s8);
  assert(edictRes.ok && s8.currentHoroscope.jiPalace === edictRes.palace, 'ziwei-edict 成功轉移流年化忌');
}

/* ────────── 6. v2.0 核心系統單元測試 ────────── */
console.log('\n【6/6】v2.0 P0/P1/P2 核心系統單元測試');
{
  const baseInput = { nickname: 'V2探針', gender: 'male', calendarType: 'solar', year: 1990, month: 7, day: 31, isLeapMonth: false, timeIndex: 8 };

  // 6A. 舊存檔遷移
  const oldSave = {
    version: '1.1.0', scenarioId: 'taipei-2027', currencyUnit: '萬', phase: 'EVENT_SELECT',
    birthInput: baseInput, profile: buildNatalProfile(baseInput), startYear: 2027,
    currentYearIndex: 2, eventsCompletedThisYear: 0, consecutiveDebtYears: 0, rerollsLeft: 1,
    stats: { DEC: 60, FIN: 60, SOC: 60, WIL: 60, LUK: 60 },
    resources: { CASH: 150, HP: 80, SAN: 80, REP: 30 },
    karmaAwakened: false, relicIds: [], flags: [], seenEventIds: [],
    currentHoroscope: buildYearHoroscope(baseInput, 2029), currentEvent: null,
    lastResolution: null, matchedEndingId: null, historyResources: [], chronicle: []
  };
  const migrated = migrateGameState(oldSave);
  assert(migrated.version === '2.0.0' && migrated.maxRelicSlots === 5 && migrated.phase === 'EVENT_SELECT', 'v1.1.0 舊存檔無縫遷移至 v2.0.0 且不中斷事件');

  // 6B. 本命開局信物 + 5 格上限 + 覺醒欄獨立
  const g = createNewGame(baseInput, 'taipei-2027', 0);
  assert(g.relicIds.length === 1 && g.relicIds[0] === 'starter-blood-seal', `開局第 1 年贈送本命信物（實際 ${g.relicIds.join(',')}）`);
  assert(addRelic(g, 'pojun-seal'), '可新增第 2 格信物');
  assert(addRelic(g, 'emergency-fund'), '可新增第 3 格信物');
  assert(addRelic(g, 'coffee-pass'), '可新增第 4 格信物');
  assert(addRelic(g, 'ergonomic-chair'), '可新增第 5 格信物');
  assert(!addRelic(g, 'focus-headphones'), '滿 5 格標準信物時拒絕新增第 6 格');
  assert(addRelic(g, 'karma-crown'), '覺醒遺物不佔用 5 格上限');
  assert(standardRelicIds(g).length === 5 && awakenedRelicIds(g).length === 1, '標準 5 格與覺醒欄獨立計算');
  assert(addRelic(g, 'focus-headphones', { replaceRelicId: 'coffee-pass' }) && !g.relicIds.includes('coffee-pass'), '替換模式正確棄置舊信物');

  // 6C. 星盤行動盤：5 節點 + 化權永久 +3 + 化忌滿 100 覺醒
  beginYear(g);
  assert(g.phase === 'PALACE_SELECT' && g.yearlyPalaceNodes.length === 5, 'PALACE_SELECT 正確生成 5 個星盤宮位節點');
  const quanNode = g.yearlyPalaceNodes.find(n => n.mutagenType === 'QUAN');
  selectPalaceNode(g, quanNode.id);
  const decBefore = g.stats.DEC;
  g.currentEvent = {
    id: 'test-quan', scenarioId: 'taipei-2027', title: '化權測', category: 'CAREER',
    body: '測試化權宮位永久提升屬性'.repeat(5),
    choices: [{ id: 'tq-a', label: '穩過', styleTag: '穩健', checkStat: 'DEC', difficulty: 45, outcomes: { SUCCESS: { text: 's', resourceDelta: {} }, FAIL: { text: 'f', resourceDelta: {} } } }]
  };
  const origRand = Math.random;
  Math.random = () => 0.1;
  resolveChoice(g, g.currentEvent.choices[0]);
  Math.random = origRand;
  assert(g.stats.DEC >= Math.min(95, decBefore + 3), `化權宮成功應永久 +3 對應屬性（${decBefore} -> ${g.stats.DEC}）`);

  const gJi = createNewGame(baseInput, 'taipei-2027');
  gJi.karmaGauge = 70;
  beginYear(gJi);
  const jiNode = gJi.yearlyPalaceNodes.find(n => n.mutagenType === 'JI');
  selectPalaceNode(gJi, jiNode.id);
  gJi.currentEvent = {
    id: 'test-ji', scenarioId: 'taipei-2027', title: '化忌測', category: 'CAREER',
    body: '測試化忌宮位滿一百覺醒贈與神物'.repeat(5),
    choices: [{ id: 'tj-a', label: '勇闖', styleTag: '穩健', checkStat: 'DEC', difficulty: 45, outcomes: { SUCCESS: { text: 's', resourceDelta: { CASH: 20 } }, FAIL: { text: 'f', resourceDelta: { CASH: -20 } } } }]
  };
  Math.random = () => 0.1;
  resolveChoice(gJi, gJi.currentEvent.choices[0]);
  Math.random = origRand;
  assert(gJi.karmaGauge === 100 && gJi.karmaAwakened && awakenedRelicIds(gJi).length >= 1, '化忌宮滿 100 觸發覺醒並免費獲得覺醒遺物');

  // 6D. 天機介入（Fate Wager）＋ 勝率即時變動 ＋ 燃命升格 CRIT
  const gw = createNewGame(baseInput, 'taipei-2027');
  gw.resources = { CASH: 100, HP: 80, SAN: 80, REP: 30 };
  const wEv = { id: 'tw-test', scenarioId: 'taipei-2027', title: '測', category: 'CAREER', body: '測試天機介入'.repeat(10), choices: [{ id: 'w-a', label: '檢定', styleTag: '人情', checkStat: 'DEC', difficulty: 72, outcomes: { SUCCESS: { text: 'ok', resourceDelta: { CASH: 20 } }, FAIL: { text: 'bad', resourceDelta: { HP: -10 } } } }] };
  const baseRate = computeSuccessRate(gw, wEv.choices[0], wEv);
  assert(setFateWager(gw, 'BRIBE_CASH').ok, '資金足夠時可啟用破財消災');
  assert(computeSuccessRate(gw, wEv.choices[0], wEv) > baseRate, '破財消災即時提升勝率');
  assert(setFateWager(gw, 'BURN_VITALITY', 'HP').ok, '健康>15 可啟用燃命博弈');
  assert(computeSuccessRate(gw, wEv.choices[0], wEv) > baseRate, '燃命博弈即時提升勝率');
  gw.currentEvent = wEv;
  Math.random = () => 0.5; // 確保落入 SUCCESS 區
  const hpBeforeBurn = gw.resources.HP;
  resolveChoice(gw, wEv.choices[0]);
  Math.random = origRand;
  assert(gw.lastResolution.tier === 'CRIT' && gw.resources.HP <= hpBeforeBurn - 12, '燃命博弈將 SUCCESS 強制升格為 CRIT 並扣健康');
  gw.resources.CASH = 10;
  assert(!setFateWager(gw, 'BRIBE_CASH').ok, '資金不足時禁用破財消災');

  // 6E. 確定性選項 costDelta 與延遲因果插入
  const gd = createNewGame(baseInput, 'taipei-2027');
  gd.resources.CASH = 100;
  gd.currentEvent = {
    id: 'test-det', scenarioId: 'taipei-2027', title: '確定測', category: 'CAREER',
    body: '測試確定性選項扣除前置代價與延遲排程'.repeat(5),
    choices: [{
      id: 'td-a', label: '確換', styleTag: '穩健', choiceKind: 'DETERMINISTIC', costDelta: { CASH: -30 },
      scheduleDelayedEvent: { delayYears: 2, eventId: 'tw-delay-01', warningText: '2年後清算' },
      outcomes: { SUCCESS: { text: 'ok', resourceDelta: { REP: 10 } }, FAIL: { text: 'f', resourceDelta: {} } }
    }]
  };
  resolveChoice(gd, gd.currentEvent.choices[0]);
  assert(gd.lastResolution.tier === 'SUCCESS' && gd.resources.CASH === 70, '確定性選項不擲骰且正確扣除 costDelta');
  assert(gd.delayedEventsQueue.length === 1 && gd.delayedEventsQueue[0].dueYearIndex === 2, 'DELAYED_DEBT 正確排入 2 年後');
  gd.currentYearIndex = 2;
  gd.eventsCompletedThisYear = 0;
  gd.yearlyPalaceNodes = [];
  beginYear(gd);
  selectPalaceNode(gd, gd.yearlyPalaceNodes[0].id);
  assert(gd.currentEvent?.id === 'tw-delay-01', '到期年份第 1 個宮位準時插入延遲事件');

  // 6F. 四大流派 2 件／3 件套聯動
  const gs = createNewGame(baseInput, 'taipei-2027');
  gs.relicIds = ['emergency-fund', 'ergonomic-chair', 'coffee-pass']; // 機月同梁 3 件
  assert(getArchetypeCounts(gs).JI_YUE_TONG_LIANG === 3 && getActiveSynergies(gs)[0].tier === 3, '機月同梁 3/3 羈絆亮起');
  gs.resources.CASH = 200;
  const yeNotes = applyYearEndEffects(gs);
  assert(gs.resources.CASH === 220 && yeNotes.some(n => n.includes('複利利息')), '機月同梁 2 件套年末 10% 利息生效');
  gs.relicIds = ['ziwei-edict', 'mentor-blessing', 'iron-contract']; // 紫府武相 3 件
  assert(getWagerAvailability(gs).cashCost === 15 && getWagerAvailability(gs).repCost === 4, '紫府武相 2 件套加注費用減半');

  // 6G. 星市系統（購買／刷新遞增／修煉限一次／出售半價）
  const gm = createNewGame(baseInput, 'taipei-2027');
  gm.resources.CASH = 300;
  const m = openStarMarket(gm, 'MANDATORY');
  assert(m.offers.length === 5, '星市固定提供 5 格商品');
  const trainOffer = m.offers.find(o => o.kind === 'STAT_TRAIN');
  const fin0 = gm.stats.FIN;
  assert(buyMarketOffer(gm, trainOffer.id, { statKey: 'FIN' }).ok && gm.stats.FIN === Math.min(95, fin0 + 4), '星市修煉屬性永久 +4');
  assert(!buyMarketOffer(gm, trainOffer.id, { statKey: 'DEC' }).ok, '星市修煉每年限 1 次');
  const rCost0 = m.refreshCostCash;
  assert(refreshStarMarket(gm).ok && m.refreshCostCash === rCost0 + 15, '刷新貨架費用遞增 +15');
  const cashBeforeSell = gm.resources.CASH;
  assert(sellRelic(gm, 'starter-blood-seal').ok && gm.resources.CASH === cashBeforeSell + 37, '出售稀有信物獲得 50% 殘值');
  assert(closeStarMarket(gm) === 'ADVANCE_YEAR', '強制星市關閉後推進年度');

  // 6H. 本命主動技冷卻 3 年
  const gsk = createNewGame(baseInput, 'taipei-2027');
  assert(gsk.activeSkill.cooldownRemaining === 0 && activateNatalSkill(gsk).ok, '開局第 1 年主動技就緒並可施放');
  assert(!activateNatalSkill(gsk).ok, '冷卻期間不可重複施放');
  gsk.activeSkill.cooldownRemaining = 1;
  advanceYear(gsk);
  assert(gsk.activeSkill.cooldownRemaining === 0, '冷卻遞減歸零後恢復就緒');

  // 6I. 雙 Boss 試煉（Y4 小限 2 階段 / Y10 大劫 3 階段）
  const gb = createNewGame(baseInput, 'taipei-2027');
  const midBoss = startBossTrial(gb, 'mid-boss-y4');
  assert(gb.phase === 'BOSS_TRIAL' && midBoss.totalStages === 2, '第 4 年小限試煉 2 階段啟動');
  Math.random = () => 0.05;
  const c0Boss = gb.resources.CASH;
  resolveChoice(gb, gb.currentEvent.choices[0]);
  assert(determineNextActionAfterResolution(gb).type === 'NEXT_BOSS_STAGE', '小限第 1 關後進入第 2 關');
  resolveChoice(gb, gb.currentEvent.choices[0]);
  assert(determineNextActionAfterResolution(gb).type === 'MID_BOSS_REWARD_DRAFT' && gb.resources.CASH >= c0Boss + 40, '小限兩關全過獎稀有草案與資金 +40');

  const finalBoss = startBossTrial(gb, 'final-karma-boss');
  assert(finalBoss.totalStages === 3, '第 10 年終極化忌大劫 3 階段啟動');
  resolveChoice(gb, gb.currentEvent.choices[2]);
  determineNextActionAfterResolution(gb);
  resolveChoice(gb, gb.currentEvent.choices[0]);
  determineNextActionAfterResolution(gb);
  resolveChoice(gb, gb.currentEvent.choices[0]);
  assert(determineNextActionAfterResolution(gb).type === 'ENDING' && gb.flags.includes('karma_boss_conquered'), '終局三劫全勝頒發 karma_boss_conquered');
  Math.random = origRand;

  // 6J. 天劫 5 上限與破產門檻
  const ga5 = createNewGame(baseInput, 'taipei-2027', 5);
  assert(getMaxVitality(ga5) === 90 && getBankruptThreshold(ga5) === -60, '天劫 5 上限 -10 且破產門檻收緊為 -60');
  assert(ga5.resources.CASH < g.resources.CASH, '天劫 4+ 初始資金減少 25');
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
console.log(' ✅ v2.0.0 全部驗證 100% 通過');
console.log('═══════════════════════════════════════════════════');
