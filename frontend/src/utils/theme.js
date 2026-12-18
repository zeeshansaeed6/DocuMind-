// Theme preference: 'system' (follow the OS), 'light' or 'dark'. Stored per browser, applied as data-theme on <html>.
const KEY = 'documind_theme';
export const THEMES = ['system', 'light', 'dark'];

export function loadTheme() {
  try {
    const v = localStorage.getItem(KEY);
    return THEMES.includes(v) ? v : 'system';
  } catch {
    return 'system';
  }
}

export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);
  else root.removeAttribute('data-theme');
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* storage blocked: the theme still applies for this visit */
  }
}
