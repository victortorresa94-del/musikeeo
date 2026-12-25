import { useEffect, useRef, useState } from 'react';

/** Lo que hay detrás de la hora y la batería con la app instalada en un iPhone. Mientras se ve lo de
 *  arriba (el amarillo del inicio, la foto de una ficha), llega hasta el borde; al pasarlo vuelve la franja
 *  lisa. Devuelve la referencia para eso de arriba y si todavía se ve. `color` es el de la barra del navegador en ese rato */
export function useFranja<T extends HTMLElement>(clase: 'amarilla' | 'foto', color?: string) {
    const ref = useRef<T>(null), [arriba, setArriba] = useState(true);
    useEffect(() => {
        const o = new IntersectionObserver(([e]) => setArriba(e.isIntersecting), { rootMargin: '-96px 0px 0px' });
        if (ref.current) o.observe(ref.current);
        return () => o.disconnect();
    }, []);
    useEffect(() => {
        if (!arriba) return;
        const raiz = document.documentElement, meta = document.querySelector('meta[name="theme-color"]'), antes = meta?.getAttribute('content');
        raiz.dataset.barra = clase;
        if (color) meta?.setAttribute('content', color);
        return () => { delete raiz.dataset.barra; if (color && antes) meta?.setAttribute('content', antes); };
    }, [arriba, clase, color]);
    return [ref, arriba] as const;
}
