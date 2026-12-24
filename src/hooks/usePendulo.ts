import { useEffect, type RefObject } from 'react';

const GRADOS = 180 / Math.PI, entre = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Lo que cuelga, se balancea: al aparecer, al pasarle el ratón y al empujarlo con el dedo. Escribe
 *  `--giro` (el ángulo) y `--rezaga` (lo que se retrasa lo de abajo) sin volver a pintar React, y se
 *  para solo. Tocarlo sin arrastrar es `alTocar`. */
export function usePendulo(ref: RefObject<HTMLElement | null>, alTocar?: (e: PointerEvent) => void) {
    useEffect(() => {
        const e = ref.current, ancla = e?.parentElement;
        if (!e || !ancla) return;
        const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let a = quieto ? -0.03 : 0.26, v = 0, raf = 0, antes = 0;
        let mano: { a0: number; x: number; y: number; tira: boolean; t: number } | null = null;

        const pinta = () => { e.style.setProperty('--giro', `${(a * GRADOS).toFixed(2)}deg`); e.style.setProperty('--rezaga', `${entre(-v * GRADOS * 0.05, -8, 8).toFixed(2)}deg`); };
        const paso = (t: number) => {
            const dt = entre((t - antes) / 1000, 0.001, 0.032);
            antes = t;
            if (!mano?.tira) { v += (-15 * Math.sin(a) - 0.85 * v) * dt; a += v * dt; }
            if (!mano && Math.abs(a) < 0.0025 && Math.abs(v) < 0.006) { a = 0; v = 0; raf = 0; pinta(); return; }
            pinta();
            raf = requestAnimationFrame(paso);
        };
        const anda = () => { if (!raf && !quieto) { antes = performance.now(); raf = requestAnimationFrame(paso); } };
        // Girar a la derecha lleva lo de abajo a la izquierda
        const angulo = (p: PointerEvent) => { const r = ancla.getBoundingClientRect(); return -Math.atan2(p.clientX - r.left - r.width / 2, Math.max(60, p.clientY - r.top)); };

        const baja = (p: PointerEvent) => { if (p.button) return; mano = { a0: a - angulo(p), x: p.clientX, y: p.clientY, tira: false, t: p.timeStamp }; };
        const mueve = (p: PointerEvent) => {
            if (!mano) { if (p.pointerType === 'mouse' && !quieto) { v = entre(v - p.movementX * 0.012, -2.2, 2.2); anda(); } return; }
            if (!mano.tira) {
                if (quieto || Math.hypot(p.clientX - mano.x, p.clientY - mano.y) < 7) return;
                mano.tira = true;
                e.setPointerCapture(p.pointerId);
                anda();
            }
            const nuevo = entre(mano.a0 + angulo(p), -1, 1), dt = Math.max(8, p.timeStamp - mano.t) / 1000;
            v = entre(v * 0.5 + ((nuevo - a) / dt) * 0.5, -6, 6);
            a = nuevo;
            mano.t = p.timeStamp;
        };
        const suelta = (p: PointerEvent) => {
            const era = mano;
            mano = null;
            anda();
            if (era && !era.tira && p.type === 'pointerup') alTocar?.(p);
        };
        pinta(); anda();
        e.addEventListener('pointerdown', baja); e.addEventListener('pointermove', mueve);
        e.addEventListener('pointerup', suelta); e.addEventListener('pointercancel', suelta);
        return () => {
            cancelAnimationFrame(raf);
            e.removeEventListener('pointerdown', baja); e.removeEventListener('pointermove', mueve);
            e.removeEventListener('pointerup', suelta); e.removeEventListener('pointercancel', suelta);
        };
    }, [ref, alTocar]);
}
