import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { apuntarPostulacion, useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { yaContestado } from '../../hooks/usePendientes';
import { applicationService, type ApplicationWithApplicant } from '../../services/applicationService';
import { chatService } from '../../services/chatService';
import { sobreBolo } from '../../lib/trato';
import { eventService } from '../../services/eventService';
import { userService, type PublicUserProfile } from '../../services/userService';
import type { Event } from '../../types';

/** Un bolo abierto y lo que se puede hacer con él. `inicial` es el de la lista: se pinta al
 *  momento y lo demás (quién lo organiza, cuántos lleva, sus otros bolos) va llegando.
 *  `onCambio` avisa a la lista (cubierto o borrado). Se monta con `key={id}`: cada bolo empieza de cero */
export function useBolo(id: string, inicial?: Event, onCambio?: () => void) {
    const navigate = useNavigate();
    const { user } = useAuth();
    const uid = user?.uid;
    const [bolo, setBolo] = useState<Event | null | undefined>(inicial);        // undefined = cargando; null = no está
    const [organizador, setOrganizador] = useState<PublicUserProfile | null>(null);
    const [publicados, setPublicados] = useState<number | null>(null);
    const [deOrganizador, setDeOrganizador] = useState<Event[]>([]);
    const [postulaciones, setPostulaciones] = useState<ApplicationWithApplicant[] | null>(null);
    const estado = useMisPostulaciones().get(id);

    useEffect(() => {
        let vivo = true;
        // getEventById devuelve null si falla: con el de la lista en la mano, no se quita
        eventService.getEventById(id).then(e => { if (vivo) setBolo(antes => e ?? antes ?? null); });
        return () => { vivo = false; };
    }, [id]);

    const org = bolo?.organizerId;
    const mio = !!uid && uid === org;

    // Del organizador: su perfil público, cuántos bolos ha publicado y los que tiene abiertos.
    // Cada cosa por su lado: si una falla, solo esa no sale
    useEffect(() => {
        if (!org) return;
        let vivo = true;
        userService.getPublicProfile(org).then(p => { if (vivo) setOrganizador(p); }).catch(() => { /* sin perfil: solo su nombre */ });
        eventService.contarBolosDe(org).then(n => { if (vivo) setPublicados(n); }).catch(() => { /* sin el dato */ });
        eventService.getEventsByOrganizer(org).then(l => { if (vivo) setDeOrganizador(l); });
        return () => { vivo = false; };
    }, [org]);

    // Se vuelven a leer si, estando ya aquí, se toca el aviso de que se ha apuntado otro
    const { hash, key } = useLocation(), llega = hash === '#postulaciones' ? key : '';
    useEffect(() => {
        if (!mio || !uid) return;
        let vivo = true;
        applicationService.getApplicationsForEvent(id, uid)
            .then(l => { if (vivo) setPostulaciones(l); })
            .catch(e => { console.error('Error al leer las postulaciones:', e); if (vivo) setPostulaciones([]); });
        return () => { vivo = false; };
    }, [mio, uid, id, llega]);

    /** Manda la postulación. Devuelve si ha salido bien */
    const postularme = useCallback(async (mensaje: string) => {
        if (!uid || !org) return false;
        try {
            await applicationService.apply(id, uid, org, mensaje.trim());
        } catch (e) {
            // «Already applied»: ya estaba, así que vale igual
            if (!(e instanceof Error && e.message === 'Already applied')) {
                console.error('Error al postularse:', e);
                toast.error('No se ha podido enviar. Prueba otra vez.');
                return false;
            }
        }
        apuntarPostulacion(uid, id, 'pending');
        return true;
    }, [uid, org, id]);

    /** Abre (o crea) la conversación con alguien */
    const escribirA = useCallback(async (otro?: string) => {
        if (!uid) { navigate('/login', { state: { from: `/eventos/${id}` } }); return; }
        if (!otro) { toast.error('Este bolo no dice quién lo organiza'); return; }
        try {
            const chat = await chatService.createChat(uid, otro, bolo ? sobreBolo(bolo) : undefined);
            navigate(`/messages?chat=${chat}`);
        } catch (e) {
            console.error(e);
            toast.error('No se ha podido abrir la conversación. Prueba otra vez.');
        }
    }, [uid, id, bolo, navigate]);

    const responder = useCallback(async (app: string, status: 'accepted' | 'rejected') => {
        try {
            await applicationService.updateStatus(app, status);
            yaContestado(app);
            setPostulaciones(l => l?.map(a => a.id === app ? { ...a, status } : a) ?? null);
        } catch (e) {
            console.error(e);
            toast.error('No se ha podido guardar. Prueba otra vez.');
        }
    }, []);

    const cubrir = useCallback(async (cubierto: boolean) => {
        try {
            await eventService.marcarCubierto(id, cubierto);
            setBolo(b => b ? { ...b, cubierto } : b);
            onCambio?.();
            toast.success(cubierto ? 'Cubierto. Ya no sale en los bolos' : 'Vuelve a salir en los bolos');
        } catch (e) {
            console.error(e);
            toast.error('No se ha podido cambiar. Prueba otra vez.');
        }
    }, [id, onCambio]);

    const borrar = useCallback(async () => {
        try {
            await eventService.borrar(id);
            toast.success('Borrado');
            onCambio?.();
            navigate('/eventos', { replace: true });
        } catch (e) {
            console.error(e);
            toast.error('No se ha podido borrar. Prueba otra vez.');
        }
    }, [id, navigate, onCambio]);

    return { bolo, mio, conSesion: !!uid, organizador, publicados, deOrganizador, postulaciones, estado, postularme, escribirA, responder, cubrir, borrar };
}
