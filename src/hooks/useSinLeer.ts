import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '../context/AuthContext';
import { chatService, type ChatPreview } from '../services/chatService';

// Cuántas conversaciones tienen algo que no has visto: el último mensaje es de la otra persona y
// es posterior a la última vez que abriste ese chat en este aparato, o a lo que hayas leído en
// otro (`visto`, en la propia conversación: useLeido).
type Vistos = Record<string, number>;
const clave = (uid: string) => `musikeeo-chats-vistos:${uid}`;

/** Desde entonces, lo que se lee queda apuntado en la propia conversación */
const SE_APUNTA = Date.parse('2026-12-26');

const oyentes = new Set<() => void>();
let version = 0;
const avisar = () => { version++; oyentes.forEach(f => f()); };

const leer = (uid: string): Vistos | null => {
    try { const v = JSON.parse(localStorage.getItem(clave(uid)) || 'null'); return v && typeof v === 'object' ? v as Vistos : null; } catch { return null; }
};
const escribir = (uid: string, v: Vistos) => {
    try { localStorage.setItem(clave(uid), JSON.stringify(v)); } catch { /* sin almacenamiento */ }
    avisar();
};

/** Cuándo se abrió cada chat por última vez en este aparato */
export const leerVistos = (uid: string): Vistos => leer(uid) || {};

/** Se ha abierto este chat: lo que hay hasta ahora está visto */
export const marcarChatVisto = (uid: string, chatId: string) => escribir(uid, { ...leerVistos(uid), [chatId]: Date.now() });

export const chatSinLeer = (c: ChatPreview, uid: string, vistos: Vistos) =>
    !!c.lastMessage && c.lastMessage.senderId !== uid && c.lastMessage.timestamp > Math.max(vistos[c.id] ?? 0, c.visto?.[uid] ?? 0);

// Una sola escucha de los chats aunque el aviso salga en dos barras (la del móvil y la del ordenador)
let escucha: { uid: string; usos: number; cerrar: () => void; chats: ChatPreview[] } | null = null;
function escuchar(uid: string) {
    if (escucha?.uid !== uid) {
        escucha?.cerrar();
        const nueva = { uid, usos: 0, cerrar: () => { /* se pone abajo */ }, chats: [] as ChatPreview[] };
        escucha = nueva;
        nueva.cerrar = chatService.subscribeToChats(uid, lista => {
            if (escucha !== nueva) return;
            // La primera vez en este aparato, lo de antes de que se apuntara no cuenta como nuevo
            if (!leer(uid)) escribir(uid, Object.fromEntries(lista.map(c => [c.id, Math.min(c.lastMessage?.timestamp ?? 0, SE_APUNTA)])));
            nueva.chats = lista;
            avisar();
        });
    }
    const mia = escucha!;
    mia.usos++;
    return () => {
        mia.usos--;
        if (mia.usos > 0) return;
        mia.cerrar();
        if (escucha === mia) escucha = null;
    };
}

const VACIO: { chats: ChatPreview[]; vistos: Vistos } = { chats: [], vistos: {} };
/** Tus conversaciones y cuándo abriste cada una, de la misma escucha */
export function useMisChats() {
    const uid = useAuth().user?.uid;
    const marca = useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => version);
    useEffect(() => (uid ? escuchar(uid) : undefined), [uid]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- «marca» avisa de que cambiaron los chats o lo visto
    return useMemo(() => uid && escucha?.uid === uid ? { uid, chats: escucha.chats, vistos: leerVistos(uid) } : { uid, ...VACIO }, [uid, marca]);
}

export function useSinLeer(): number {
    const { uid, chats, vistos } = useMisChats();
    return uid ? chats.filter(c => chatSinLeer(c, uid, vistos)).length : 0;
}
