import { useEffect, useRef } from 'react';

/** Avisa una vez cuando algo ha estado a la vista de verdad (más de la mitad, un segundo) */
export function useVisto<T extends HTMLElement>(alVer: () => void) {
    const ref = useRef<T>(null), aviso = useRef(alVer);
    useEffect(() => { aviso.current = alVer; }, [alVer]);
    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        let t = 0;
        const o = new IntersectionObserver(([e]) => {
            window.clearTimeout(t);
            if (e.intersectionRatio >= 0.55) t = window.setTimeout(() => { aviso.current(); o.disconnect(); }, 1000);
        }, { threshold: [0, 0.55] });
        o.observe(el);
        return () => { o.disconnect(); window.clearTimeout(t); };
    }, []);
    return ref;
}
