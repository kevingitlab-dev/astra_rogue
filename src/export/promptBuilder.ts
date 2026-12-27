import type { EndingDefinition, GameState } from '../types/game';
import { pickHighlightYears, SCENARIO_CONFIG } from '../engine/gameEngine';
import { getRelic } from '../data/relics';

const TIER_LABEL: Record<string, string> = {
  CRIT: '大成功', SUCCESS: '成功', PARTIAL: '勉強達成', FAIL: '翻車'
};

/** 打包命盤 JSON + 編年史，供 AI 續寫人生後記。 */
export function buildStorytellerPrompt(state: GameState, ending: EndingDefinition): string {
  const relics = state.relicIds.map(id => getRelic(id)).filter(Boolean);
  const highlights = pickHighlightYears(state, 3);
  const cfg = SCENARIO_CONFIG[state.scenarioId];

  const chartJson = JSON.stringify({
    scenario: cfg.name,
    nickname: state.profile.nickname,
    fiveElementsClass: state.profile.fiveElementsClass,
    lifePalaceStars: state.profile.lifePalaceStars,
    isEmptyLifePalace: state.profile.isEmptyLifePalace,
    natalTrait: state.profile.natalTrait.name,
    karmaPalace: state.profile.karmaPalace,
    karmaStar: state.profile.karmaStar,
    karmaAwakened: state.karmaAwakened,
    baseStats: state.profile.baseStats,
    finalStats: state.stats
  }, null, 2);

  const chronicleText = state.chronicle.map(c =>
    `【${c.year} ${c.stemBranch}】${c.eventTitle}｜抉擇「${c.choiceLabel}」→ ${TIER_LABEL[c.outcomeTier] ?? c.outcomeTier}｜資源變化 ${JSON.stringify(c.resourceDelta)}`
  ).join('\n');

  const relicText = relics.length > 0
    ? relics.map(r => `${r!.icon} ${r!.name}（${r!.rarity}）— ${r!.description}`).join('\n')
    : '（此局未收集到遺物）';

  const highlightText = highlights.map(h =>
    `${h.year} ${h.stemBranch}：${h.title}（${TIER_LABEL[h.tier]}，CASH ${h.deltaCash >= 0 ? '+' : ''}${h.deltaCash}）`
  ).join('\n');

  return `你是一位洞悉人心的紫微命理師與文學家。請根據以下命盤與十年編年史，為這位玩家寫一段 400–600 字的「人生後記」——要有命理的洞察（流年四化、生年化忌、主星個性）、真實的生命質感，以及一句可以讓人記住的收尾金句。用繁體中文，文風沉穩而不矯情，不要使用條列式，不要複述全部事件，只要抓出靈魂轉折。

【命盤 JSON】
${chartJson}

【十年編年史】
${chronicleText}

【通關遺物】
${relicText}

【三大命運轉折年】
${highlightText}

【結局】${ending.rank}｜${ending.title}——${ending.subtitle}

請開始撰寫人生後記：`;
}

/** 單事件即時裁判用的提示詞（AI 說書人模式每個事件共用）。 */
export function buildEventPrompt(state: GameState, eventTitle: string, eventBody: string, playerAction: string): string {
  const cfg = SCENARIO_CONFIG[state.scenarioId];
  return `你是《星命紀元｜ASTRA ROGUE》的 AI 說書人。世界觀：${cfg.name}。玩家命盤：${state.profile.lifePalaceStars.join('、') || '空宮借星'}、${state.profile.fiveElementsClass}、生年${state.profile.karmaStar}化忌落${state.profile.karmaPalace}。玩家目前資源：CASH ${state.resources.CASH}、HP ${state.resources.HP}、SAN ${state.resources.SAN}、REP ${state.resources.REP}。

【事件】${eventTitle}：${eventBody}
【玩家的破格行動】${playerAction}

請裁判這個行動的結果，只回傳 JSON（不可有其他文字）：
{"tier": "CRIT|SUCCESS|PARTIAL|FAIL", "text": "150字內的繁體中文敘述，要有畫面感", "resourceDelta": {"CASH": 0, "HP": 0, "SAN": 0, "REP": 0}, "statDelta": {"DEC": 0, "FIN": 0, "SOC": 0, "WIL": 0, "LUK": 0}}`;
}
