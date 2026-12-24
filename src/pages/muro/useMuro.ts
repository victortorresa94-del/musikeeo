import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { eventService } from '../../services/eventService';
import { explorarService } from '../../services/explorarService';
import { gustosService } from '../../services/gustosService';
import { claveDe, interaccionService, type Contador, type Objetivo } from '../../services/interaccionService';
import { postService } from '../../services/postService';
import { MURO_VACIO, type DatosMuro } from '../../lib/muro';
import { cuantosCambios } from '../../lib/vistos';
import { rasgosDeAnuncio, rasgosDeArtista, rasgosDeBolo, rasgosDePost, recomendar, type Declarado, type Rasgos, type Senal } from '../../lib/recomendador';
import type { Post } from '../../types';

// Lo que hay colgado y lo que haces con ello. Se lee una vez por visita, cada cosa en el orden que
// le gusta a cada uno (lib/recomendador): el orden no se mueve mientras miras.

const SIN_CUENTA: Contador = { likes: 0, comentarios: 0 };
interface Leido { de: number; cambios: number; quien: string; datos: DatosMuro; cuentas: Map<string, Contador>; gustan: Set<string> }
// Al volver de una ficha, el muro sale tal como estaba y en el mismo sitio
let leido: Leido | null = null;
const FRESCO = 5 * 60_000;
const guardado = (quien: string) => leido && leido.quien === quien && leido.cambios === cuantosCambios() && Date.now() - leido.de < FRESCO ? leido : null;

export function useMuro() {
    const navigate = useNavigate(), { pathname, search } = useLocation();
    const { user, userProfile, loading, profileLoading } = useAuth();
    const uid = user?.uid ?? null, listo = !loading && !profileLoading, quien = uid ?? 'invitado';
    const [estado, setEstado] = useState<Leido | null>(() => listo ? guardado(quien) : null);

    useEffect(() => {
        if (!listo || guardado(quien)) return;
        let vivo = true;
        const cambios = cuantosCambios(), nada = <T,>() => [] as T[];
        Promise.all([
            // Sin permiso o sin red, cada cosa por su lado: lo que llegue, se cuelga
            postService.recent(40).catch(nada<Post>), explorarService.artistas().catch(nada<DatosMuro['artistas'][number]>), explorarService.tecnicos().catch(nada<DatosMuro['tecnicos'][number]>),
            explorarService.salas().catch(nada<DatosMuro['salas'][number]>), eventService.getUpcomingEvents().catch(nada<DatosMuro['bolos'][number]>), explorarService.anuncios().catch(nada<DatosMuro['anuncios'][number]>),
            gustosService.usar(uid),
        ]).then(async ([posts, artistas, tecnicos, salas, bolos, anuncios, gustos]) => {
            const claves = [...posts.map(p => `post_${p.id}`), ...artistas.map(a => `artista_${a.id}`)];
            const [cuentas, gustan] = await Promise.all([
                interaccionService.contadores(claves).catch(() => new Map<string, Contador>()),
                uid ? interaccionService.misMeGusta(uid, claves).catch(() => new Set<string>()) : new Set<string>(),
            ]);
            if (!vivo) return;
            const declarado: Declarado = { uid: uid ?? undefined, rol: userProfile?.primaryMode, estilos: userProfile?.genres, ciudad: userProfile?.location };
            const ahora = Date.now(), artistaDe = new Map(artistas.map(a => [a.userId, a]));
            const ordena = <T,>(cosas: T[], rasgos: (x: T) => Rasgos): T[] => {
                const de = new Map(cosas.map(x => [rasgos(x).clave, x]));
                return recomendar(cosas.map(rasgos), gustos, declarado, ahora).map(x => de.get(x.rasgos.clave)!).filter(Boolean);
            };
            leido = {
                de: ahora, cambios, quien, cuentas, gustan,
                datos: {
                    posts: ordena(posts, p => rasgosDePost(p, cuentas.get(`post_${p.id}`), artistaDe.get(p.authorId))),
                    artistas: ordena(artistas, a => rasgosDeArtista(a, cuentas.get(`artista_${a.id}`))),
                    bolos: ordena(bolos, rasgosDeBolo), anuncios: ordena(anuncios, rasgosDeAnuncio), tecnicos, salas,
                },
            };
            setEstado(leido);
        });
        return () => { vivo = false; };
    }, [listo, quien]); // eslint-disable-line react-hooks/exhaustive-deps

    const cambia = useCallback((f: (e: Leido) => Partial<Leido>) => setEstado(e => {
        if (!e) return e;
        leido = { ...e, ...f(e) };
        return leido;
    }), []);

    const datos = estado?.datos ?? MURO_VACIO;
    const rasgos = useMemo(() => {
        const artistaDe = new Map(datos.artistas.map(a => [a.userId, a]));
        return new Map([...datos.posts.map(p => rasgosDePost(p, undefined, artistaDe.get(p.authorId))), ...datos.artistas.map(a => rasgosDeArtista(a, undefined)), ...datos.bolos.map(rasgosDeBolo), ...datos.anuncios.map(rasgosDeAnuncio)].map(r => [r.clave, r]));
    }, [datos]);
    /** Lo que haces aquí, para que mañana salga antes lo que te va */
    const senal = useCallback((clave: string, s: Senal) => { const r = rasgos.get(clave); if (r) gustosService.registrar(r, s); }, [rasgos]);

    const mueve = useCallback((clave: string, campo: keyof Contador, n: number) => cambia(e => {
        const c = e.cuentas.get(clave) ?? SIN_CUENTA;
        return { cuentas: new Map(e.cuentas).set(clave, { ...c, [campo]: Math.max(0, c[campo] + n) }) };
    }), [cambia]);

    const meGusta = useCallback(async (o: Objetivo, on: boolean) => {
        if (!uid) { navigate('/login', { state: { from: pathname + search } }); return; }
        const clave = claveDe(o);
        const pone = (si: boolean) => {
            cambia(e => { const g = new Set(e.gustan); if (si) g.add(clave); else g.delete(clave); return { gustan: g }; });
            mueve(clave, 'likes', si ? 1 : -1);
        };
        pone(on);
        senal(clave, on ? 'me_gusta' : 'quitar_me_gusta');
        try { await interaccionService.setMeGusta(o, uid, on); } catch { pone(!on); toast.error('No se ha podido guardar. Prueba otra vez.'); }
    }, [uid, navigate, pathname, search, cambia, mueve, senal]);

    const cuelga = useCallback((p: Post) => cambia(e => ({ datos: { ...e.datos, posts: [p, ...e.datos.posts] } })), [cambia]);
    const quita = useCallback(async (p: Post) => {
        try {
            await postService.remove(p);
            cambia(e => ({ datos: { ...e.datos, posts: e.datos.posts.filter(x => x.id !== p.id) } }));
            toast.success('Quitado del muro');
        } catch { toast.error('No se ha podido quitar. Prueba otra vez.'); }
    }, [cambia]);

    const denuncia = useCallback(async (p: Post) => {
        if (!uid) { navigate('/login', { state: { from: pathname + search } }); return; }
        try { await postService.report(p.id, uid, 'contenido inapropiado'); toast.success('Gracias. Lo revisamos.'); } catch { toast.error('No se ha podido enviar. Prueba otra vez.'); }
    }, [uid, navigate, pathname, search]);

    return {
        uid, listo, cargando: !estado, datos, senal, meGusta, mueve, cuelga, quita, denuncia,
        cuenta: useCallback((clave: string) => estado?.cuentas.get(clave) ?? SIN_CUENTA, [estado]),
        gusta: useCallback((clave: string) => !!estado?.gustan.has(clave), [estado]),
    };
}
