import { useEffect, useRef, type RefObject } from 'react';
import { cuandoHayaCalma, puede3D } from './calma';

export interface Escena { pausa: (si: boolean) => void; destruye: () => void }

// Solo hay una escena 3D viva a la vez: un móvil no lleva bien dos. Manda la que se ve; si no se ve
// ninguna, la que esté cerca. Las demás se sueltan y dejan puesta su imagen.
interface Turno { cerca: boolean; seVe: boolean; viva: boolean; monta: () => void; suelta: () => void }
const turnos = new Set<Turno>();
function reparte() {
    const todas = [...turnos], alguna = todas.some(t => t.seVe);
    const toca = todas.find(t => t.seVe && !t.viva) ?? (alguna ? undefined : todas.find(t => t.cerca && !t.viva));
    if (!toca) return;
    todas.forEach(t => { if (t !== toca && t.viva) t.suelta(); });
    toca.monta();
}

/** Monta una escena cuando su bloque está cerca, la para cuando no se ve y la suelta cuando le toca a otra.
 *  Si al cambiar de tamaño cambia `forma()`, se monta otra vez con su encuadre */
export function useEscena3D<T extends Escena>(caja: RefObject<HTMLElement | null>, o: { monta: () => Promise<T>; alSoltar: () => void; forma: () => unknown }) {
    const escena = useRef<T | null>(null), pide = useRef(o);
    useEffect(() => { pide.current = o; });
    useEffect(() => {
        const s = caja.current;
        if (!s || !puede3D()) return;
        let vez = 0, deja = () => {}, forma = pide.current.forma();
        const mira = () => escena.current?.pausa(document.hidden || !yo.seVe);
        const yo: Turno = {
            cerca: false, seVe: false, viva: false,
            monta: () => {
                const esta = ++vez; yo.viva = true;
                deja = cuandoHayaCalma(() => void pide.current.monta().then(e => {
                    if (esta !== vez) return e.destruye();
                    escena.current = e; mira();
                }, () => {}));      // sin WebGL de verdad: se queda la imagen
            },
            suelta: () => { vez++; deja(); yo.viva = false; escena.current?.destruye(); escena.current = null; pide.current.alSoltar(); },
        };
        turnos.add(yo);
        const lejos = new IntersectionObserver(([e]) => { yo.cerca = e.isIntersecting; reparte(); }, { rootMargin: '900px 0px' });
        const ojo = new IntersectionObserver(([e]) => { yo.seVe = e.isIntersecting; mira(); reparte(); }, { rootMargin: '80px 0px' });
        lejos.observe(s); ojo.observe(s);
        const gira = () => { const f = pide.current.forma(); if (f === forma) return; forma = f; if (yo.viva) { yo.suelta(); reparte(); } };
        window.addEventListener('resize', gira);
        document.addEventListener('visibilitychange', mira);
        return () => { turnos.delete(yo); lejos.disconnect(); ojo.disconnect(); window.removeEventListener('resize', gira); document.removeEventListener('visibilitychange', mira); yo.suelta(); };
    }, [caja]);
    return escena;
}
