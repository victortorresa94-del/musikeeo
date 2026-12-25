import { useEffect, useState } from 'react';
import { enTexto } from '../lib/dias';

/** El día de hoy, siempre el mismo objeto hasta que cambia el día (la app se queda abierta) */
export function useHoy(): Date {
    const [hoy, setHoy] = useState(() => new Date());
    useEffect(() => {
        const mira = () => setHoy(h => { const n = new Date(); return enTexto(n) === enTexto(h) ? h : n; });
        const cada = window.setInterval(mira, 60_000);
        document.addEventListener('visibilitychange', mira);
        return () => { window.clearInterval(cada); document.removeEventListener('visibilitychange', mira); };
    }, []);
    return hoy;
}

/** Qué hora es, para lo que cambia con los minutos («Tocas en 2 h 10 min») */
export function useAhora(cada = 20_000): Date {
    const [ahora, setAhora] = useState(() => new Date());
    useEffect(() => {
        const mira = () => setAhora(new Date()), t = window.setInterval(mira, cada);
        document.addEventListener('visibilitychange', mira);
        return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', mira); };
    }, [cada]);
    return ahora;
}
