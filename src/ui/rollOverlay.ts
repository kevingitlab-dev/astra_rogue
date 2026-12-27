import type { GameState, OutcomeTier, ResourceKey } from '../types/game';
import { playCrit, playFail, playRollTick } from '../audio/synthSfx';
import { getRelic } from '../data/relics';
import { buildRelicCard } from './relicPopover';
import { icon } from './icons';

const TIER_TEXT: Record<OutcomeTier, string> = {
  CRIT: '大成功！',
  SUCCESS: '成功',
  PARTIAL: '勉強達成…',
  FAIL: '翻車…'
};

const RESOURCE_LABEL: Record<ResourceKey, string> = { CASH: 'CASH', HP: 'HP', SAN: 'SAN', REP: 'REP' };

export interface RollOverlayHandle {
  show: () => void;
}

/** 0.6 秒星盤流光檢定動畫＋資源飄字；結束後顯示結果卡。 */
export function playRollOverlay(state: GameState, onContinue: () => void): void {
  const res = state.lastResolution;
  if (!res) { onContinue(); return; }

  const overlay = document.createElement('div');
  overlay.className = 'roll-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  // 星盤流光
  const disc = document.createElement('div');
  disc.className = 'roll-disc';
  const inner = document.createElement('div');
  inner.className = 'roll-disc-inner';
  const starWrap = document.createElement('span');
  starWrap.className = 'roll-disc-star';
  starWrap.appendChild(icon('star', 48));
  inner.appendChild(starWrap);
  disc.appendChild(inner);
  overlay.appendChild(disc);

  const status = document.createElement('div');
  status.className = 'roll-status';
  status.textContent = res.isAiGenerated ? 'AI 說書人裁判中…' : '星盤流光運算中…';
  overlay.appendChild(status);

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));

  // 0.6 秒內連續 tick
  let tick = 0;
  const tickTimer = window.setInterval(() => {
    playRollTick(tick);
    tick += 1;
  }, 60);

  window.setTimeout(() => {
    window.clearInterval(tickTimer);
    if (res.tier === 'CRIT' && !res.isAiGenerated) playCrit();
    else if (res.tier === 'FAIL') playFail();

    disc.remove();
    status.remove();

    // 結果面板
    const panel = document.createElement('div');
    panel.className = `roll-result tier-${res.tier.toLowerCase()}`;

    const tierEl = document.createElement('div');
    tierEl.className = 'roll-tier';
    tierEl.textContent = TIER_TEXT[res.tier];
    panel.appendChild(tierEl);

    if (!res.isAiGenerated && res.successRate >= 0) {
      const meta = document.createElement('div');
      meta.className = 'roll-meta';
      meta.textContent = `擲骰 ${res.rollValue.toFixed(1)} / 成功率 ${res.successRate}%`;
      panel.appendChild(meta);
    }

    const outcomeText = document.createElement('p');
    outcomeText.className = 'roll-outcome';
    outcomeText.textContent = res.outcome.text;
    panel.appendChild(outcomeText);

    // 資源飄字 chips
    const deltas = Object.entries(res.outcome.resourceDelta) as Array<[ResourceKey, number]>;
    if (deltas.length > 0) {
      const row = document.createElement('div');
      row.className = 'roll-deltas';
      for (const [key, value] of deltas) {
        if (!value) continue;
        const chip = document.createElement('span');
        chip.className = `float-chip ${value >= 0 ? 'positive' : 'negative'}`;
        chip.textContent = `${value >= 0 ? '+' : ''}${value} ${RESOURCE_LABEL[key]}`;
        chip.style.animationDelay = `${row.children.length * 120}ms`;
        row.appendChild(chip);
      }
      panel.appendChild(row);
    }

    if (res.outcome.addRelicId) {
      const relic = getRelic(res.outcome.addRelicId);
      if (relic) {
        const grant = document.createElement('div');
        grant.className = 'roll-relic-grant';
        grant.appendChild(buildRelicCard(relic, { compact: true }));
        panel.appendChild(grant);
      }
    }
    if (res.outcome.awakenKarma) {
      const awaken = document.createElement('div');
      awaken.className = 'roll-awaken';
      awaken.appendChild(icon('karmaWheel', 18));
      const awakenText = document.createElement('span');
      awakenText.textContent = '化忌覺醒！命運的劇本正在改寫……';
      awaken.appendChild(awakenText);
      panel.appendChild(awaken);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary roll-continue';
    btn.textContent = '繼續命運旅程';
    btn.addEventListener('click', () => {
      overlay.classList.remove('visible');
      window.setTimeout(() => overlay.remove(), 240);
      onContinue();
    });
    panel.appendChild(btn);

    overlay.appendChild(panel);
    btn.focus();
  }, 600);
}
