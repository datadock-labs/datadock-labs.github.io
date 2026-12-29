/* DataDock Labs — progressive enhancement only (zero cookies, zero trackers, zero network calls) */
(() => {
  const root = document.documentElement;
  const STORAGE_KEY = 'dd-theme';

  function preferredTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (_) {
      // Storage disabled — follow OS preference cleanly.
    }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme, persist) {
    root.dataset.theme = theme;
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch (_) {
        // Ignore storage errors in restricted environments.
      }
    }
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      const next = theme === 'dark' ? 'light' : 'dark';
      btn.setAttribute('aria-label', `Switch to ${next} theme`);
      btn.setAttribute('aria-pressed', String(theme === 'dark'));
      btn.textContent = theme === 'dark' ? '☀ Light' : '☾ Dark';
    });
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
  } catch (_) {
    // Follow prefers-color-scheme.
  }

  document.addEventListener('DOMContentLoaded', () => {
    const current = preferredTheme();
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.textContent = current === 'dark' ? '☀ Light' : '☾ Dark';
      btn.setAttribute('aria-pressed', String(current === 'dark'));
      btn.addEventListener('click', () => {
        const now = root.dataset.theme === 'dark' || (!root.dataset.theme && preferredTheme() === 'dark') ? 'dark' : 'light';
        applyTheme(now === 'dark' ? 'light' : 'dark', true);
      });
    });
  });
})();
