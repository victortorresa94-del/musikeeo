import { useCallback, useEffect, useRef, useState } from 'react';
import { anuncioService } from '../services/anuncioService';
import { chatService, type ChatPreview } from '../services/chatService';
import { eventService } from '../services/eventService';
import { userService } from '../services/userService';
import type { ChatMessage, Event, Listing, Sobre } from '../types';

export interface Conocido { nombre: string; foto?: string; ciudad?: string }
export const otroDe = (c: Pick<ChatPreview, 'participants'>, yo?: string) => c.participants.find(p => p !== yo) ?? '';

/** Tus conversaciones, y el nombre y la foto de con quién son (una lectura por persona) */
export function useChats(uid?: string) {
    const [chats, setChats] = useState<ChatPreview[]>([]), [listo, setListo] = useState(false), [gente, setGente] = useState<Record<string, Conocido>>({});
    const pedidos = useRef(new Set<string>());
    const conocer = useCallback((id: string) => {
        if (!id || pedidos.current.has(id)) return;
        pedidos.current.add(id);
        const pon = (c: Conocido) => setGente(g => ({ ...g, [id]: c }));
        userService.getPublicProfile(id).then(p => pon({ nombre: p?.displayName?.trim() || 'Alguien de Musikeeo', foto: p?.photoURL || undefined, ciudad: p?.location?.split(',')[0].trim() }), () => pon({ nombre: 'Alguien de Musikeeo' }));
    }, []);
    useEffect(() => {
        if (!uid) return;
        return chatService.subscribeToChats(uid, l => { setChats(l); setListo(true); l.forEach(c => conocer(otroDe(c, uid))); });
    }, [uid, conocer]);
    return { chats, listo, gente, conocer };
}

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
