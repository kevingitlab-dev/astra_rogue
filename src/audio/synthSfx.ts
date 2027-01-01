/**
 * 純 Web Audio API 合成音效 — 零音檔、單例 AudioContext、靜音開關。
 */

let ctx: AudioContext | null = null;
let muted = false;

const MUTE_KEY = 'astra-rogue-muted';

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function isMuted(): boolean {
  if (typeof localStorage !== 'undefined') {
    return localStorage.getItem(MUTE_KEY) === '1';
  }
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(MUTE_KEY, value ? '1' : '0'); } catch { /* 私密模式 */ }
  }
}

export function toggleMuted(): boolean {
  const next = !isMuted();
  setMuted(next);
  return next;
}

/** 首次使用者手勢時呼叫，解鎖 AudioContext。 */
export function unlockAudio(): void {
  getContext();
}

function now(c: AudioContext): number { return c.currentTime; }

function envGain(c: AudioContext, peak: number, start: number, attack: number, decay: number): GainNode {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(peak, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
  g.connect(c.destination);
  return g;
}

function tone(c: AudioContext, type: OscillatorType, freq: number, start: number, duration: number, peak = 0.22, freqEnd?: number): void {
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (freqEnd !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + duration);
  const g = envGain(c, peak, start, 0.005, duration);
  osc.connect(g);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

/** 60ms 白噪音經 highpass 1800Hz 快速衰減 — 翻牌。 */
export function playCardFlip(): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  const bufferSize = Math.floor(c.sampleRate * 0.06);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 1800;
  const g = c.createGain();
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t);
  src.stop(t + 0.075);
}

/** triangle 振盪器 600 + step*35 Hz、35ms — 檢定滾動 tick。 */
export function playRollTick(step: number): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  tone(c, 'triangle', 600 + step * 35, t, 0.035, 0.16);
}

/** 4 音符 sine 琶音 523.25 → 659.25 → 783.99 → 1046.50 Hz（間隔 70ms，尾音 350ms）— 大成功。 */
export function playCrit(): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    const isLast = i === notes.length - 1;
    tone(c, 'sine', f, t + i * 0.07, isLast ? 0.35 : 0.09, 0.26);
  });
}

/** sawtooth 經低通 400Hz + 低頻震音，220Hz 滑降至 110Hz（360ms）— 失敗。 */
export function playFail(): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, t);
  osc.frequency.exponentialRampToValueAtTime(110, t + 0.36);
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 380;
  const g = envGain(c, 0.25, t, 0.01, 0.36);
  osc.connect(filter).connect(g);
  osc.start(t);
  osc.stop(t + 0.4);
  // 低沉共振底音
  tone(c, 'sine', 95, t, 0.34, 0.24, 52);
}

/** 柔和星磬定音 — 成功／勉強達成。 */
export function playSoftChime(isPartial = false): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  if (isPartial) {
    tone(c, 'triangle', 440, t, 0.16, 0.16);
    tone(c, 'sine', 392, t + 0.09, 0.26, 0.14);
  } else {
    tone(c, 'sine', 523.25, t, 0.16, 0.18);
    tone(c, 'sine', 659.25, t + 0.08, 0.28, 0.18);
  }
}

/** 結局凱旋：SSS/S/HIDDEN 大七和弦上行；A/B 溫暖大三和弦；C 小調緩慢下行。 */
export function playEndingFanfare(rank: string): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  const upper = ['SSS', 'S', 'HIDDEN'];
  const mid = ['A', 'B'];
  if (upper.includes(rank)) {
    // 大七和弦上行：C4 E4 G4 B4 C5 E5
    const seq = [261.63, 329.63, 392.0, 493.88, 523.25, 659.25];
    seq.forEach((f, i) => tone(c, 'sine', f, t + i * 0.12, i === seq.length - 1 ? 0.6 : 0.14, 0.24));
    tone(c, 'triangle', 130.81, t, 0.9, 0.14);
  } else if (mid.includes(rank)) {
    // 溫暖大三和弦：C4 E4 G4 C5
    const seq = [261.63, 329.63, 392.0, 523.25];
    seq.forEach((f, i) => tone(c, 'sine', f, t + i * 0.16, i === seq.length - 1 ? 0.55 : 0.18, 0.22));
  } else {
    // 小調緩慢下行：A4 F4 D4 A3
    const seq = [440.0, 349.23, 293.66, 220.0];
    seq.forEach((f, i) => tone(c, 'triangle', f, t + i * 0.28, i === seq.length - 1 ? 0.7 : 0.3, 0.2));
  }
}

/** v2.0：清脆玉石落盤聲（點擊星盤宮位）。 */
export function sfxPalaceSelect(): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  tone(c, 'sine', 980, t, 0.14, 0.16);
  tone(c, 'sine', 1480, t + 0.015, 0.2, 0.11);
}

/** v2.0：低頻金屬撥弦聲（切換天機介入加注）。 */
export function sfxWagerToggle(): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  const osc = c.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(175, t);
  osc.frequency.exponentialRampToValueAtTime(115, t + 0.18);
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 620;
  const g = envGain(c, 0.22, t, 0.008, 0.2);
  osc.connect(filter).connect(g);
  osc.start(t);
  osc.stop(t + 0.24);
}

/** v2.0：古銅錢清響（星市購買／出售）。 */
export function sfxMarketBuy(): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  tone(c, 'sine', 2150, t, 0.11, 0.12);
  tone(c, 'sine', 3220, t + 0.055, 0.22, 0.1);
}

/** v2.0：和弦共鳴升頻音（施放本命主動技）。 */
export function sfxActiveSkill(): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  const chord: Array<[number, number]> = [[330, 440], [440, 554.37], [659.25, 880]];
  chord.forEach(([startF, endF], i) => {
    tone(c, 'triangle', startF, t + i * 0.035, 0.42, 0.14, endF);
  });
}

/** v2.0：低沉鼓點雙擊（進入第 4 年小限或第 10 年大劫）。 */
export function sfxBossWarning(): void {
  if (isMuted()) return;
  const c = getContext(); if (!c) return;
  const t = now(c);
  tone(c, 'sine', 115, t, 0.22, 0.3, 42);
  tone(c, 'triangle', 76, t, 0.14, 0.18, 38);
  tone(c, 'sine', 115, t + 0.18, 0.28, 0.34, 42);
  tone(c, 'triangle', 76, t + 0.18, 0.16, 0.2, 38);
}

