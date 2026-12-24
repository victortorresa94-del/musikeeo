import { useEffect, useSyncExternalStore } from 'react';
import { useAuth } from '../context/AuthContext';
import { applicationService, type Application } from '../services/applicationService';

// A qué bolos te has postulado y cómo va cada uno. Se lee una vez por visita (y al volver a la
// pantalla pasado un minuto); al postularte se apunta al momento, sin volver a leer.
type Estado = Application['status'];
const NADA: ReadonlyMap<string, Estado> = new Map();
let de: string | null = null;
let en = 0;
let mapa: ReadonlyMap<string, Estado> = NADA;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach(f => f());
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

export function apuntarPostulacion(uid: string, boloId: string, estado: Estado) {
    mapa = new Map(de === uid ? mapa : []).set(boloId, estado);
    de = uid;
    avisar();
}

export function useMisPostulaciones(): ReadonlyMap<string, Estado> {
    const { user } = useAuth();
    const uid = user?.uid ?? null;
    useEffect(() => {
        if (!uid || (de === uid && Date.now() - en < 60_000)) return;
        en = Date.now();
        applicationService.misPostulaciones(uid)
            .then(m => { mapa = m; de = uid; avisar(); })
            .catch(e => { en = 0; console.warn('No se pudieron leer tus postulaciones:', e?.code || e); });
    }, [uid]);
    return useSyncExternalStore(suscribir, () => (uid && de === uid ? mapa : NADA), () => NADA);
}
