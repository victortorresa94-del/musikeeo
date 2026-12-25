import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { artistaNuevo, proveedorNuevo, type Cara } from '../lib/miFicha';
import { generateSlug } from '../services/artistService';
import { guardarMiFicha, leerMiFicha, type Papeles, type Parche } from '../services/fichaService';
import { userService } from '../services/userService';

export type Guardado = 'quieto' | 'guardando' | 'guardado' | 'esperando' | 'mal';
const ESPERA = 800;

/** Tu ficha y lo que le vas cambiando. Se guarda sola: poco después de dejar de escribir, al cambiar
 *  de pantalla y al esconder la app. `null` = no se ha podido leer */
export function useMiFicha(cara: Cara) {
    const { user, userProfile, refreshProfile } = useAuth(), uid = user?.uid, nombre = userProfile?.displayName || user?.displayName || '';
    const [papeles, setPapeles] = useState<Papeles | null | undefined>(undefined), [estado, setEstado] = useState<Guardado>('quieto'), [vez, setVez] = useState(0);
    const ahora = useRef<Papeles | null>(null), existe = useRef(false), cola = useRef<Parche>({}), reloj = useRef(0), turno = useRef<Promise<void>>(Promise.resolve());
    // Lo que la cuenta aún no tiene (foto y ciudad) lo coge de la ficha, y al revés
    const cuenta = useRef({ foto: '', ciudad: '' });
    useEffect(() => { cuenta.current = { foto: userProfile?.photoURL || user?.photoURL || '', ciudad: userProfile?.location || '' }; }, [userProfile, user]);

    useEffect(() => {
        if (!uid) return;
        let vivo = true;
        void leerMiFicha(uid, cara).then(p => {
            if (!vivo) return;
            const { foto, ciudad } = cuenta.current;
            existe.current = cara === 'sala' || !!(p.artista || p.proveedor);
            const n: Papeles = cara === 'musico' ? { ...p, artista: p.artista ?? artistaNuevo(uid, { artistName: nombre, city: ciudad, slug: generateSlug(nombre || 'artista'), ...(foto ? { profilePhoto: foto } : {}) }) }
                : cara === 'tecnico' ? { ...p, proveedor: p.proveedor ?? proveedorNuevo(uid, { businessName: nombre, city: ciudad, coverageAreas: ciudad ? [ciudad] : [], ...(foto ? { photoURL: foto } : {}) }) }
                    : { ...p, perfil: p.perfil ?? { uid, displayName: nombre, primaryMode: 'organizer' } };
            ahora.current = n; setPapeles(n);
        }).catch(e => { console.error('Tu ficha:', e); if (vivo) setPapeles(null); });
        return () => { vivo = false; };
        // El nombre solo hace falta la primera vez
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uid, cara, vez]);

    const guarda = useCallback(() => {
        window.clearTimeout(reloj.current);
        const parche = cola.current;
        if (!uid || !Object.keys(parche).length) return;
        cola.current = {};
        // De una en una y en orden: una vieja nunca pisa a una nueva
        turno.current = turno.current.then(async () => {
            const lento = window.setTimeout(() => setEstado('esperando'), 6000);
            try {
                await guardarMiFicha(uid, cara, existe.current, ahora.current!, parche);
                existe.current = true;
                const foto = parche.profilePhoto || (cara === 'tecnico' && parche.photoURL) || '', ciudad = parche.city || '';
                const suya = { ...(foto && !cuenta.current.foto ? { photoURL: foto } : {}), ...(ciudad && !cuenta.current.ciudad ? { location: ciudad } : {}) };
                if (Object.keys(suya).length) await userService.updateProfile(uid, suya).catch(() => { /* la ficha ya está */ });
                if (cara === 'sala' || Object.keys(suya).length) void refreshProfile();
                if (!Object.keys(cola.current).length) setEstado('guardado');
            } catch (e) {
                console.error('No se ha guardado:', e);
                cola.current = { ...parche, ...cola.current };
                setEstado('mal');
            } finally { window.clearTimeout(lento); }
        });
    }, [uid, cara, refreshProfile]);

    const cambia = useCallback((parche: Parche) => {
        const p = ahora.current;
        if (!p) return;
        const n: Papeles = cara === 'musico' ? { ...p, artista: { ...p.artista!, ...parche } } : cara === 'tecnico' ? { ...p, proveedor: { ...p.proveedor!, ...parche } } : { ...p, perfil: { ...p.perfil!, ...parche } };
        ahora.current = n; setPapeles(n); setEstado('guardando');
        Object.assign(cola.current, parche);
        window.clearTimeout(reloj.current);
        reloj.current = window.setTimeout(guarda, ESPERA);
    }, [cara, guarda]);

    useEffect(() => {
        const oculta = () => { if (document.visibilityState === 'hidden') guarda(); };
        window.addEventListener('pagehide', guarda); document.addEventListener('visibilitychange', oculta);
        return () => { window.removeEventListener('pagehide', guarda); document.removeEventListener('visibilitychange', oculta); guarda(); };
    }, [guarda]);

    const otraVez = useCallback(() => { setPapeles(undefined); setVez(v => v + 1); }, []);
    return { uid, papeles, estado, cambia, guarda, otraVez };
}
