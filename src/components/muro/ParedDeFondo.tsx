import { useEffect, useRef } from 'react';
import '../../muro.css';

/** La pared de fondo, hasta arriba del todo: la cabecera va sin fondo mientras no se baja */
export function ParedDeFondo() {
    const arriba = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const raiz = document.documentElement, e = arriba.current;
        raiz.dataset.fondo = 'pared';
        const ojo = new IntersectionObserver(([x]) => { if (x.isIntersecting) raiz.dataset.escena = 'pared'; else delete raiz.dataset.escena; });
        if (e) ojo.observe(e);
        return () => { ojo.disconnect(); delete raiz.dataset.escena; delete raiz.dataset.fondo; };
    }, []);
    return <><div aria-hidden className="pared" /><div ref={arriba} aria-hidden className="absolute left-0 top-0 h-6 w-px" /></>;
}
