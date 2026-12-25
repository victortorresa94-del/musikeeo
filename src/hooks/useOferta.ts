import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { traerReacciones } from './useReacciones';
import { eventService } from '../services/eventService';
import { explorarService } from '../services/explorarService';
import { gustosService } from '../services/gustosService';
import { postService } from '../services/postService';
import { OFERTA_VACIA, type DatosOferta } from '../lib/oferta';
import { deVerdadPrimero } from '../lib/ejemplo';
import { cuantosCambios } from '../lib/vistos';
import { esSala } from '../lib/persona';
import { rasgosDeAnuncio, rasgosDeArtista, rasgosDeBolo, rasgosDePost, recomendar, type Declarado, type Rasgos, type Senal } from '../lib/recomendador';
import type { Post } from '../types';

// Lo que hay publicado y lo que haces con ello. Se lee una vez por visita, cada cosa en el orden que
// le gusta a cada uno (lib/recomendador): el orden no se mueve mientras miras.

interface Leido { de: number; cambios: number; quien: string; datos: DatosOferta }
// Al volver de una ficha, la lista sale tal como estaba y en el mismo sitio
let leido: Leido | null = null;
const FRESCO = 5 * 60_000;
const guardado = (quien: string) => leido && leido.quien === quien && leido.cambios === cuantosCambios() && Date.now() - leido.de < FRESCO ? leido : null;

export function useOferta() {
    const { user, userProfile, loading, profileLoading } = useAuth();
    const uid = user?.uid ?? null, listo = !loading && !profileLoading, quien = uid ?? 'invitado';
    const [estado, setEstado] = useState<Leido | null>(() => listo ? guardado(quien) : null);

    useEffect(() => {
        if (!listo || guardado(quien)) return;
        let vivo = true;
        const cambios = cuantosCambios(), nada = <T,>() => [] as T[];
        Promise.all([
            // Sin permiso o sin red, cada cosa por su lado: lo que llegue, sale
            postService.recent(40).catch(nada<Post>), explorarService.artistas().catch(nada<DatosOferta['artistas'][number]>), explorarService.tecnicos().catch(nada<DatosOferta['tecnicos'][number]>),
            explorarService.salas().catch(nada<DatosOferta['salas'][number]>), eventService.getUpcomingEvents().catch(nada<DatosOferta['bolos'][number]>), explorarService.anuncios().catch(nada<DatosOferta['anuncios'][number]>),
            gustosService.usar(uid),
        ]).then(async ([posts, artistas, tecnicos, salas, bolos, anuncios, gustos]) => {
            const cuentas = await traerReacciones(uid, [...posts.map(p => `post_${p.id}`), ...artistas.map(a => `artista_${a.id}`)]);
            if (!vivo) return;
            const declarado: Declarado = { uid: uid ?? undefined, rol: userProfile?.primaryMode, estilos: userProfile?.genres, ciudad: userProfile?.location };
            const ahora = Date.now(), artistaDe = new Map(artistas.map(a => [a.userId, a]));
            const ordena = <T,>(cosas: T[], rasgos: (x: T) => Rasgos): T[] => {
                const de = new Map(cosas.map(x => [rasgos(x).clave, x]));
                return recomendar(cosas.map(rasgos), gustos, declarado, ahora).map(x => de.get(x.rasgos.clave)!).filter(Boolean);
            };
            leido = {
                de: ahora, cambios, quien,
                datos: {
                    posts: ordena(posts, p => rasgosDePost(p, cuentas.get(`post_${p.id}`), artistaDe.get(p.authorId))),
                    artistas: deVerdadPrimero(ordena(artistas, a => rasgosDeArtista(a, cuentas.get(`artista_${a.id}`)))),
                    bolos: ordena(bolos, rasgosDeBolo), anuncios: deVerdadPrimero(ordena(anuncios, rasgosDeAnuncio)), tecnicos: deVerdadPrimero(tecnicos), salas: deVerdadPrimero(salas.filter(esSala)),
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

    const datos = estado?.datos ?? OFERTA_VACIA;
    const rasgos = useMemo(() => {
        const artistaDe = new Map(datos.artistas.map(a => [a.userId, a]));
        return new Map([...datos.posts.map(p => rasgosDePost(p, undefined, artistaDe.get(p.authorId))), ...datos.artistas.map(a => rasgosDeArtista(a, undefined)), ...datos.bolos.map(rasgosDeBolo), ...datos.anuncios.map(rasgosDeAnuncio)].map(r => [r.clave, r]));
    }, [datos]);
    /** Lo que haces aquí, para que mañana salga antes lo que te va */
    const senal = useCallback((clave: string, s: Senal) => { const r = rasgos.get(clave); if (r) gustosService.registrar(r, s); }, [rasgos]);

    const cuelga = useCallback((p: Post) => cambia(e => ({ datos: { ...e.datos, posts: [p, ...e.datos.posts.filter(x => x.id !== p.id)] } })), [cambia]);
    const descuelga = useCallback((p: Post) => cambia(e => ({ datos: { ...e.datos, posts: e.datos.posts.filter(x => x.id !== p.id) } })), [cambia]);

    return { uid, cargando: !estado, datos, senal, cuelga, descuelga };
}
