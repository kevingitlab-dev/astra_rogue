import './styles/tokens.css';
import './styles/layout.css';
import './styles/print.css';

import type { EventChoice, FateWagerType, GameState, OutcomeTier, PalaceNode, PlayerBirthInput, ScenarioId } from './types/game';
import {
  activateNatalSkill,
  activateZiweiEdict,
  advanceYear,
  beginYear,
  closeStarMarket,
  createNewGame,
  determineNextActionAfterResolution,
  drawNextEvent,
  finishRun,
  getMatchedEnding,
  lastAnnualNotes,
  recordAiResolution,
  rerollCurrentEvent,
  resolveChoice,
  selectPalaceNode,
  setFateWager,
  toggleKarmaBond,
  toggleTianjiBlind
} from './engine/gameEngine';
import {
  clearSaveOnPlayerChoice,
  hasSave,
  loadGame,
  recordCompletedRun,
  saveGame,
  unlockEnding,
  unlockNextAscension,
  unlockRelics
} from './engine/storage';
import { renderSetup } from './ui/setupView';
import { renderStage } from './ui/stageView';
import { renderEnding } from './ui/endingView';
import { playRollOverlay } from './ui/rollOverlay';
import { openCodexDrawer } from './ui/codexDrawer';
import { openHelpModal } from './ui/helpModal';
import { openRelicDraft } from './ui/relicDraft';
import { showToast } from './ui/toast';
import { isMuted, playEndingFanfare, sfxActiveSkill, sfxBossWarning, toggleMuted, unlockAudio } from './audio/synthSfx';
import { adjudicateEvent, loadAiSettings } from './ai/storyteller';
import { buildEventPrompt } from './export/promptBuilder';
import { getEnding } from './data/endings';
import { icon } from './ui/icons';
import { ensureAstroBackground } from './ui/astroBackground';
import { applyScenarioAttr, applyTheme as setThemeAttr, currentTheme, loadSavedTheme, type ThemeMode } from './ui/theme';

type Screen = 'setup' | 'game' | 'ending';

const appRoot = document.getElementById('app')!;
let screen: Screen = 'setup';
let game: GameState | null = null;
let aiEnabled = false;
let endingRecorded = false;

function syncThemeIcon(theme: ThemeMode = currentTheme()): void {
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.replaceChildren(icon(theme === 'dark' ? 'sun' : 'moon', 20));
}

function applyTheme(theme: ThemeMode): void {
  setThemeAttr(theme, true);
  syncThemeIcon(theme);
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
  syncThemeIcon(currentTheme());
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
  void overlay.offsetHeight;
  overlay.classList.add('visible');

  const timer = window.setTimeout(dismiss, isDecadalShift ? 1900 : 1500);
  function dismiss(): void {
    window.clearTimeout(timer);
    overlay.classList.remove('visible');
    window.setTimeout(() => overlay.remove(), 220);
  }
}

/* ───────── 流程 ───────── */
function startRun(input: PlayerBirthInput, scenarioId: ScenarioId, withAi: boolean, ascensionLevel: number): void {
  aiEnabled = withAi;
  endingRecorded = false;
  game = createNewGame(input, scenarioId, ascensionLevel);
  applyScenarioAttr(scenarioId);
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
  applyScenarioAttr(loaded.scenarioId);
  aiEnabled = false;
  endingRecorded = loaded.phase === 'ENDING';
  screen = loaded.phase === 'ENDING' ? 'ending' : 'game';
  if (screen === 'game' && game.phase === 'EVENT_SELECT' && !game.currentEvent) {
    game.currentEvent = drawNextEvent(game);
  }
  render();
  showToast('存檔已載入，命運繼續。', { variant: 'success' });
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
  const next = determineNextActionAfterResolution(game);
  switch (next.type) {
    case 'ENDING':
      finishRun(game, next.trigger);
      persist();
      screen = 'ending';
      render();
      return;
    case 'NEXT_BOSS_STAGE':
      sfxBossWarning();
      persist();
      render();
      showToast(`迎戰下一階段：${game.currentEvent?.title ?? '試煉繼續'}`, { variant: 'warn', durationMs: 2800 });
      return;
    case 'MID_BOSS_REWARD_DRAFT':
      persist();
      render();
      showToast('小限試煉兩關全勝！獲得資金 +40 與一件稀有以上信物！', { variant: 'success', durationMs: 4200 });
      openRelicDraft(
        game,
        () => {
          persist();
          doAdvanceYear();
        },
        {
          minRarity: 'RARE',
          title: '小限凱旋・任選一件稀有信物',
          subtitle: '你完美通過第 4 年小限試煉！除資金 +40 外，可再帶走一件強力信物。'
        }
      );
      return;
    case 'OPEN_MARKET':
      persist();
      render();
      showToast('抵達流年關鍵節點，已開啟流年星市！', { variant: 'info', durationMs: 3200 });
      return;
    case 'START_MID_BOSS':
      sfxBossWarning();
      persist();
      render();
      showToast('第 4 年末【小限試煉】開啟！連續兩階段考驗，中途不回血！', { variant: 'warn', durationMs: 4500 });
      return;
    case 'PALACE_SELECT':
      persist();
      render();
      return;
    case 'ADVANCE_YEAR':
      doAdvanceYear();
      return;
  }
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
  beginYear(game);
  persist();
  render();
}

function handleSelectPalace(node: PalaceNode): void {
  if (!game) return;
  const result = selectPalaceNode(game, node.id);
  if (result === 'INVALID') return;
  if (result === 'BOSS') {
    sfxBossWarning();
    showToast('終局【本命化忌三連劫】正式降臨！', { variant: 'warn', durationMs: 4500 });
  } else if (result === 'MARKET') {
    showToast(node.isDualStar ? '雙星同宮星市！進場額外獲得資金 +25。' : '歡迎光臨流年星市！', { variant: 'success', durationMs: 3000 });
  } else if (game.relicState?.activeDelayedSource) {
    showToast(`宿命迴響觸發：源自 ${game.relicState.activeDelayedSource}`, { variant: 'warn', durationMs: 3600 });
  }
  persist();
  render();
}

function handleLeaveMarket(): void {
  if (!game) return;
  const next = closeStarMarket(game);
  if (next === 'ADVANCE_YEAR') {
    // 強制星市關閉後，若尚未完成第 4 年小限試煉，立即觸發
    if (game.currentYearIndex === 3 && !game.flags.includes('mid-boss-y4-done')) {
      proceedAfterResolution();
      return;
    }
    doAdvanceYear();
    return;
  }
  persist();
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
      onSelectPalace: handleSelectPalace,
      onChoice: handleChoice,
      onFreeAction: handleFreeAction,
      onReroll: () => {
        if (rerollCurrentEvent(g)) {
          persist();
          render();
          const doubleCrit = g.relicState?.tanlangDoubleCritEventId === g.currentEvent?.id;
          showToast(
            doubleCrit ? '已消耗 1 次重抽天機；貪狼博弈觸發：高難事件大成功獎勵 ×2！' : '已消耗 1 次重抽天機。',
            { variant: doubleCrit ? 'success' : 'info', durationMs: doubleCrit ? 3200 : 2000 }
          );
        } else {
          showToast('沒有可用的重抽次數。', { variant: 'warn' });
        }
      },
      onActivateZiwei: () => {
        const res = activateZiweiEdict(g);
        persist();
        render();
        showToast(res.message, { variant: res.ok ? 'success' : 'warn', durationMs: 4200 });
      },
      onToggleKarmaBond: () => {
        const armed = toggleKarmaBond(g);
        persist();
        render();
        showToast(
          armed ? '業力債券已上膛：下次檢定透支 15 健康並鎖定大成功！' : '已取消業力透支。',
          { variant: armed ? 'warn' : 'info', durationMs: 2400 }
        );
      },
      onToggleTianjiBlind: () => {
        const blind = toggleTianjiBlind(g);
        persist();
        render();
        showToast(
          blind ? '盲測模式開啟：隱藏勝率百分比與算式，大成功門檻放寬 +12%。' : '已恢復一般檢定顯示。',
          { variant: blind ? 'success' : 'info', durationMs: 2400 }
        );
      },
      onSetFateWager: (wagerType: FateWagerType, vitalityTarget?: 'HP' | 'SAN') => {
        const res = setFateWager(g, wagerType, vitalityTarget);
        persist();
        render();
        if (!res.ok) showToast(res.message, { variant: 'warn', durationMs: 2600 });
      },
      onActivateNatalSkill: () => {
        const res = activateNatalSkill(g);
        if (res.ok) sfxActiveSkill();
        persist();
        render();
        showToast(res.message, { variant: res.ok ? 'success' : 'warn', durationMs: 3600 });
      },
      onMarketMutated: () => {
        persist();
        render();
      },
      onLeaveMarket: handleLeaveMarket,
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
      const isEarlyEnding = Boolean(ending.condition.earlyTrigger);
      if (!isEarlyEnding) {
        const newMax = unlockNextAscension(g.ascensionLevel ?? 0);
        if (newMax > (g.ascensionLevel ?? 0)) {
          showToast(`解鎖全新難度：天劫 ${newMax}！`, { variant: 'success', durationMs: 4800 });
        }
      }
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
        lifePalaceStars: g.profile.lifePalaceStars,
        ascensionLevel: g.ascensionLevel ?? 0,
        bossConquered: g.flags.includes('karma_boss_conquered')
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
ensureAstroBackground();
applyTheme(loadSavedTheme());
applyScenarioAttr('taipei-2027');

document.addEventListener('pointerdown', () => unlockAudio(), { once: true });
render();
