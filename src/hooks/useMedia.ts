import { useCallback, useSyncExternalStore } from 'react';

/** ¿Se cumple esta media query? («(min-width: 1024px)»). Se entera si cambia */
export function useMedia(consulta: string): boolean {
    const suscribir = useCallback((f: () => void) => {
        const m = window.matchMedia(consulta);
        m.addEventListener('change', f);
        return () => m.removeEventListener('change', f);
    }, [consulta]);
    return useSyncExternalStore(suscribir, () => window.matchMedia(consulta).matches, () => false);
}

/** Hay sitio para columnas a los lados (los mismos cortes que lg y xl de Tailwind) */
export const useOrdenador = () => useMedia('(min-width: 1024px)');
export const useOrdenadorAncho = () => useMedia('(min-width: 1280px)');
