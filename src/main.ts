import './styles/tokens.css';
import './styles/layout.css';
import './styles/print.css';

import type { EventChoice, GameState, OutcomeTier } from './types/game';
import {
  createNewGame, resolveChoice, advanceYear, finishRun, checkEarlyTrigger,
  drawNextEvent, rerollCurrentEvent, recordAiResolution, getMatchedEnding,
  EVENTS_PER_YEAR, SCENARIO_CONFIG
} from './engine/gameEngine';
import { saveGame, loadGame, hasSave, clearSaveOnPlayerChoice, unlockEnding, unlockRelics, recordCompletedRun } from './engine/storage';
import { renderSetup } from './ui/setupView';
import { renderStage } from './ui/stageView';
import { renderEnding } from './ui/endingView';
import { playRollOverlay } from './ui/rollOverlay';
import { openCodexDrawer } from './ui/codexDrawer';
import { showToast } from './ui/toast';
import { isMuted, toggleMuted, unlockAudio, playEndingFanfare } from './audio/synthSfx';
import { adjudicateEvent, loadAiSettings } from './ai/storyteller';
import { buildEventPrompt } from './export/promptBuilder';
import { getEnding } from './data/endings';
import type { PlayerBirthInput, ScenarioId } from './types/game';

type Screen = 'setup' | 'game' | 'ending';

const appRoot = document.getElementById('app')!;
let screen: Screen = 'setup';
let game: GameState | null = null;
let aiEnabled = false;
let endingRecorded = false;

const THEME_KEY = 'astra-rogue-theme';

function currentTheme(): 'dark' | 'light' {
  return (document.body.dataset.theme as 'dark' | 'light') ?? 'dark';
}
function applyTheme(theme: 'dark' | 'light'): void {
  document.body.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* 私密模式 */ }
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function persist(): void {
  if (game) saveGame(game);
}

/* ───────── 畫面外框 ───────── */
function ensureShell(): { header: HTMLElement; main: HTMLElement } {
  appRoot.replaceChildren();

  const header = document.createElement('header');
  header.className = 'app-header no-print';
  const brand = document.createElement('button');
  brand.type = 'button';
  brand.className = 'brand';
  brand.innerHTML = '';
  const logo = document.createElement('span');
  logo.className = 'brand-logo';
  logo.textContent = '✦';
  const name = document.createElement('span');
  name.className = 'brand-name';
  name.textContent = '星命紀元 ASTRA ROGUE';
  brand.append(logo, name);
  brand.addEventListener('click', () => { screen = 'setup'; render(); });

  const controls = document.createElement('div');
  controls.className = 'header-controls';

  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.id = 'theme-toggle';
  themeBtn.className = 'icon-btn';
  themeBtn.setAttribute('aria-label', '切換深淺主題');
  themeBtn.textContent = currentTheme() === 'dark' ? '☀️' : '🌙';
  themeBtn.addEventListener('click', () => applyTheme(currentTheme() === 'dark' ? 'light' : 'dark'));

  const sfxBtn = document.createElement('button');
  sfxBtn.type = 'button';
  sfxBtn.id = 'sfx-toggle';
  sfxBtn.className = 'icon-btn';
  sfxBtn.setAttribute('aria-label', '切換音效');
  sfxBtn.textContent = isMuted() ? '🔇' : '🔊';
  sfxBtn.addEventListener('click', () => {
    const muted = toggleMuted();
    sfxBtn.textContent = muted ? '🔇' : '🔊';
    showToast(muted ? '音效已靜音' : '音效已開啟', { variant: 'info', durationMs: 1800 });
  });

  const codexBtn = document.createElement('button');
  codexBtn.type = 'button';
  codexBtn.className = 'icon-btn';
  codexBtn.setAttribute('aria-label', '命運圖鑑');
  codexBtn.textContent = '☰';
  codexBtn.addEventListener('click', () => openCodex(false));

  controls.append(themeBtn, sfxBtn, codexBtn);
  header.append(brand, controls);

  const main = document.createElement('main');
  main.className = 'app-main';
  main.id = 'screen-root';

  appRoot.append(header, main);
  return { header, main };
}

function openCodex(_fromEnding: boolean): void {
  openCodexDrawer({
    onSaveDeleted: () => {
      if (screen === 'game') { screen = 'setup'; game = null; render(); }
      else render();
    }
  });
}

/* ───────── 流程 ───────── */
function startRun(input: PlayerBirthInput, scenarioId: ScenarioId, withAi: boolean): void {
  aiEnabled = withAi;
  endingRecorded = false;
  game = createNewGame(input, scenarioId);
  persist();
  screen = 'game';
  render();
}

function continueSave(): void {
  const loaded = loadGame();
  if (!loaded) {
    showToast('找不到存檔，請開新一局。', { variant: 'warn' });
    return;
  }
  game = loaded;
  aiEnabled = false;
  endingRecorded = loaded.phase === 'ENDING';
  screen = loaded.phase === 'ENDING' ? 'ending' : 'game';
  if (screen === 'game' && game.phase === 'EVENT_SELECT' && !game.currentEvent) {
    game.currentEvent = drawNextEvent(game);
  }
  render();
  showToast('存檔已載入，命運繼續。', { variant: 'success' });
}

function drawAndRender(): void {
  if (!game) return;
  game.currentEvent = drawNextEvent(game);
  if (!game.currentEvent) {
    // 沒有可抽的牌：直接結束本年
    proceedAfterResolution();
    return;
  }
  game.phase = 'EVENT_SELECT';
  persist();
}

function proceedAfterResolution(): void {
  if (!game) return;
  const trigger = checkEarlyTrigger(game);
  if (trigger) {
    finishRun(game, trigger);
    persist();
    screen = 'ending';
    render();
    return;
  }
  if (game.eventsCompletedThisYear >= EVENTS_PER_YEAR) {
    const result = advanceYear(game);
    if (result !== 'ADVANCED' || game.phase === 'ENDING') {
      persist();
      screen = 'ending';
      render();
      return;
    }
  } else {
    game.phase = 'EVENT_SELECT';
  }
  drawAndRender();
  render();
}

function handleChoice(choice: EventChoice): void {
  if (!game) return;
  resolveChoice(game, choice);
  persist();
  playRollOverlay(game, () => proceedAfterResolution());
}

function handleFreeAction(text: string): void {
  if (!game || !game.currentEvent) return;
  void (async () => {
    const settings = loadAiSettings();
    if (settings.provider === 'gemini' && settings.geminiKey.trim().length === 0) {
      showToast('尚未設定 Gemini API Key。', { variant: 'warn' });
      return;
    }
    showToast('AI 說書人裁判中……', { variant: 'info', durationMs: 1500 });
    const prompt = buildEventPrompt(game!, game!.currentEvent!.title, game!.currentEvent!.body, text);
    const result = await adjudicateEvent(prompt, settings);
    if (!result.ok) {
      // 無縫降級：提示並保留本地劇本（不消耗事件）
      showToast(result.message, { variant: 'warn', durationMs: 6000 });
      return;
    }
    recordAiResolution(
      game!,
      text.slice(0, 30),
      result.verdict.tier as OutcomeTier,
      {
        text: result.verdict.text,
        resourceDelta: result.verdict.resourceDelta,
        statDelta: result.verdict.statDelta
      },
      []
    );
    persist();
    playRollOverlay(game!, () => proceedAfterResolution());
  })();
}

function handleBeginYear(): void {
  if (!game) return;
  drawAndRender();
  render();
}

function render(): void {
  const { main } = ensureShell();

  if (screen === 'setup') {
    renderSetup(main, {
      onStart: startRun,
      onContinueSave: continueSave
    }, { hasSave: hasSave() });
    return;
  }

  if (screen === 'game' && game) {
    const g = game;
    renderStage(main, g, aiEnabled, {
      onBeginYear: handleBeginYear,
      onChoice: handleChoice,
      onFreeAction: handleFreeAction,
      onReroll: () => {
        if (rerollCurrentEvent(g)) {
          persist();
          render();
          showToast('已消耗 1 次重抽天機。', { variant: 'info', durationMs: 2000 });
        } else {
          showToast('沒有可用的重抽次數。', { variant: 'warn' });
        }
      },
      onOpenCodex: () => openCodex(false)
    });
    return;
  }

  if (screen === 'ending' && game) {
    const g = game;
    const ending = getMatchedEnding(g) ?? (g.matchedEndingId ? getEnding(g.matchedEndingId)! : null) ?? getEnding('b-survivor')!;

    if (!endingRecorded) {
      endingRecorded = true;
      clearSaveOnPlayerChoice();
      unlockEnding(ending.id);
      unlockRelics(g.relicIds);
      recordCompletedRun({
        runId: `run-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
        finishedAt: new Date().toISOString(),
        nickname: g.profile.nickname,
        scenarioId: g.scenarioId,
        endingId: ending.id,
        endingTitle: ending.title,
        rank: ending.rank,
        finalCash: Math.round(g.resources.CASH),
        finalRep: Math.round(g.resources.REP),
        lifePalaceStars: g.profile.lifePalaceStars
      });
      playEndingFanfare(ending.rank);
    }

    renderEnding(main, g, ending, {
      onRestart: () => { game = null; screen = 'setup'; render(); },
      onOpenCodex: () => openCodex(true)
    });
    return;
  }

  screen = 'setup';
  render();
}

/* ───────── 啟動 ───────── */
try {
  const saved = localStorage.getItem(THEME_KEY);
  applyTheme(saved === 'light' ? 'light' : 'dark');
} catch {
  applyTheme('dark');
}

document.addEventListener('pointerdown', () => unlockAudio(), { once: true });
void SCENARIO_CONFIG;
render();
