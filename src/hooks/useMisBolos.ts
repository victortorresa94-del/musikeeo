import { useEffect, useMemo, useState } from 'react';
import type { Event } from '../types';
import { useAuth } from '../context/AuthContext';
import { eventService } from '../services/eventService';
import { paraTusDiasLibres, tusFechas } from '../lib/misBolos';
import { useCancionero } from './useCancionero';
import { useHoy } from './useHoy';
import { useMisPostulaciones } from './useMisPostulaciones';

/** Tus bolos. Lo del móvil (los que te apuntas y tus repertorios) sale al momento y sin red; lo de
 *  Musikeeo (lo que has publicado, a lo que te has apuntado y los bolos abiertos) entra al llegar. */
export function useMisBolos() {
    const { user, userProfile } = useAuth(), uid = user?.uid ?? null, modo = userProfile?.primaryMode, hoy = useHoy();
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

    const { vienen, pasadas } = useMemo(() => tusFechas({
        hoy, bolos, repertorios, yo: uid,
        publicados: publicados.de === uid ? publicados.items : [],
        apuntados: mios.flatMap(([id, estado]) => { const evento = deOtros[id] ?? abiertos.find(e => e.id === id); return evento ? [{ evento, estado }] : []; }),
    }), [hoy, bolos, repertorios, abiertos, uid, publicados, mios, deOtros]);
    const paraTi = useMemo(() => modo === 'organizer' ? [] : paraTusDiasLibres({ hoy, vienen, abiertos, yo: uid, modo }), [hoy, vienen, abiertos, uid, modo]);

    return { vienen, pasadas, paraTi, hoy, listo, uid, modo };
}
