import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { arrayRemove, arrayUnion, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';

// Lo que guardas para luego («bolo_<id>»). Está en el dispositivo al momento y, con cuenta, en tu
// usuario. Lo que guardaste sin cuenta pasa a ella al entrar.
const CLAVE = 'musikeeo-guardados-v1';
const clave = (uid: string | null) => `${CLAVE}:${uid ?? 'invitado'}`;
const leer = (uid: string | null): string[] => {
    try { const v = JSON.parse(localStorage.getItem(clave(uid)) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return []; }
};

// Un solo recuerdo para toda la app: si guardas en la lista, se ve en el bolo abierto
const enMemoria = new Map<string, string[]>();
const oyentes = new Set<() => void>();
const actual = (uid: string | null) => {
    const k = clave(uid);
    let v = enMemoria.get(k);
    if (!v) { v = leer(uid); enMemoria.set(k, v); }
    return v;
};
function poner(uid: string | null, lista: string[]) {
    enMemoria.set(clave(uid), lista);
    try { localStorage.setItem(clave(uid), JSON.stringify(lista)); } catch { /* sin almacenamiento: dura esta visita */ }
    oyentes.forEach(f => f());
}
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
const enCuenta = (uid: string, cambio: ReturnType<typeof arrayUnion>) =>
    updateDoc(doc(db, 'users', uid), { guardados: cambio }).catch(e => console.warn('Guardado solo en este dispositivo:', e?.code || e));

export function useGuardados(tipo: 'bolo' | 'anuncio') {
    const { user, userProfile } = useAuth();
    const uid = user?.uid ?? null;
    const lista = useSyncExternalStore(suscribir, () => actual(uid), () => actual(null));

    // Al entrar: lo de la cuenta, lo de este dispositivo y lo que guardó sin cuenta, todo junto
    const deCuenta = userProfile?.uid === uid ? userProfile?.guardados : undefined;
    useEffect(() => {
        if (!uid || userProfile?.uid !== uid) return;
        const nube = deCuenta ?? [];
        const invitado = leer(null);
        const junto = [...new Set([...nube, ...actual(uid), ...invitado])];
        const faltan = junto.filter(x => !nube.includes(x));
        if (faltan.length) enCuenta(uid, arrayUnion(...faltan));
        if (invitado.length) poner(null, []);
        if (junto.length !== actual(uid).length) poner(uid, junto);
    }, [uid, userProfile?.uid, deCuenta]);

    const ids = useMemo<ReadonlySet<string>>(
        () => new Set(lista.filter(x => x.startsWith(`${tipo}_`)).map(x => x.slice(tipo.length + 1))), [lista, tipo]);

    /** Guarda o quita, y dice cómo ha quedado */
    const alternar = useCallback((id: string) => {
        const x = `${tipo}_${id}`;
        const antes = actual(uid);
        const quitar = antes.includes(x);
        poner(uid, quitar ? antes.filter(y => y !== x) : [...antes, x]);
        if (uid) enCuenta(uid, quitar ? arrayRemove(x) : arrayUnion(x));
        return !quitar;
    }, [tipo, uid]);

    return { ids, alternar };
}
