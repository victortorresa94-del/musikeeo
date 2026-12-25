import { useState, useEffect } from 'react';

type Theme = 'light' | 'dark';

// Claro por defecto; el oscuro solo si la persona lo elige. Clave v3: la v2 guardaba
// «dark» a todo el mundo aunque nadie lo hubiera elegido.
export const THEME_KEY = 'musikeeo-theme-v3';

const guardado = (): Theme => {
  if (typeof window === 'undefined') return 'light';
  try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
};

export function applyTheme(theme: Theme) {
  const root = document.documentElement, oscuro = theme === 'dark';
  root.classList.toggle('dark', oscuro);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#0A0A0A' : '#FFFFFF');
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(guardado);

  useEffect(() => { applyTheme(theme); }, [theme]);

  const choose = (t: Theme) => {
    // El fundido, solo mientras se cambia (index.css, html.cambiando-tema)
    const raiz = document.documentElement;
    raiz.classList.add('cambiando-tema');
    window.setTimeout(() => raiz.classList.remove('cambiando-tema'), 260);
    setTheme(t);
    try { localStorage.setItem(THEME_KEY, t); } catch { /* sin almacenamiento */ }
  };
  const toggle = () => choose(theme === 'light' ? 'dark' : 'light');

  return { theme, toggle, setLight: () => choose('light'), setDark: () => choose('dark'), isDark: theme === 'dark' };
}
