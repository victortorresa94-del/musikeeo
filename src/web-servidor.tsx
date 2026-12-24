import type { ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { paginaWeb } from './config/web';
import { datosDe } from './config/webDatos';
import { Marco } from './components/web/Marco';

// Solo al publicar (scripts/web/plugin.ts): el HTML de cada página de la web, ya escrito
const PAGINAS = import.meta.glob<{ default: ComponentType }>('./pages/web/*.tsx', { eager: true });

export function pintar(ruta: string): { html: string; cabeza: string } {
  const pagina = paginaWeb(ruta);
  if (!pagina) throw new Error(`No hay página web en ${ruta}`);
  const Pagina = PAGINAS[`./pages/web/${pagina.fichero}.tsx`].default;
  return {
    html: renderToString(<Marco ruta={pagina.ruta}><Pagina /></Marco>),
    cabeza: datosDe(pagina.ruta).map(d => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`).join('\n  '),
  };
}
