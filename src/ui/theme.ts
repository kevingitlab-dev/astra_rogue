import type { ScenarioId } from '../types/game';

export type ThemeMode = 'dark' | 'light';
export type ScenarioAttr = 'taipei-2027' | 'ming-commerce' | 'kowloon-2099';

const THEME_KEY = 'astra-rogue-theme';

/** 將內部存檔 ScenarioId 映射為根節點 data-scenario CSS 主題名。 */
export const SCENARIO_ATTR_MAP: Record<ScenarioId, ScenarioAttr> = {
  'taipei-2027': 'taipei-2027',
  'ming-merchant': 'ming-commerce',
  'cyber-2099': 'kowloon-2099'
};

export function currentTheme(): ThemeMode {
  const val = document.documentElement.dataset.theme ?? document.body.dataset.theme;
  return val === 'light' ? 'light' : 'dark';
}

export function applyTheme(theme: ThemeMode, persist = true): void {
  document.documentElement.dataset.theme = theme;
  document.body.dataset.theme = theme;
  if (persist) {
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* 私密模式 */ }
  }
}

export function loadSavedTheme(): ThemeMode {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** 切換副本主題屬性（建卡頁點選時可自動將大明商海切至招牌宣紙淺色、其餘切至深色）。 */
export function applyScenarioAttr(scenarioId: ScenarioId, opts: { autoTheme?: boolean } = {}): ThemeMode {
  const attr = SCENARIO_ATTR_MAP[scenarioId] ?? 'taipei-2027';
  document.documentElement.dataset.scenario = attr;
  document.body.dataset.scenario = attr;
  if (opts.autoTheme) {
    const preferred: ThemeMode = scenarioId === 'ming-merchant' ? 'light' : 'dark';
    applyTheme(preferred, false);
    return preferred;
  }
  return currentTheme();
}
