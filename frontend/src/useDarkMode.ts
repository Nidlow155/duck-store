import { useEffect, useState } from 'react';

const STORAGE_KEY = 'color-mode';

/** Light, like the mockup, until someone chooses dark. The browser remembers their choice. */
export function useDarkMode() {
  const [isDark, setIsDark] = useState(() => localStorage.getItem(STORAGE_KEY) === 'dark');

  // Selects the matching colors in index.css.
  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  }, [isDark]);

  function toggle() {
    localStorage.setItem(STORAGE_KEY, isDark ? 'light' : 'dark');
    setIsDark(!isDark);
  }

  return { isDark, toggle };
}
