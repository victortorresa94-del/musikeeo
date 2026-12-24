import { useEffect, type RefObject } from 'react';
import { menosMovimiento } from './calma';

/** Cuánto se ha recorrido de un bloque alto con algo pegajoso dentro: 0 al pegarse, 1 al soltarse.
 *  Solo mide mientras se ve, y nunca toca el desplazamiento de la persona. */
export function useProgreso(caja: RefObject<HTMLElement | null>, alCambiar: (p: number) => void) {
    useEffect(() => {
        const c = caja.current;
        if (!c || menosMovimiento()) return;
        let marco = 0, antes = -1;
        const mide = () => {
            marco = 0;
            const r = c.getBoundingClientRect(), hueco = r.height - window.innerHeight;
            const p = Math.min(1, Math.max(0, -r.top / Math.max(1, hueco)));
            if (p !== antes) { antes = p; alCambiar(p); }
        };
        const pide = () => { marco ||= requestAnimationFrame(mide); };
        const ojo = new IntersectionObserver(([e]) => {
            if (e.isIntersecting) { window.addEventListener('scroll', pide, { passive: true }); pide(); }
            else window.removeEventListener('scroll', pide);
        }, { rootMargin: '20% 0px' });
        ojo.observe(c);
        window.addEventListener('resize', pide);
        return () => { ojo.disconnect(); cancelAnimationFrame(marco); window.removeEventListener('scroll', pide); window.removeEventListener('resize', pide); };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- alCambiar solo escribe en refs y estado
    }, [caja]);
}
