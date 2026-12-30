import type { GameState, OutcomeTier, ResourceKey, StatKey } from '../types/game';
import { playCrit, playFail, playRollTick, playSoftChime } from '../audio/synthSfx';
import { getRelic } from '../data/relics';
import { buildRelicCard } from './relicPopover';
import { icon, type IconName } from './icons';
import { mountLockedModal } from './modalFocus';
import { RESOURCE_LABEL, STAT_LABEL } from '../engine/gameEngine';

const TIER_TEXT: Record<OutcomeTier, string> = {
  CRIT: '大成功！',
  SUCCESS: '成功',
  PARTIAL: '勉強達成…',
  FAIL: '翻車…'
};

const RESOURCE_ICON: Record<ResourceKey, IconName> = {
  CASH: 'cash',
  HP: 'heart',
  SAN: 'brain',
  REP: 'megaphone'
};

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r];
}

function arcPath(cx: number, cy: number, r: number, startPct: number, endPct: number): string {
  const s = Math.max(0, Math.min(100, startPct));
  const e = Math.max(0, Math.min(100, endPct));
  if (e <= s) return '';
  if (e - s >= 99.9) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`;
  }
  const [x1, y1] = polar(cx, cy, r, s * 3.6);
  const [x2, y2] = polar(cx, cy, r, e * 3.6);
  const large = e - s > 50 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function buildAstrolabeSvg(critEnd: number, successEnd: number, partialEnd: number): {
  wrap: HTMLDivElement;
  outerTick: SVGGElement;
  needle: SVGGElement;
} {
  const wrap = document.createElement('div');
  wrap.className = 'astrolabe-dial';

  const ticks: string[] = [];
  for (let i = 0; i < 40; i++) {
    const isMajor = i % 5 === 0;
    const [x1, y1] = polar(120, 120, isMajor ? 102 : 107, i * 9);
    const [x2, y2] = polar(120, 120, 114, i * 9);
    ticks.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" stroke-width="${isMajor ? 1.8 : 0.9}" stroke-opacity="${isMajor ? 0.72 : 0.35}"/>`);
  }

  const labelPos = (startPct: number, endPct: number, text: string) => {
    if (endPct - startPct < 10) return '';
    const mid = (startPct + endPct) / 2;
    const [lx, ly] = polar(120, 120, 62, mid * 3.6);
    return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="central" class="dial-sector-label">${text}</text>`;
  };

  const sectors = [
    { d: arcPath(120, 120, 86, 0, critEnd), cls: 'dial-arc-crit' },
    { d: arcPath(120, 120, 86, critEnd, successEnd), cls: 'dial-arc-success' },
    { d: arcPath(120, 120, 86, successEnd, partialEnd), cls: 'dial-arc-partial' },
    { d: arcPath(120, 120, 86, partialEnd, 100), cls: 'dial-arc-fail' }
  ]
    .filter(s => s.d)
    .map(s => `<path d="${s.d}" fill="none" stroke-width="18" class="${s.cls}" />`)
    .join('');

  wrap.innerHTML = `
    <svg viewBox="0 0 240 240" class="astrolabe-svg" aria-hidden="true">
      <circle cx="120" cy="120" r="114" fill="none" stroke="currentColor" stroke-opacity="0.22" stroke-width="1"/>
      <circle cx="120" cy="120" r="98" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1"/>
      <g class="dial-outer-ticks">${ticks.join('')}</g>
      <circle cx="120" cy="120" r="86" fill="none" stroke="currentColor" stroke-opacity="0.1" stroke-width="18"/>
      ${sectors}
      ${labelPos(0, critEnd, '大成')}
      ${labelPos(critEnd, successEnd, '成功')}
      ${labelPos(successEnd, partialEnd, '勉強')}
      ${labelPos(partialEnd, 100, '翻車')}
      <circle cx="120" cy="120" r="36" class="dial-core"/>
      <g class="dial-needle">
        <polygon points="120,16 113,122 127,122" class="dial-needle-tip"/>
        <line x1="120" y1="120" x2="120" y2="148" stroke="currentColor" stroke-width="2" stroke-opacity="0.45"/>
        <circle cx="120" cy="120" r="8" class="dial-needle-hub"/>
      </g>
    </svg>
  `;

  return {
    wrap,
    outerTick: wrap.querySelector('.dial-outer-ticks') as SVGGElement,
    needle: wrap.querySelector('.dial-needle') as SVGGElement
  };
}

function spawnCritParticles(parent: HTMLElement): void {
  const burst = document.createElement('div');
  burst.className = 'crit-burst-layer';
  burst.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('span');
    p.className = 'crit-particle';
    const angle = (360 / 20) * i + (Math.random() * 10 - 5);
    const dist = 70 + Math.random() * 90;
    const rad = (angle * Math.PI) / 180;
    p.style.setProperty('--dx', `${Math.round(Math.cos(rad) * dist)}px`);
    p.style.setProperty('--dy', `${Math.round(Math.sin(rad) * dist)}px`);
    p.style.animationDelay = `${Math.round(Math.random() * 90)}ms`;
    burst.appendChild(p);
  }
  parent.appendChild(burst);
}

/** 計算與判定 tier 精準一致的指針停靠角度（避免浮點邊界跨區）。 */
function computeNeedleAngle(rollValue: number, critEnd: number, successEnd: number, partialEnd: number, tier: OutcomeTier): number {
  let clamped = Math.max(0.5, Math.min(99.5, rollValue));
  if (tier === 'CRIT' && critEnd > 1) clamped = Math.min(Math.max(1, clamped), critEnd - 0.8);
  else if (tier === 'SUCCESS' && successEnd > critEnd + 1) clamped = Math.min(Math.max(critEnd + 0.8, clamped), successEnd - 0.8);
  else if (tier === 'PARTIAL' && partialEnd > successEnd + 1) clamped = Math.min(Math.max(successEnd + 0.8, clamped), partialEnd - 0.8);
  else if (tier === 'FAIL' && partialEnd < 99) clamped = Math.max(partialEnd + 0.8, clamped);
  return 720 + clamped * 3.6;
}

/** 星軌指針定盤檢定動畫＋四段結果反饋（大成功金塵／翻車微震）＋資源飄字。 */
export function playRollOverlay(state: GameState, onContinue: () => void): void {
  const res = state.lastResolution;
  if (!res) { onContinue(); return; }

  const overlay = document.createElement('div');
  overlay.className = 'roll-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '檢定結果');

  const isCheck = !res.isAiGenerated && res.successRate >= 0 && res.rollValue >= 0 && res.successRate < 100;
  const critEnd = Math.max(0, Math.min(res.successRate, res.critRate ?? res.successRate * 0.22));
  const successEnd = Math.max(critEnd, Math.min(100, res.successRate));
  const partialEnd = res.noPartial ? successEnd : Math.min(100, successEnd + 12);

  const stage = document.createElement('div');
  stage.className = 'roll-stage';

  let outerTick: SVGGElement | null = null;
  let needle: SVGGElement | null = null;
  if (isCheck) {
    const dial = buildAstrolabeSvg(critEnd, successEnd, partialEnd);
    outerTick = dial.outerTick;
    needle = dial.needle;
    stage.appendChild(dial.wrap);
  } else {
    const disc = document.createElement('div');
    disc.className = 'roll-disc';
    const inner = document.createElement('div');
    inner.className = 'roll-disc-inner';
    const starWrap = document.createElement('span');
    starWrap.className = 'roll-disc-star';
    starWrap.appendChild(icon('star', 48));
    inner.appendChild(starWrap);
    disc.appendChild(inner);
    stage.appendChild(disc);
  }

  const status = document.createElement('div');
  status.className = 'roll-status';
  status.textContent = res.isAiGenerated ? 'AI 說書人裁判中…' : isCheck ? '星軌指針定盤中…' : '命盤定局中…';
  stage.appendChild(status);
  overlay.appendChild(stage);

  const lock = mountLockedModal(overlay, {
    activeClass: 'visible'
  });

  // 啟動指針與刻度減速旋轉
  const animMs = isCheck ? 920 : 520;
  if (isCheck && needle && outerTick) {
    const finalAngle = computeNeedleAngle(res.rollValue, critEnd, successEnd, partialEnd, res.tier);
    void needle.getBoundingClientRect();
    needle.style.transition = `transform ${animMs}ms cubic-bezier(0.12, 0.84, 0.18, 1)`;
    needle.style.transform = `rotate(${finalAngle}deg)`;
    outerTick.style.transition = `transform ${animMs}ms cubic-bezier(0.12, 0.84, 0.18, 1)`;
    outerTick.style.transform = 'rotate(-240deg)';
  }

  // 由快漸慢的 tick 音效
  const tickTimers: number[] = [];
  const tickSchedule = isCheck ? [0, 65, 135, 215, 305, 410, 535, 680, 825] : [0, 75, 155, 240, 335, 430];
  tickSchedule.forEach((delay, idx) => {
    tickTimers.push(window.setTimeout(() => playRollTick(idx), delay));
  });

  window.setTimeout(() => {
    tickTimers.forEach(id => window.clearTimeout(id));
    status.textContent = `定盤・${TIER_TEXT[res.tier]}`;
    status.classList.add(`tier-text-${res.tier.toLowerCase()}`);

    if (!isCheck) {
      const disc = stage.querySelector('.roll-disc');
      disc?.remove();
    }

    if (res.tier === 'CRIT') {
      playCrit();
      spawnCritParticles(stage);
    } else if (res.tier === 'FAIL') {
      playFail();
      overlay.classList.add('screen-shake');
      window.setTimeout(() => overlay.classList.remove('screen-shake'), 380);
    } else {
      playSoftChime(res.tier === 'PARTIAL');
    }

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
      if (isCheck) {
        meta.textContent = `星軌落點 ${res.rollValue.toFixed(1)} ／ 成功率 ${res.successRate}%（大成功 ≤ ${critEnd.toFixed(1)}）`;
      } else {
        meta.textContent = res.tier === 'CRIT' ? '天命鎖定・必成大成功' : '確定結果・無須擲骰';
      }
      panel.appendChild(meta);
    }

    const outcomeText = document.createElement('p');
    outcomeText.className = 'roll-outcome';
    outcomeText.textContent = res.outcome.text;
    panel.appendChild(outcomeText);

    // 遺物／規則觸發筆記
    if (res.notes && res.notes.length > 0) {
      const noteList = document.createElement('div');
      noteList.className = 'roll-notes';
      for (const note of res.notes) {
        const tag = document.createElement('span');
        tag.className = 'roll-note-chip';
        tag.textContent = note;
        noteList.appendChild(tag);
      }
      panel.appendChild(noteList);
    }

    // 資源飄字 chips（全中文＋圖示）
    const deltas = (Object.entries(res.outcome.resourceDelta) as Array<[ResourceKey, number]>).filter(([, v]) => Boolean(v));
    if (deltas.length > 0) {
      const row = document.createElement('div');
      row.className = 'roll-deltas';
      for (const [key, value] of deltas) {
        const chip = document.createElement('span');
        chip.className = `float-chip ${value >= 0 ? 'positive' : 'negative'}`;
        chip.appendChild(icon(RESOURCE_ICON[key], 16));
        const txt = document.createElement('span');
        const unit = key === 'CASH' ? state.currencyUnit : '';
        txt.textContent = `${RESOURCE_LABEL[key]} ${value >= 0 ? '+' : ''}${value}${unit}`;
        chip.appendChild(txt);
        chip.style.animationDelay = `${row.children.length * 100}ms`;
        row.appendChild(chip);
      }
      panel.appendChild(row);
    }

    // 屬性變化（若有）
    if (res.outcome.statDelta) {
      const statDeltas = (Object.entries(res.outcome.statDelta) as Array<[StatKey, number]>).filter(([, v]) => Boolean(v));
      if (statDeltas.length > 0) {
        const sRow = document.createElement('div');
        sRow.className = 'roll-deltas';
        for (const [sk, sv] of statDeltas) {
          const chip = document.createElement('span');
          chip.className = `float-chip ${sv >= 0 ? 'positive' : 'negative'}`;
          chip.textContent = `${STAT_LABEL[sk]} ${sv >= 0 ? '+' : ''}${sv}`;
          sRow.appendChild(chip);
        }
        panel.appendChild(sRow);
      }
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
      lock.release();
      window.setTimeout(() => overlay.remove(), 240);
      onContinue();
    });
    panel.appendChild(btn);

    overlay.appendChild(panel);
    btn.focus();
  }, animMs);
}
