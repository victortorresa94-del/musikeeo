import { useEffect, useRef } from 'react';
import { useEscena } from '../../hooks/useEscena';
import '../../muro.css';

/** La pared de fondo, hasta arriba del todo: la cabecera va sin fondo mientras no se baja. De noche
 *  (el pase), solo en el móvil: en el ordenador la cinta del pase cuelga de la cabecera */
export function ParedDeFondo({ escena = 'pared' }: { escena?: 'pared' | 'noche' }) {
    const arriba = useRef<HTMLDivElement>(null);
    useEscena(arriba, escena);
    useEffect(() => { const raiz = document.documentElement; raiz.dataset.fondo = 'pared'; return () => { delete raiz.dataset.fondo; }; }, []);
    return <><div aria-hidden className="pared" /><div ref={arriba} aria-hidden className="absolute left-0 top-0 h-6 w-px" /></>;
}
