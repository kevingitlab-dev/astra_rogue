/** 高對比 Toast 系統（支援 5 秒軟刪除 Undo 按鈕）。所有文字以 textContent 渲染。 */

export interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
  variant?: 'info' | 'success' | 'warn' | 'danger';
}

let container: HTMLElement | null = null;

function ensureContainer(): HTMLElement {
  if (container && document.body.contains(container)) return container;
  container = document.createElement('div');
  container.className = 'toast-container';
  container.setAttribute('role', 'status');
  container.setAttribute('aria-live', 'polite');
  document.body.appendChild(container);
  return container;
}

export function showToast(message: string, options: ToastOptions = {}): void {
  const root = ensureContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast-${options.variant ?? 'info'}`;

  const text = document.createElement('span');
  text.className = 'toast-message';
  text.textContent = message;
  toast.appendChild(text);

  const duration = options.durationMs ?? 4200;

  const dismiss = () => {
    if (!toast.isConnected) return;
    toast.classList.add('toast-leaving');
    window.setTimeout(() => toast.remove(), 280);
  };

  if (options.actionLabel && options.onAction) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action';
    btn.textContent = options.actionLabel;
    btn.addEventListener('click', () => {
      options.onAction?.();
      dismiss();
    });
    toast.appendChild(btn);
  }

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.setAttribute('aria-label', '關閉');
  close.textContent = '×';
  close.addEventListener('click', dismiss);
  toast.appendChild(close);

  root.appendChild(toast);
  window.setTimeout(dismiss, duration);
}
