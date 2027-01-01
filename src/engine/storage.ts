import type { CodexStore, GameState } from '../types/game';
import { migrateGameState } from './gameEngine';

const SAVE_KEY = 'astra-rogue-save';
const TRASH_KEY = 'astra-rogue-save-trash';
const CODEX_KEY = 'astra-rogue-codex';
const BACKUP_KEY = 'astra-rogue-codex-backup';

const hasStorage = () => typeof localStorage !== 'undefined';

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}

/* ---------- 斷點存檔 ---------- */
export function saveGame(state: GameState): boolean {
  if (!hasStorage()) return false;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function loadGame(): GameState | null {
  if (!hasStorage()) return null;
  const parsed = safeParse<Partial<GameState>>(localStorage.getItem(SAVE_KEY));
  if (!parsed || !parsed.scenarioId || !parsed.profile) return null;
  return migrateGameState(parsed);
}

export function hasSave(): boolean {
  return hasStorage() && localStorage.getItem(SAVE_KEY) !== null;
}

/** 結局結算後清除進行中的存檔（圖鑑紀錄另存）。 */
export function clearSaveOnPlayerChoice(): void {
  if (!hasStorage()) return;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* 私密模式 */ }
}

/** 軟刪除：存檔移入垃圾桶並附時間戳，5 秒內可復原。 */
export function softDeleteSave(): number {
  if (!hasStorage()) return 0;
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) {
    const trash = { deletedAt: Date.now(), payload: raw };
    try { localStorage.setItem(TRASH_KEY, JSON.stringify(trash)); } catch { /* 垃圾桶滿則放棄 */ }
    localStorage.removeItem(SAVE_KEY);
    return Date.now();
  }
  return 0;
}

export function restoreSoftDeletedSave(): boolean {
  if (!hasStorage()) return false;
  const trash = safeParse<{ deletedAt: number; payload: string }>(localStorage.getItem(TRASH_KEY));
  if (!trash) return false;
  if (Date.now() - trash.deletedAt > 5000) { purgeTrash(); return false; }
  try {
    localStorage.setItem(SAVE_KEY, trash.payload);
    localStorage.removeItem(TRASH_KEY);
    return true;
  } catch { return false; }
}

export function purgeTrash(): void {
  if (!hasStorage()) return;
  localStorage.removeItem(TRASH_KEY);
}

/* ---------- 命運圖鑑 ---------- */
function emptyCodex(): CodexStore {
  return { unlockedEndingIds: [], unlockedRelicIds: [], maxAscensionUnlocked: 0, completedRuns: [] };
}

export function loadCodex(): CodexStore {
  if (!hasStorage()) return emptyCodex();
  const parsed = safeParse<CodexStore>(localStorage.getItem(CODEX_KEY));
  if (!parsed) return emptyCodex();
  const maxAsc = typeof parsed.maxAscensionUnlocked === 'number' && Number.isFinite(parsed.maxAscensionUnlocked)
    ? Math.max(0, Math.min(5, Math.floor(parsed.maxAscensionUnlocked)))
    : 0;
  return {
    unlockedEndingIds: Array.isArray(parsed.unlockedEndingIds) ? parsed.unlockedEndingIds : [],
    unlockedRelicIds: Array.isArray(parsed.unlockedRelicIds) ? parsed.unlockedRelicIds : [],
    maxAscensionUnlocked: maxAsc,
    completedRuns: Array.isArray(parsed.completedRuns) ? parsed.completedRuns : []
  };
}

function saveCodex(codex: CodexStore): boolean {
  if (!hasStorage()) return false;
  try { localStorage.setItem(CODEX_KEY, JSON.stringify(codex)); return true; } catch { return false; }
}

export function unlockEnding(endingId: string): void {
  const codex = loadCodex();
  if (!codex.unlockedEndingIds.includes(endingId)) {
    codex.unlockedEndingIds.push(endingId);
    saveCodex(codex);
  }
}

export function unlockRelics(relicIds: string[]): void {
  const codex = loadCodex();
  let changed = false;
  for (const id of relicIds) {
    if (!codex.unlockedRelicIds.includes(id)) { codex.unlockedRelicIds.push(id); changed = true; }
  }
  if (changed) saveCodex(codex);
}

/** 以目前最高已解鎖層級完成非早逝結局時，解鎖下一層天劫（最高 5）。 */
export function unlockNextAscension(clearedLevel: number): number {
  const codex = loadCodex();
  const currentMax = codex.maxAscensionUnlocked ?? 0;
  if (clearedLevel >= currentMax && currentMax < 5) {
    codex.maxAscensionUnlocked = Math.min(5, clearedLevel + 1);
    saveCodex(codex);
    return codex.maxAscensionUnlocked;
  }
  return currentMax;
}

export function recordCompletedRun(entry: CodexStore['completedRuns'][number]): void {
  const codex = loadCodex();
  codex.completedRuns.unshift(entry);
  codex.completedRuns = codex.completedRuns.slice(0, 50);
  saveCodex(codex);
}

/* ---------- JSON 匯入／匯出備份 ---------- */
export function exportCodexJson(): string {
  return JSON.stringify(loadCodex(), null, 2);
}

export interface ImportResult { ok: boolean; message: string }

export function importCodexJson(json: string): ImportResult {
  const parsed = safeParse<CodexStore>(json);
  if (!parsed) return { ok: false, message: 'JSON 格式錯誤，無法解析。' };
  const merged = loadCodex();
  const endingSet = new Set([...merged.unlockedEndingIds, ...(parsed.unlockedEndingIds ?? [])]);
  const relicSet = new Set([...merged.unlockedRelicIds, ...(parsed.unlockedRelicIds ?? [])]);
  merged.unlockedEndingIds = [...endingSet];
  merged.unlockedRelicIds = [...relicSet];
  merged.maxAscensionUnlocked = Math.max(
    merged.maxAscensionUnlocked ?? 0,
    typeof parsed.maxAscensionUnlocked === 'number' ? Math.max(0, Math.min(5, Math.floor(parsed.maxAscensionUnlocked))) : 0
  );
  const runs = [...(parsed.completedRuns ?? []), ...merged.completedRuns];
  const seen = new Set<string>();
  merged.completedRuns = runs.filter(r => {
    if (seen.has(r.runId)) return false;
    seen.add(r.runId);
    return true;
  }).slice(0, 50);
  if (!saveCodex(merged)) return { ok: false, message: '寫入 localStorage 失敗（空間不足？）。' };
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify(merged)); } catch { /* 備份副本非必要 */ }
  return { ok: true, message: `匯入成功：結局 ${merged.unlockedEndingIds.length} 種、遺物 ${merged.unlockedRelicIds.length} 件、最高天劫 ${merged.maxAscensionUnlocked}、通關紀錄 ${merged.completedRuns.length} 筆。` };
}

export function exportSaveJson(): string | null {
  if (!hasStorage()) return null;
  return localStorage.getItem(SAVE_KEY);
}

export function importSaveJson(json: string): ImportResult {
  const parsed = safeParse<Partial<GameState>>(json);
  if (!parsed || !parsed.version || !parsed.scenarioId || !parsed.profile) {
    return { ok: false, message: '存檔 JSON 驗證失敗（缺少 version／scenarioId／profile）。' };
  }
  const migrated = migrateGameState(parsed);
  if (!saveGame(migrated)) return { ok: false, message: '寫入 localStorage 失敗（空間不足？）。' };
  return { ok: true, message: '存檔匯入成功，即將載入。' };
}
