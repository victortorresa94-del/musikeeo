import { useSyncExternalStore } from 'react';
import { useAuth } from '../context/AuthContext';
import { avisosNuevos } from '../lib/avisos';
import { encendidoAqui, estadoAvisos, oirAvisos } from '../services/avisosService';
import { useSinLeer } from './useSinLeer';

/** Tus avisos: lo que te ha pasado y lo que quieres que te llegue. `queda` es null si no hay servidor que
 *  los mande: entonces no se enseña nada de esto */
export function useAvisos() {
    const uid = useAuth().user?.uid, e = useSyncExternalStore(oirAvisos, estadoAvisos), queda = uid && e.uid === uid ? e.queda : null;
    return { queda, aqui: encendidoAqui(uid), nuevos: avisosNuevos(queda) };
}

/** Lo que tienes sin ver, para el número del sobre, y a dónde lleva: si no hay mensajes, a los avisos */
export function usePorVer() {
    const mensajes = useSinLeer(), { nuevos } = useAvisos();
    return { mensajes, avisos: nuevos, n: mensajes + nuevos, a: nuevos && !mensajes ? '/messages?ver=avisos' : '/messages' };
}
