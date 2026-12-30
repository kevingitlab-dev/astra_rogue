/** 全站彈窗／抽屜焦點陷阱、背景 inert 鎖定與開啟防呆管理。 */

const APP_ID = 'app';
const LOCK_CLASS = 'modal-lock';
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

export interface ModalLockHandle {
  release: () => void;
}

function getAppRoot(): HTMLElement | null {
  return document.getElementById(APP_ID);
}

function getFocusable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(el => {
    if (el.offsetParent === null && el !== document.activeElement) return false;
    return !el.hasAttribute('inert') && el.getAttribute('aria-hidden') !== 'true';
  });
}

function syncBackgroundInert(): void {
  const app = getAppRoot();
  const hasLockedModal = document.querySelector(`.${LOCK_CLASS}`) !== null;
  if (app) {
    if (hasLockedModal) {
      app.setAttribute('inert', '');
      app.setAttribute('aria-hidden', 'true');
    } else {
      app.removeAttribute('inert');
      app.removeAttribute('aria-hidden');
    }
  }
  document.body.classList.toggle('no-scroll', hasLockedModal);
}

export function focusExistingModal(selector: string): boolean {
  const existing = document.querySelector<HTMLElement>(selector);
  if (!existing) return false;
  const target = getFocusable(existing)[0];
  if (target) target.focus();
  return true;
}

/**
 * 將彈窗掛載到 document.body 頂層，以同步 reflow 取代 rAF 觸發轉場，
 * 鎖定背景 #app 焦點並啟用 Tab / Shift+Tab 循環焦點陷阱。
 */
export function mountLockedModal(
  overlay: HTMLElement,
  opts: {
    activeClass: 'visible' | 'open';
    initialFocus?: HTMLElement | null;
    onEscape?: () => void;
  }
): ModalLockHandle {
  const previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  overlay.classList.add(LOCK_CLASS);
  document.body.appendChild(overlay);
  syncBackgroundInert();

  // 同步強制重排，確保 transition 立即從頂層正確繪製而非卡在 opacity: 0
  void overlay.offsetHeight;
  overlay.classList.add(opts.activeClass);

  const onKeyDown = (e: KeyboardEvent): void => {
    // 僅最上層（最後一個 modal-lock）處理鍵盤事件
    const allLocks = document.querySelectorAll<HTMLElement>(`.${LOCK_CLASS}`);
    if (allLocks[allLocks.length - 1] !== overlay) return;

    if (e.key === 'Escape' && opts.onEscape) {
      e.preventDefault();
      opts.onEscape();
      return;
    }

    if (e.key !== 'Tab') return;
    const focusables = getFocusable(overlay);
    if (focusables.length === 0) {
      e.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (e.shiftKey) {
      if (!active || active === first || !overlay.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (!active || active === last || !overlay.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  document.addEventListener('keydown', onKeyDown, true);

  const target = opts.initialFocus ?? getFocusable(overlay)[0];
  if (target) target.focus();

  let released = false;
  return {
    release: () => {
      if (released) return;
      released = true;
      document.removeEventListener('keydown', onKeyDown, true);
      overlay.classList.remove(LOCK_CLASS);
      syncBackgroundInert();
      if (previousActive && previousActive.isConnected) {
        previousActive.focus();
      }
    }
  };
}
