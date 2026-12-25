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

/** Hay sitio para columnas a los lados (el mismo corte que lg de Tailwind) */
export const useOrdenador = () => useMedia('(min-width: 1024px)');

const oir = (f: () => void) => { window.addEventListener('online', f); window.addEventListener('offline', f); return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); }; };
/** ¿Hay conexión? Lo que dice el móvil: con cobertura mala puede decir que sí */
export const useHayRed = () => useSyncExternalStore(oir, () => navigator.onLine, () => true);
