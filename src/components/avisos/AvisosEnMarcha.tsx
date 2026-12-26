import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useAvisos } from '../../hooks/useAvisos';
import { chatSinLeer, useMisChats } from '../../hooks/useSinLeer';
import { aRuta } from '../../lib/avisos';
import { enDirecto } from '../../lib/directo';
import { empezar, enSilencio, hola, refrescar, sigueAqui } from '../../services/avisosService';

/** Los avisos mientras la app está abierta (docs/AVISOS.md): le dice al servidor que estás aquí, para que no
 *  te escriba lo que ya ves; calla este aparato mientras tocas, y enseña lo que llega sin salir de donde estás */
export default function AvisosEnMarcha() {
    const uid = useAuth().user?.uid, { pathname, search, hash, state } = useLocation(), navigate = useNavigate();
    // Tocar y «En directo». El escenario de una canción lo calla ella (LeerCancion)
    const tocando = /^\/cancionero\/repertorio\/[^/]+\/tocar$/.test(pathname) || (pathname.startsWith('/cancionero') && new URLSearchParams(search).has('directo'));
    useEffect(() => tocando ? enSilencio() : undefined, [tocando]);
    useEffect(() => uid ? empezar(uid) : undefined, [uid]);

    // El enlace de un correo trae un sello: si lo abre con su cuenta, es que ese correo le ha llegado
    useEffect(() => {
        const params = new URLSearchParams(search), correo = params.get('correo');
        if (!uid || !correo) return;
        params.delete('correo');
        void hola({ correo });
        navigate({ pathname, search: params.toString(), hash }, { replace: true, state });
    }, [uid, pathname, search, hash, state, navigate]);

    // Lo que dice el service worker: ha sonado algo con la app delante, o se ha tocado una notificación
    useEffect(() => {
        const sw = navigator.serviceWorker;
        if (!sw) return;
        const oye = ({ data, ports }: MessageEvent) => {
            if (data?.tipo !== 'aviso' && data?.tipo !== 'ir') return;
            ports[0]?.postMessage(true);
            const a = aRuta(data.a, window.location.origin), donde = window.location;
            if (data.tipo === 'ir') { if (a) navigate(a); void hola(); return; }
            // En una canción, un repertorio o tocando, ni un cartel. Y en la pantalla a la que lleva, ya se ve
            if (enDirecto(donde.pathname) || a === donde.pathname + donde.search) return;
            toast(data.titulo, { description: data.texto, ...(a ? { action: { label: 'Ver', onClick: () => navigate(a) } } : {}) });
            if (!a?.startsWith('/messages?chat=')) void refrescar(); // la lista de «Avisos». Los mensajes llegan solos
        };
        sw.addEventListener('message', oye);
        return () => sw.removeEventListener('message', oye);
    }, [navigate]);

    return uid && !enDirecto(pathname) ? <SigueAqui /> : null;
}

/** Al moverse por la app, lo que acaba de llegar ya lo ve en el sobre. Solo al tocar algo: una ventana
 *  abierta en un ordenador donde no hay nadie no puede quitarle los correos */
function SigueAqui() {
    const { uid, chats, vistos } = useMisChats(), aviso = useAvisos().queda?.lista[0]?.cuando ?? 0, { key } = useLocation(), ultimo = useRef(0);
    const nuevo = uid ? chats.reduce((n, c) => chatSinLeer(c, uid, vistos) ? Math.max(n, c.lastMessage!.timestamp) : n, aviso) : 0;
    useEffect(() => { ultimo.current = nuevo; }, [nuevo]);
    useEffect(() => { sigueAqui(ultimo.current); }, [key]);
    useEffect(() => {
        const toca = () => sigueAqui(ultimo.current);
        document.addEventListener('pointerdown', toca, { passive: true });
        return () => document.removeEventListener('pointerdown', toca);
    }, []);
    return null;
}
