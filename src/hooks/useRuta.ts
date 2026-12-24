import { useEffect, useMemo, useState } from 'react';
import type { Event } from '../types';
import { useAuth } from '../context/AuthContext';
import { eventService } from '../services/eventService';
import { enTexto } from '../lib/portada';
import { tuRuta } from '../lib/ruta';
import { useCancionero } from './useCancionero';
import { useMisPostulaciones } from './useMisPostulaciones';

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

/** Tus fechas en la carretera. Lo del móvil (tus bolos y tus sets) sale al momento y sin red; lo de
 *  Musikeeo (lo que has colgado, a lo que te has apuntado y los bolos abiertos) entra al llegar. */
export function useRuta() {
    const { user, userProfile } = useAuth();
    const uid = user?.uid ?? null;
    const hoy = useHoy();
    const { bolos, repertorios, listo } = useCancionero();
    const postulaciones = useMisPostulaciones();
    const [abiertos, setAbiertos] = useState<Event[]>([]);
    const [publicados, setPublicados] = useState<{ de: string | null; items: Event[] }>({ de: null, items: [] });
    const [deOtros, setDeOtros] = useState<Record<string, Event>>({});

    useEffect(() => {
        let vivo = true;
        eventService.getUpcomingEvents().then(x => { if (vivo) setAbiertos(x); }).catch(() => { /* sin red: solo lo tuyo */ });
        return () => { vivo = false; };
    }, []);
    useEffect(() => {
        if (!uid) return;
        let vivo = true;
        void eventService.getEventsByOrganizer(uid).then(items => { if (vivo) setPublicados({ de: uid, items }); });
        return () => { vivo = false; };
    }, [uid]);

    // De los bolos a los que te has apuntado hace falta el bolo entero: los abiertos ya están; los demás se piden
    const mios = useMemo(() => [...postulaciones].filter(([, e]) => e !== 'rejected').slice(0, 24), [postulaciones]);
    useEffect(() => {
        const faltan = mios.map(([id]) => id).filter(id => !deOtros[id] && !abiertos.some(e => e.id === id));
        if (!faltan.length) return;
        let vivo = true;
        void Promise.all(faltan.map(id => eventService.getEventById(id))).then(xs => {
            const hay = xs.filter((x): x is Event => !!x);
            if (vivo && hay.length) setDeOtros(d => ({ ...d, ...Object.fromEntries(hay.map(e => [e.id, e])) }));
        });
        return () => { vivo = false; };
    }, [mios, abiertos, deOtros]);

    const ruta = useMemo(() => tuRuta({
        hoy, bolos, repertorios, abiertos, yo: uid, modo: userProfile?.primaryMode,
        publicados: publicados.de === uid ? publicados.items : [],
        apuntados: mios.flatMap(([id, estado]) => { const evento = deOtros[id] ?? abiertos.find(e => e.id === id); return evento ? [{ evento, estado }] : []; }),
    }), [hoy, bolos, repertorios, abiertos, uid, userProfile?.primaryMode, publicados, mios, deOtros]);

    return { ruta, hoy, listo, uid, abiertos, modo: userProfile?.primaryMode };
}
