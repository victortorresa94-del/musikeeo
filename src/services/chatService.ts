import {
    collection,
    query,
    where,
    orderBy,
    updateDoc,
    doc,
    setDoc,
    getDoc,
    onSnapshot,
    writeBatch,
    serverTimestamp,
    limit
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { type ChatMessage, type Sobre } from '../types';
import { mismoSobre } from '../lib/trato';

export interface ChatPreview {
    id: string;
    participants: string[];
    lastMessage?: {
        text: string;
        senderId: string;
        timestamp: number;
        tipo?: string;
    };
    updatedAt: number;
    sobre?: Sobre;           // de qué se habla: el bolo, el anuncio o la fecha por la que se escribió
    contactoLibre?: boolean; // se aceptó una propuesta de bolo: ya no se tapan teléfonos ni emails
    unreadCount?: number; // Calculated locally or stored
    otherUser?: {
        uid: string;
        displayName: string;
        photoURL?: string;
    };
}

/** La conversación de dos personas tiene siempre el mismo id, la abra quien la abra */
export const idDeChat = (a: string, b: string) => [a, b].sort().join('_');

export const chatService = {
    // Listen to user's chats
    subscribeToChats: (userId: string, callback: (chats: ChatPreview[]) => void) => {
        const q = query(
            collection(db, 'chats'),
            where('participants', 'array-contains', userId)
            // orderBy removed to avoid needing composite index
        );

        return onSnapshot(q, (snapshot) => {
            const chats = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as ChatPreview[];
            // Client-side sort
            chats.sort((a, b) => b.updatedAt - a.updatedAt);
            callback(chats);
        }, (error) => {
            console.error("Error fetching chats:", error);
            // Return empty on error to trigger fallback in UI
            callback([]);
        });
    },

    // Listen to messages in a chat (last 100, chronological order in UI)
    subscribeToMessages: (chatId: string, callback: (messages: ChatMessage[]) => void) => {
        const q = query(
            collection(db, 'chats', chatId, 'messages'),
            orderBy('timestamp', 'desc'),
            limit(100)
        );

        return onSnapshot(q, { includeMetadataChanges: true }, (snapshot) => {
            const messages = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                ...(doc.metadata.hasPendingWrites && !navigator.onLine ? { pendiente: true } : {}),
            })) as ChatMessage[];
            callback(messages.reverse());
        }, (error) => {
            console.error('No se ha podido leer la conversación:', error);
            callback([]);
        });
    },

    // Send a message. `extra` lleva lo de una propuesta de bolo o de su respuesta;
    // `text` es siempre un resumen legible (la lista de chats y las versiones viejas lo enseñan)
    sendMessage: async (chatId: string, text: string, senderId: string, extra?: Pick<ChatMessage, 'tipo' | 'propuesta' | 'propuestaId' | 'aceptada' | 'enlace'>) => {
        // El mensaje y el resumen de la lista, a la vez: sin cobertura quedan los dos en cola y salen juntos
        const lote = writeBatch(db);
        lote.set(doc(collection(db, 'chats', chatId, 'messages')), {
            text,
            senderId,
            timestamp: Date.now(),
            read: false,
            ...(extra || {}),
        });
        lote.update(doc(db, 'chats', chatId), {
            lastMessage: {
                text,
                senderId,
                timestamp: Date.now(),
                ...(extra?.tipo ? { tipo: extra.tipo } : {}),
            },
            updatedAt: Date.now()
        });
        await lote.commit();
    },

    // Al aceptar una propuesta de bolo: desde aquí ya se pueden pasar el teléfono
    liberarContacto: async (chatId: string) => {
        await updateDoc(doc(db, 'chats', chatId), { contactoLibre: true });
    },

    // Start or get existing chat — idempotent: deterministic doc ID from sorted participants
    // prevents the race where two simultaneous opens create two chats for the same pair.
    // `sobre`, de qué se le escribe: si ya hablaban de otra cosa, ahora se habla de esto.
    createChat: async (currentUserId: string, targetUserId: string, sobre?: Sobre) => {
        if (currentUserId === targetUserId) {
            throw new Error("Cannot create a chat with yourself");
        }

        const chatId = idDeChat(currentUserId, targetUserId);
        const chatRef = doc(db, 'chats', chatId);

        // Try to read first; if exists, return its ID directly (cheap, one read)
        const existing = await getDoc(chatRef);
        if (existing.exists()) {
            if (sobre && !mismoSobre(sobre, existing.data().sobre)) await updateDoc(chatRef, { sobre });
            return chatId;
        }

        // Create with merge=true so concurrent calls converge to the same doc
        await setDoc(chatRef, {
            participants: [currentUserId, targetUserId],
            updatedAt: Date.now(),
            createdAt: serverTimestamp(),
            ...(sobre ? { sobre } : {}),
        }, { merge: true });

        return chatId;
    }
};
