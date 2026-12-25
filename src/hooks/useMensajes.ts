import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { anuncioService } from '../services/anuncioService';
import { applicationService, type Application } from '../services/applicationService';
import { chatService, type ChatPreview } from '../services/chatService';
import { eventService } from '../services/eventService';
import { userService } from '../services/userService';
import { enMarcha } from '../lib/trato';
import { useMisChats } from './useSinLeer';
import type { ChatMessage, Event, Listing, Sobre } from '../types';

export interface Conocido { nombre: string; foto?: string; ciudad?: string }
export const otroDe = (c: Pick<ChatPreview, 'participants'>, yo?: string) => c.participants.find(p => p !== yo) ?? '';

/** El nombre y la foto de quien se vaya pidiendo (una lectura por persona) */
export function useGente() {
    const [gente, setGente] = useState<Record<string, Conocido>>({}), pedidos = useRef(new Set<string>());
    const conocer = useCallback((id: string) => {
        if (!id || pedidos.current.has(id)) return;
        pedidos.current.add(id);
        const pon = (c: Conocido) => setGente(g => ({ ...g, [id]: c }));
        userService.getPublicProfile(id).then(p => pon({ nombre: p?.displayName?.trim() || 'Alguien de Musikeeo', foto: p?.photoURL || undefined, ciudad: p?.location?.split(',')[0].trim() }), () => { pedidos.current.delete(id); pon({ nombre: 'Alguien de Musikeeo' }); }); // sin red: se vuelve a probar
    }, []);
    return { gente, conocer };
}

/** Tus conversaciones, con quién son */
export function useChats(uid?: string) {
    const [chats, setChats] = useState<ChatPreview[]>([]), [listo, setListo] = useState(false), { gente, conocer } = useGente();
    useEffect(() => {
        if (!uid) return;
        return chatService.subscribeToChats(uid, l => { setChats(l); setListo(true); l.forEach(c => conocer(otroDe(c, uid))); });
    }, [uid, conocer]);
    return { chats, listo, gente, conocer };
}

/** Lo que has pedido o te han pedido y está por llegar, con quién */
export function useEnMarcha(hoy: Date, bolos: { dia: string }[]) {
    const { uid, chats } = useMisChats(), { gente, conocer } = useGente();
    const lista = useMemo(() => uid ? enMarcha(chats, uid, hoy, bolos.map(b => b.dia)) : [], [uid, chats, hoy, bolos]);
    useEffect(() => { lista.slice(0, EN_EL_INICIO).forEach(x => conocer(x.otro)); }, [lista, conocer]);
    return { lista: lista.slice(0, EN_EL_INICIO).flatMap(x => gente[x.otro] ? [{ ...x, quien: gente[x.otro] }] : []), mas: Math.max(0, lista.length - EN_EL_INICIO) };
}
/** Los que caben en el inicio sin taparlo todo; los demás, en los mensajes */
const EN_EL_INICIO = 2;

const NADA: { id?: string; mensajes: ChatMessage[]; listo: boolean } = { mensajes: [], listo: false };
/** Lo que se ha dicho en una conversación (lo último, hasta 100) */
export function useCharla(id?: string) {
    const [charla, setCharla] = useState(NADA);
    useEffect(() => {
        if (!id) return;
        return chatService.subscribeToMessages(id, mensajes => setCharla({ id, mensajes, listo: true }));
    }, [id]);
    return charla.id === id ? charla : NADA;
}

type Papel = { de?: string; bolo?: Event | null; anuncio?: Listing | null };
/** El bolo o el anuncio del que se habla, para verlo al lado */
export function usePapel(sobre?: Sobre): Papel {
    const [papel, setPapel] = useState<Papel>({});
    const { clase, id } = sobre ?? {};
    useEffect(() => {
        if (!id || clase === 'fecha') return;
        let vivo = true;
        if (clase === 'bolo') eventService.getEventById(id).then(bolo => { if (vivo) setPapel({ de: id, bolo }); });
        else anuncioService.leer(id).then(anuncio => { if (vivo) setPapel({ de: id, anuncio }); }, () => { /* sin el papel, queda su título */ });
        return () => { vivo = false; };
    }, [clase, id]);
    return papel.de === id ? papel : {};
}

/** Si se habla de un bolo al que uno de los dos se ha apuntado, lo que dijo al hacerlo. `undefined`, aún no se sabe */
export function useApuntado(sobre: Sobre | undefined, bolo: Event | null | undefined, yo: string, otro: string): Application | null | undefined {
    const [x, setX] = useState<{ de?: string; suya: Application | null }>({ suya: null });
    const quien = bolo?.organizerId === yo ? otro : bolo?.organizerId === otro ? yo : '', de = bolo && quien ? `${bolo.id}_${quien}` : '';
    useEffect(() => {
        if (!bolo || !de) return;
        let vivo = true;
        const pon = (suya: Application | null) => { if (vivo) setX({ de, suya }); };
        applicationService.deUno(bolo.id, bolo.organizerId, quien).then(pon, () => pon(null));
        return () => { vivo = false; };
    }, [bolo, de, quien]);
    if (sobre?.clase !== 'bolo' || bolo === null || (bolo && !de)) return null;
    return x.de && x.de === de ? x.suya : undefined;
}
