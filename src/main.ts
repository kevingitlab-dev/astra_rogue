import './styles/tokens.css';
import './styles/layout.css';
import './styles/print.css';

import type { EventChoice, GameState, OutcomeTier, PlayerBirthInput, ScenarioId } from './types/game';
import {
  createNewGame, resolveChoice, advanceYear, finishRun, checkEarlyTrigger,
  drawNextEvent, rerollCurrentEvent, recordAiResolution, getMatchedEnding,
  EVENTS_PER_YEAR, lastAnnualNotes
} from './engine/gameEngine';
import { saveGame, loadGame, hasSave, clearSaveOnPlayerChoice, unlockEnding, unlockRelics, recordCompletedRun } from './engine/storage';
import { renderSetup } from './ui/setupView';
import { renderStage } from './ui/stageView';
import { renderEnding } from './ui/endingView';
import { playRollOverlay } from './ui/rollOverlay';
import { openCodexDrawer } from './ui/codexDrawer';
import { openHelpModal } from './ui/helpModal';
import { openRelicDraft } from './ui/relicDraft';
import { showToast } from './ui/toast';
import { isMuted, toggleMuted, unlockAudio, playEndingFanfare } from './audio/synthSfx';
import { adjudicateEvent, loadAiSettings } from './ai/storyteller';
import { buildEventPrompt } from './export/promptBuilder';
import { getEnding } from './data/endings';
import { icon } from './ui/icons';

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
  if (btn) btn.replaceChildren(icon(theme === 'dark' ? 'sun' : 'moon', 20));
}

function syncSfxIcon(): void {
  const btn = document.getElementById('sfx-toggle');
  if (btn) btn.replaceChildren(icon(isMuted() ? 'sfxOff' : 'sfxOn', 20));
}

function persist(): void {
  if (game) saveGame(game);
}

/* ───────── 畫面外框 ───────── */
function ensureShell(): { main: HTMLElement } {
  appRoot.replaceChildren();

  const header = document.createElement('header');
  header.className = 'app-header no-print';
  const brand = document.createElement('button');
  brand.type = 'button';
  brand.className = 'brand';
  const logo = document.createElement('span');
  logo.className = 'brand-logo';
  logo.appendChild(icon('star', 24));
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
  themeBtn.addEventListener('click', () => applyTheme(currentTheme() === 'dark' ? 'light' : 'dark'));

  const sfxBtn = document.createElement('button');
  sfxBtn.type = 'button';
  sfxBtn.id = 'sfx-toggle';
  sfxBtn.className = 'icon-btn';
  sfxBtn.setAttribute('aria-label', '切換音效');
  sfxBtn.addEventListener('click', () => {
    const muted = toggleMuted();
    syncSfxIcon();
    showToast(muted ? '音效已靜音' : '音效已開啟', { variant: 'info', durationMs: 1800 });
  });

  const helpBtn = document.createElement('button');
  helpBtn.type = 'button';
  helpBtn.className = 'icon-btn';
  helpBtn.setAttribute('aria-label', '玩法說明');
  helpBtn.appendChild(icon('help', 20));
  helpBtn.addEventListener('click', () => openHelpModal());

  const codexBtn = document.createElement('button');
  codexBtn.type = 'button';
  codexBtn.className = 'icon-btn';
  codexBtn.setAttribute('aria-label', '命運圖鑑');
  codexBtn.appendChild(icon('codex', 20));
  codexBtn.addEventListener('click', () => openCodex(false));

  controls.append(helpBtn, themeBtn, sfxBtn, codexBtn);
  header.append(brand, controls);

  const main = document.createElement('main');
  main.className = 'app-main';
  main.id = 'screen-root';

  appRoot.append(header, main);
  applyTheme(currentTheme());
  syncSfxIcon();
  return { main };
}

function openCodex(_fromEnding: boolean): void {
  openCodexDrawer({
    onSaveDeleted: () => {
      if (screen === 'game') { screen = 'setup'; game = null; render(); }
      else render();
    }
  });
}

/* ───────── 流年橫幅（Y2～Y10） ───────── */
function showYearBanner(isDecadalShift: boolean): void {
  if (!game) return;
  const hs = game.currentHoroscope;
  const overlay = document.createElement('div');
  overlay.className = `year-banner${isDecadalShift ? ' decadal-shift' : ''}`;
  overlay.setAttribute('role', 'status');

  const inner = document.createElement('div');
  inner.className = 'year-banner-inner';

  const kicker = document.createElement('div');
  kicker.className = 'year-banner-kicker';
  kicker.textContent = isDecadalShift ? '運勢轉折點・大限切換' : `第 ${game.currentYearIndex + 1} 年流年`;
  const title = document.createElement('div');
  title.className = 'year-banner-title';
  title.textContent = `${hs.year}・${hs.stemBranch}　${hs.decadalName}`;
  inner.append(kicker, title);

  const lines = hs.yearModifierText.split('；').map(s => s.trim()).filter(Boolean);
  const list = document.createElement('ul');
  list.className = 'year-banner-lines';
  for (const line of [...lines, ...lastAnnualNotes]) {
    const li = document.createElement('li');
    li.textContent = line;
    list.appendChild(li);
  }
  inner.appendChild(list);

  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'year-banner-skip';
  skip.textContent = '點擊跳過';
  skip.addEventListener('click', () => dismiss());
  inner.appendChild(skip);

  overlay.appendChild(inner);
  overlay.addEventListener('click', e => { if (e.target === overlay) dismiss(); });
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));

  const timer = window.setTimeout(dismiss, isDecadalShift ? 1900 : 1500);
  function dismiss(): void {
    window.clearTimeout(timer);
    overlay.classList.remove('visible');
    window.setTimeout(() => overlay.remove(), 220);
  }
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
    proceedAfterResolution();
    return;
  }
  game.phase = 'EVENT_SELECT';
  persist();
}

function doAdvanceYear(): void {
  if (!game) return;
  const prevDecadal = game.currentHoroscope.decadalName;
  const result = advanceYear(game);
  if (result !== 'ADVANCED' || game.phase === 'ENDING') {
    persist();
    screen = 'ending';
    render();
    return;
  }
  const isDecadalShift = game.currentHoroscope.decadalName !== prevDecadal;
  persist();
  render();
  showYearBanner(isDecadalShift);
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
    // 第 3／7 年底：星象機緣・遺物三選一（每局僅一次）
    const yIdx = game.currentYearIndex;
    const draftFlag = yIdx === 2 ? 'relic-draft-y3' : yIdx === 6 ? 'relic-draft-y7' : null;
    if (draftFlag && !game.flags.includes(draftFlag)) {
      game.flags.push(draftFlag);
      openRelicDraft(game, () => {
        persist();
        doAdvanceYear();
      });
      persist();
      return;
    }
    doAdvanceYear();
    return;
  }
  game.phase = 'EVENT_SELECT';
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
  window.scrollTo(0, 0);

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
render();
