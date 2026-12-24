import './web.css';
import type { ComponentType } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { paginaWeb } from './config/web';
import { Marco } from './components/web/Marco';

// La web pública: la portada y una página para cada lado del escenario. Va aparte de la app (sin
// Firebase ni router). Al publicar, el HTML de cada página ya viene escrito y aquí solo cobra vida;
// en desarrollo se pinta entero.
const PAGINAS = import.meta.glob<{ default: ComponentType }>('./pages/web/*.tsx');

const pagina = paginaWeb(window.location.pathname);
const sitio = document.getElementById('web');
if (pagina && sitio) {
  void PAGINAS[`./pages/web/${pagina.fichero}.tsx`]().then(({ default: Pagina }) => {
    const arbol = <Marco ruta={pagina.ruta}><Pagina /></Marco>;
    if (sitio.firstElementChild) hydrateRoot(sitio, arbol);
    else createRoot(sitio).render(arbol);
  });
}
