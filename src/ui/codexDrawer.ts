import type { EndingRank } from '../types/game';
import { ENDINGS } from '../data/endings';
import { RELICS } from '../data/relics';
import { loadCodex, exportCodexJson, importCodexJson, softDeleteSave, restoreSoftDeletedSave, purgeTrash } from '../engine/storage';
import { showToast } from './toast';
import { icon, withIcon } from './icons';
import { focusExistingModal, mountLockedModal } from './modalFocus';

export interface CodexDrawerCallbacks {
  onSaveDeleted: () => void;
}

const RANK_ORDER: EndingRank[] = ['SSS', 'S', 'A', 'B', 'C', 'HIDDEN'];
const RARITY_LABEL: Record<string, string> = {
  COMMON: '尋常', RARE: '稀有', EPIC: '史詩', AWAKENED: '覺醒'
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function downloadText(filename: string, text: string, mime = 'application/json'): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** 命運圖鑑抽屜：16 結局 + 遺物收集進度 + 備份管理（軟刪除 5 秒復原）。 */
export function openCodexDrawer(callbacks: CodexDrawerCallbacks): () => void {
  if (focusExistingModal('.drawer-overlay')) return () => undefined;

  const codex = loadCodex();
  const unlockedEndings = new Set(codex.unlockedEndingIds);
  const unlockedRelics = new Set(codex.unlockedRelicIds);

  const overlay = el('div', 'drawer-overlay');
  const drawer = el('aside', 'codex-drawer');
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-label', '命運圖鑑');

  const header = el('div', 'drawer-header');
  header.appendChild(el('h2', undefined, '命運圖鑑'));
  const close = el('button', 'drawer-close');
  close.type = 'button';
  close.setAttribute('aria-label', '關閉');
  close.appendChild(icon('close', 24));
  header.appendChild(close);
  drawer.appendChild(header);

  // 分頁
  const tabs = el('div', 'drawer-tabs');
  const endingTab = el('button', 'drawer-tab active', `結局 ${unlockedEndings.size}/${ENDINGS.length}`);
  const relicTab = el('button', 'drawer-tab', `遺物 ${unlockedRelics.size}/${RELICS.length}`);
  const backupTab = el('button', 'drawer-tab', '備份管理');
  tabs.append(endingTab, relicTab, backupTab);
  drawer.appendChild(tabs);

  const body = el('div', 'drawer-body');
  drawer.appendChild(body);

  const endingPanel = el('div', 'drawer-panel');
  const sorted = [...ENDINGS].sort((a, b) => RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank) || b.priority - a.priority);
  for (const ending of sorted) {
    const unlocked = unlockedEndings.has(ending.id);
    const item = el('div', `codex-item ${unlocked ? 'unlocked' : 'locked'} rank-${ending.rank.toLowerCase()}`);
    const badge = el('div', 'codex-rank', unlocked ? ending.rank : '？');
    const info = el('div', 'codex-info');
    info.append(
      el('div', 'codex-title', unlocked ? ending.title : '？？？？？？'),
      el('div', 'codex-sub', unlocked ? ending.subtitle : '尚未達成此結局')
    );
    item.append(badge, info);
    endingPanel.appendChild(item);
  }

  const relicPanel = el('div', 'drawer-panel');
  relicPanel.style.display = 'none';
  for (const relic of RELICS) {
    const unlocked = unlockedRelics.has(relic.id);
    const item = el('div', `codex-item relic-item ${unlocked ? 'unlocked' : 'locked'} rarity-${relic.rarity.toLowerCase()}`);
    const relicIcon = el('div', 'codex-relic-icon', unlocked ? relic.icon : '?');
    const info = el('div', 'codex-info');
    const rarityLabel = RARITY_LABEL[relic.rarity] ?? relic.rarity;
    info.append(
      el('div', 'codex-title', unlocked ? relic.name : '？？？？？'),
      el('div', 'codex-sub', unlocked ? relic.description : `${rarityLabel}級遺物，尚未取得`)
    );
    item.append(relicIcon, info);
    relicPanel.appendChild(item);
  }

  const backupPanel = el('div', 'drawer-panel');
  backupPanel.style.display = 'none';
  const backupText = el('p', 'backup-desc', '命運圖鑑僅存於此裝置的 localStorage。匯出 JSON 可備份或轉移到其他瀏覽器；匯入時會與現有紀錄合併（聯集），不會覆蓋。');
  const exportBtn = el('button', 'btn btn-primary');
  withIcon(exportBtn, 'download', '匯出圖鑑備份（JSON）');
  exportBtn.type = 'button';
  exportBtn.addEventListener('click', () => {
    downloadText('astra-rogue-codex-backup.json', exportCodexJson());
    showToast('備份已下載。', { variant: 'success' });
  });
  const importLabel = el('label', 'btn btn-ghost import-label');
  withIcon(importLabel, 'scroll', '匯入圖鑑備份');
  const importInput = document.createElement('input');
  importInput.type = 'file';
  importInput.accept = 'application/json,.json';
  importInput.className = 'visually-hidden';
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = importCodexJson(text);
    showToast(result.message, { variant: result.ok ? 'success' : 'danger', durationMs: 6000 });
    importInput.value = '';
    if (result.ok) { closeDrawer(); }
  });
  importLabel.appendChild(importInput);

  const deleteBtn = el('button', 'btn btn-danger', '刪除遊戲存檔');
  deleteBtn.type = 'button';
  deleteBtn.addEventListener('click', () => {
    const stamp = softDeleteSave();
    if (stamp === 0) { showToast('目前沒有存檔可刪除。', { variant: 'warn' }); return; }
    showToast('存檔已刪除（5 秒內可復原）。', {
      variant: 'danger',
      durationMs: 5000,
      actionLabel: '復原',
      onAction: () => {
        const ok = restoreSoftDeletedSave();
        showToast(ok ? '存檔已復原。' : '復原失敗或已逾時。', { variant: ok ? 'success' : 'danger' });
        if (ok) callbacks.onSaveDeleted();
      }
    });
    window.setTimeout(() => purgeTrash(), 5100);
    callbacks.onSaveDeleted();
    closeDrawer();
  });

  const runsBox = el('div', 'backup-runs');
  runsBox.appendChild(el('h3', 'backup-runs-title', `通關紀錄（${codex.completedRuns.length}）`));
  if (codex.completedRuns.length === 0) {
    runsBox.appendChild(el('p', 'backup-empty', '還沒有通關紀錄。去寫下你的第一段傳奇吧。'));
  } else {
    for (const run of codex.completedRuns.slice(0, 8)) {
      const row = el('div', 'backup-run-row');
      const date = new Date(run.finishedAt);
      row.append(
        el('span', 'run-rank', run.rank),
        el('span', 'run-ending', run.endingTitle),
        el('span', 'run-date', `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`)
      );
      runsBox.appendChild(row);
    }
  }

  backupPanel.append(backupText, exportBtn, importLabel, deleteBtn, runsBox);
  body.append(endingPanel, relicPanel, backupPanel);

  const panelFor: Record<string, HTMLElement> = { ending: endingPanel, relic: relicPanel, backup: backupPanel };
  const tabFor: Record<string, HTMLButtonElement> = { ending: endingTab, relic: relicTab, backup: backupTab };
  for (const key of ['ending', 'relic', 'backup'] as const) {
    tabFor[key].addEventListener('click', () => {
      for (const k of Object.keys(panelFor)) {
        panelFor[k].style.display = k === key ? '' : 'none';
        tabFor[k as keyof typeof tabFor].classList.toggle('active', k === key);
      }
    });
  }

  overlay.appendChild(drawer);

  let closed = false;
  const lock = mountLockedModal(overlay, {
    activeClass: 'open',
    initialFocus: close,
    onEscape: closeDrawer
  });

  function closeDrawer(): void {
    if (closed) return;
    closed = true;
    overlay.classList.remove('open');
    lock.release();
    window.setTimeout(() => overlay.remove(), 260);
  }
  close.addEventListener('click', closeDrawer);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeDrawer(); });

  return closeDrawer;
}
