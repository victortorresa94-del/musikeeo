import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Abre un vídeo (?reel=) o una foto (?foto=) a pantalla completa (components/feed/Visor) */
export function useAbrirVisor() {
    const [, setParams] = useSearchParams();
    return useCallback((campo: 'reel' | 'foto', id: string) => setParams(p => { const n = new URLSearchParams(p); n.set(campo, id); return n; }, { preventScrollReset: true }), [setParams]);
}
