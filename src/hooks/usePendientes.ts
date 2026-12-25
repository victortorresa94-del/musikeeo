import { useEffect, useSyncExternalStore } from 'react';
import { useAuth } from '../context/AuthContext';
import { applicationService, type ApplicationWithApplicant } from '../services/applicationService';

// Quién espera respuesta en lo que tienes publicado: sale en tu cara, arriba, y en tu perfil. Se lee al
// entrar y al volver a mirar pasado un minuto; al contestar a alguien se quita al momento.
interface Leido { de: string | null; lista: ApplicationWithApplicant[]; listo: boolean }
const NADA: Leido = { de: null, lista: [], listo: false };
let leido = NADA, en = 0;
const oyentes = new Set<() => void>();
const pon = (x: Leido) => { leido = x; oyentes.forEach(f => f()); };
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

export const yaContestado = (id: string) => pon({ ...leido, lista: leido.lista.filter(a => a.id !== id) });

export function usePendientes() {
    const { user } = useAuth(), uid = user?.uid ?? null;
    useEffect(() => {
        if (!uid) return;
        const lee = () => {
            if (document.hidden || (leido.de === uid && Date.now() - en < 60_000)) return;
            en = Date.now();
            if (leido.de !== uid) pon({ ...NADA, de: uid });
            applicationService.pendientesDe(uid).then(lista => { if (leido.de === uid) pon({ de: uid, lista, listo: true }); })
                .catch(e => { en = 0; if (leido.de === uid) pon({ ...leido, listo: true }); console.warn('No se ha podido leer quién se ha apuntado:', e?.code || e); });
        };
        lee();
        document.addEventListener('visibilitychange', lee);
        return () => document.removeEventListener('visibilitychange', lee);
    }, [uid]);
    const x = useSyncExternalStore(suscribir, () => leido, () => NADA), mio = uid && x.de === uid ? x : NADA;
    return { lista: mio.lista, listo: mio.listo, cuantos: mio.lista.length };
}
