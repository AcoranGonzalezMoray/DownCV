import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'downcv_theme';

function getSystemPreference() {
  if (typeof window === 'undefined') {
    return 'dark';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch (_e) {}
  return getSystemPreference();
}

export default function useTheme() {
  const [theme, setThemeState] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored !== 'dark' && stored !== 'light') {
          setThemeState(e.matches ? 'dark' : 'light');
        }
      } catch (_err) {
        setThemeState(e.matches ? 'dark' : 'light');
      }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const persistTheme = useCallback((value) => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (_e) {}
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((previous) => {
      const next = previous === 'dark' ? 'light' : 'dark';
      persistTheme(next);
      return next;
    });
  }, [persistTheme]);

  const setTheme = useCallback(
    (next) => {
      setThemeState((previous) => {
        const value = typeof next === 'function' ? next(previous) : next;
        const normalized = value === 'dark' ? 'dark' : 'light';
        persistTheme(normalized);
        return normalized;
      });
    },
    [persistTheme],
  );

  return { theme, toggleTheme, setTheme };
}
