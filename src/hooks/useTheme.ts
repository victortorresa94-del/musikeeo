import { useState, useEffect, useLayoutEffect } from 'react';

type Theme = 'light' | 'dark';

// Claro por defecto; el oscuro solo si la persona lo elige. Clave v3: la v2 guardaba
// «dark» a todo el mundo aunque nadie lo hubiera elegido.
export const THEME_KEY = 'musikeeo-theme-v3';

const guardado = (): Theme => {
  if (typeof window === 'undefined') return 'light';
  try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
};

// Cuántas pantallas piden estar a oscuras, elija lo que elija la persona (el pase del día del bolo)
let aOscuras = 0;
export function applyTheme(theme: Theme) {
  const root = document.documentElement, oscuro = aOscuras > 0 || theme === 'dark';
  root.classList.toggle('dark', oscuro);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#0A0A0A' : '#FCF9F2');
}
/** Mientras esta pantalla está puesta, la app va a oscuras; al irse, vuelve a como estaba */
export function useAOscuras() {
  useLayoutEffect(() => {
    aOscuras++;
    applyTheme(guardado());
    return () => { aOscuras--; applyTheme(guardado()); };
  }, []);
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
