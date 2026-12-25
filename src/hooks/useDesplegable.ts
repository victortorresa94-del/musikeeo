import { useCallback, useEffect, useRef, useState } from 'react';

// Un menú que cuelga de su botón: se cierra al tocar fuera, con Escape (y el foco vuelve al
// botón) y al elegir algo. Con las flechas se recorre, como los menús del sistema.
export function useDesplegable<T extends HTMLElement = HTMLDivElement>() {
    const [abierto, setAbierto] = useState(false);
    const caja = useRef<T>(null);
    const cerrar = useCallback(() => setAbierto(false), []);

    useEffect(() => {
        if (!abierto) return;
        // Lo que en el móvil sale en una hoja no está dentro del botón, pero es suyo: la hoja ya se cierra sola
        const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node) && !(e.target as Element).closest?.('[data-hoja]')) setAbierto(false); };
        const tecla = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setAbierto(false);
                caja.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus();
                return;
            }
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            const opciones = [...(caja.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])];
            if (!opciones.length) return;
            e.preventDefault();
            const i = opciones.indexOf(document.activeElement as HTMLElement);
            const paso = e.key === 'ArrowDown' ? 1 : -1;
            opciones[(i + paso + opciones.length) % opciones.length]?.focus();
        };
        document.addEventListener('pointerdown', fuera);
        window.addEventListener('keydown', tecla);
        return () => { document.removeEventListener('pointerdown', fuera); window.removeEventListener('keydown', tecla); };
    }, [abierto]);

    return { abierto, setAbierto, cerrar, alternar: useCallback(() => setAbierto(v => !v), []), caja };
}
