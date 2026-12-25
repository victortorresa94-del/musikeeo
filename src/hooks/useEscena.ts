import { useEffect, type RefObject } from 'react';

/** Mientras se ve ese elemento, la escena (el cielo de la ruta, la pared) llega hasta arriba del todo: la
 *  cabecera del móvil va sin fondo y la hora y la batería, encima de la escena (html[data-escena], en index.css) */
export function useEscena(ref: RefObject<HTMLElement | null>, cual: 'dia' | 'noche' | 'pared', margen = '0px') {
    useEffect(() => {
        const raiz = document.documentElement, e = ref.current;
        if (!e) return;
        const ojo = new IntersectionObserver(([x]) => { if (x.isIntersecting) raiz.dataset.escena = cual; else delete raiz.dataset.escena; }, { rootMargin: margen });
        ojo.observe(e);
        return () => { ojo.disconnect(); delete raiz.dataset.escena; };
    }, [ref, cual, margen]);
}
