import Chart from 'chart.js/auto';
import type { EndingDefinition, GameState } from '../types/game';
import { downloadReport } from '../export/reportCanvas';
import { buildStorytellerPrompt } from '../export/promptBuilder';
import { generateAfterword, loadAiSettings } from '../ai/storyteller';
import { showToast } from './toast';
import { withIcon } from './icons';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export interface EndingCallbacks {
  onRestart: () => void;
  onOpenCodex: () => void;
}

const TIER_LABEL: Record<string, string> = {
  CRIT: '大成功', SUCCESS: '成功', PARTIAL: '勉強達成', FAIL: '翻車'
};

export function renderEnding(container: HTMLElement, state: GameState, ending: EndingDefinition, callbacks: EndingCallbacks): void {
  container.replaceChildren();

  const section = el('section', 'ending-view');

  // 揭示區
  const reveal = el('div', `ending-reveal rank-${ending.rank.toLowerCase()}`);
  const kicker = el('div', 'ending-kicker', '十年命運結算・結局揭示');
  const rank = el('div', 'ending-rank', ending.rank);
  const title = el('h1', 'ending-title', ending.title);
  const subtitle = el('div', 'ending-subtitle', ending.subtitle);
  const narrative = el('p', 'ending-narrative', ending.narrative);
  const quote = el('blockquote', 'ending-quote', `「${ending.snarkyQuote}」`);
  reveal.append(kicker, rank, title, subtitle);
  if (state.flags.includes('karma_boss_conquered')) {
    const seal = el('div', 'boss-conquered-seal', '逆天改命・三劫全勝');
    reveal.appendChild(seal);
  } else if (state.flags.includes('karma_boss_faltered')) {
    const warn = el('div', 'boss-faltered-badge', '劫數重創・評級降階');
    reveal.appendChild(warn);
  }
  reveal.append(narrative, quote);
  section.appendChild(reveal);

  // v2.0 戰役數據摘要
  const metrics = state.runMetrics;
  const statsBar = el('div', 'ending-metrics no-print');
  const items: Array<[string, string]> = [
    ['天劫層級', `天劫 ${state.ascensionLevel ?? 0}`],
    ['化忌破關', `${metrics?.karmaNodesCleared ?? 0} 次`],
    ['確定性抉擇', `${metrics?.deterministicChoicesTaken ?? 0} 次`],
    ['重抽天機', `${metrics?.totalRerollsUsed ?? 0} 次`],
    ['總消費資金', `${metrics?.totalCashSpent ?? 0}${state.currencyUnit}`]
  ];
  for (const [label, val] of items) {
    const pill = el('div', 'ending-metric-pill');
    pill.append(el('span', 'ending-metric-label', label), el('strong', 'ending-metric-value', val));
    statsBar.appendChild(pill);
  }
  section.appendChild(statsBar);

  // 印出用的編年史（僅 @media print 可見）
  const printChronicle = el('div', 'print-only print-chronicle');
  printChronicle.appendChild(el('h2', undefined, '《星命紀元》十年編年史'));
  const printMeta = el('p');
  printMeta.textContent = `${state.profile.nickname}・${SCENARIO_LABEL[state.scenarioId] ?? state.scenarioId}・結局【${ending.rank}】${ending.title}`;
  printChronicle.appendChild(printMeta);
  const ol = document.createElement('ol');
  for (const c of state.chronicle) {
    const li = document.createElement('li');
    li.textContent = `【${c.year} ${c.stemBranch}】${c.eventTitle}｜抉擇「${c.choiceLabel}」→ ${TIER_LABEL[c.outcomeTier] ?? c.outcomeTier}｜${c.summary}`;
    ol.appendChild(li);
  }
  printChronicle.appendChild(ol);
  section.appendChild(printChronicle);

  // 圖表區（螢幕）
  const chartPanel = el('div', 'panel ending-chart no-print');
  chartPanel.appendChild(el('h2', 'panel-title', '十年資產曲線'));
  const canvasWrap = el('div', 'chart-wrap');
  const canvas = document.createElement('canvas');
  canvas.id = 'ending-line-chart';
  canvasWrap.appendChild(canvas);
  chartPanel.appendChild(canvasWrap);
  section.appendChild(chartPanel);

  const history = state.historyResources;
  const chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: history.map(h => String(h.year)),
      datasets: [
        { label: `資金（${state.currencyUnit}）`, data: history.map(h => h.CASH), borderColor: '#e5c158', backgroundColor: 'rgba(229,193,88,0.25)', tension: 0.35, yAxisID: 'y' },
        { label: '心智', data: history.map(h => h.SAN), borderColor: '#38bdf8', backgroundColor: 'rgba(56,189,248,0.25)', tension: 0.35, yAxisID: 'y1' }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#f1f5f9', font: { family: '"Microsoft JhengHei", sans-serif' } } },
        tooltip: { backgroundColor: '#131b31', titleColor: '#e5c158', bodyColor: '#f1f5f9' }
      },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.15)' } },
        y: { position: 'left', ticks: { color: '#e5c158' }, grid: { color: 'rgba(148,163,184,0.15)' }, beginAtZero: false },
        y1: { position: 'right', min: 0, max: 100, ticks: { color: '#38bdf8' }, grid: { drawOnChartArea: false } }
      }
    }
  });

  const paintPrint = () => {
    chart.options.plugins!.legend!.labels!.color = '#1e293b';
    (chart.options.scales!.x!.ticks as { color: string }).color = '#1e293b';
    (chart.options.scales!.y!.ticks as { color: string }).color = '#1e293b';
    (chart.options.scales!.y1!.ticks as { color: string }).color = '#1e293b';
    chart.update();
  };
  const paintScreen = () => {
    chart.options.plugins!.legend!.labels!.color = '#f1f5f9';
    (chart.options.scales!.x!.ticks as { color: string }).color = '#94a3b8';
    (chart.options.scales!.y!.ticks as { color: string }).color = '#e5c158';
    (chart.options.scales!.y1!.ticks as { color: string }).color = '#38bdf8';
    chart.update();
  };
  window.addEventListener('beforeprint', paintPrint);
  window.addEventListener('afterprint', paintScreen);

  // 操作區
  const actions = el('div', 'ending-actions no-print');
  const btn916 = el('button', 'btn btn-primary');
  withIcon(btn916, 'download', '下載 9:16 限動戰報');
  btn916.type = 'button';
  btn916.addEventListener('click', () => downloadReport(state, ending, '9:16'));
  const btn169 = el('button', 'btn btn-primary');
  withIcon(btn169, 'download', '下載 16:9 橫版戰報');
  btn169.type = 'button';
  btn169.addEventListener('click', () => downloadReport(state, ending, '16:9'));
  const btnPrint = el('button', 'btn btn-ghost');
  withIcon(btnPrint, 'print', '列印十年編年史');
  btnPrint.type = 'button';
  btnPrint.addEventListener('click', () => window.print());
  const btnAi = el('button', 'btn btn-accent');
  withIcon(btnAi, 'star', '請 AI 寫人生後記');
  btnAi.type = 'button';
  const btnRestart = el('button', 'btn btn-ghost');
  withIcon(btnRestart, 'reroll', '再啟一局新命運');
  btnRestart.type = 'button';
  btnRestart.addEventListener('click', callbacks.onRestart);
  const btnCodex = el('button', 'btn btn-ghost');
  withIcon(btnCodex, 'codex', '命運圖鑑');
  btnCodex.type = 'button';
  btnCodex.addEventListener('click', callbacks.onOpenCodex);
  actions.append(btn916, btn169, btnPrint, btnAi, btnRestart, btnCodex);
  section.appendChild(actions);

  // AI 後記區
  const afterwordBox = el('div', 'afterword no-print');
  afterwordBox.style.display = 'none';
  const afterwordText = el('div', 'afterword-text', '');
  afterwordBox.appendChild(afterwordText);
  section.appendChild(afterwordBox);

  btnAi.addEventListener('click', async () => {
    const settings = loadAiSettings();
    if (settings.provider === 'gemini' && settings.geminiKey.trim().length === 0) {
      showToast('尚未設定 Gemini API Key；可在建卡頁勾選 AI 說書人後輸入金鑰。', { variant: 'warn', durationMs: 6000 });
      return;
    }
    btnAi.disabled = true;
    withIcon(btnAi, 'star', 'AI 凝神書寫中……');
    afterwordBox.style.display = '';
    afterwordText.textContent = '命理師提筆沉思……';
    const prompt = buildStorytellerPrompt(state, ending);
    const result = await generateAfterword(prompt, settings);
    if (result.ok && result.text) {
      afterwordText.textContent = result.text;
    } else {
      afterwordText.textContent = `（AI 暫不可用：${result.ok ? '' : result.message}）`;
      showToast(result.ok ? 'AI 回應為空。' : result.message, { variant: 'warn', durationMs: 6000 });
    }
    btnAi.disabled = false;
    withIcon(btnAi, 'star', '請 AI 重寫人生後記');
  });

  container.appendChild(section);
}

const SCENARIO_LABEL: Record<string, string> = {
  'taipei-2027': '台北 2027',
  'ming-merchant': '大明商海',
  'cyber-2099': '霓虹九龍 2099'
};
