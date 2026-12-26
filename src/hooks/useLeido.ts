import { useEffect } from 'react';
import { chatService, type ChatPreview } from '../services/chatService';
import type { ChatMessage } from '../types';

/** ¿La tiene delante? En el ordenador, la ventana puede estar a la vista y él escribiendo en otra */
const delante = () => document.visibilityState === 'visible' && (document.hasFocus() || !window.matchMedia('(hover: hover)').matches);

/** Apunta en la conversación hasta dónde la has leído. Con eso no te suena lo que ya estás viendo, ni sale
 *  un correo por algo leído, y lo que lees en el móvil deja de estar pendiente en el ordenador */
export function useLeido(uid: string, chat: ChatPreview | undefined, mensajes: ChatMessage[]) {
    const id = chat?.id, antes = chat?.visto?.[uid] ?? 0, hasta = mensajes.reduce((n, m) => m.senderId !== uid ? Math.max(n, m.timestamp) : n, 0);
    useEffect(() => {
        if (!id || hasta <= antes) return;
        const quita = () => { document.removeEventListener('visibilitychange', mira); window.removeEventListener('focus', mira); };
        const mira = () => { if (delante()) { quita(); chatService.marcarVisto(id, uid, hasta); } };
        document.addEventListener('visibilitychange', mira);
        window.addEventListener('focus', mira);
        mira();
        return quita;
    }, [id, uid, hasta, antes]);
}
