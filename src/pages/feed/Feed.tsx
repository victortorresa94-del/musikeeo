import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useOrdenador, useOrdenadorAncho } from '../../hooks/useMedia';
import ReelsViewer from '../reels/ReelsViewer';
import { eventService } from '../../services/eventService';
import { enCiudad, explorarService } from '../../services/explorarService';
import { postService } from '../../services/postService';
import { claveDe, interaccionService, type Contador, type Objetivo } from '../../services/interaccionService';
import { gustosService } from '../../services/gustosService';
import {
    rasgosDeAnuncio, rasgosDeArtista, rasgosDeBolo, rasgosDePost, recomendar,
    type Declarado, type Rasgos, type Senal,
} from '../../lib/recomendador';
import { fraseDelDia, tuSemana, type Frase } from '../../lib/portada';
import { MOMENTOS } from '../../config/categorias';
import { escenaDeBolo, OBJETO_3D } from '../../config/objetos3d';
import { esUrgente, precioBolo } from '../../components/bolos/tablon';
import type { Artist, Event, Listing, Post } from '../../types';
import type { Bolo, Repertorio, Tarea } from '../../types/cancionero';
import type { Reel } from '../../types/reels';
import { claveDeReel, idReelArtista, objetivoDeReel, reelsDe } from '../../services/reelsReales';
import { NewPostSheet } from '../../components/feed/NewPostSheet';
import { HojaComentarios, type DestinoComentarios } from '../../components/feed/HojaComentarios';
import { CabeceraDia, EsqueletoPortada, PortadaDelDia, type HistoriaPortada, type PiezaBaldosa } from '../../components/feed/Portada';
import { BaldosaCancionero, BolosParaTi, CreaTuFicha, MercadoLateral, PieLegal, TeHaceFalta, TuSemana } from '../../components/feed/Laterales';
import { Caras, Compositor, EsqueletoFeed, FilaMercado, TarjetaArtistaGrande, TarjetaPost, Visto } from '../../components/feed/TarjetasFeed';

// El Feed (dic-2026): arriba, la portada del día (la fecha, lo tuyo y un mosaico con lo mejor de
// hoy); debajo, lo que sube la gente, con lo tuyo a la izquierda y los bolos a la derecha en el
// ordenador. Todo sale de Firestore y de tu Cancionero. Dentro de cada carril manda el algoritmo
// (src/lib/recomendador.ts): lo que encaja con tus gustos, lo reciente, lo que gusta a la comunidad
// y algo de descubrimiento. El orden se calcula al entrar y no se mueve mientras miras: lo que
// haces hoy cambia el feed de la próxima vez.

const TANDA = 8;

type Grande = { kind: 'post'; clave: string; p: Post } | { kind: 'artista'; clave: string; a: Artist };
type Orden = { grandes: string[]; bolos: string[]; anuncios: string[] };

const SIN_CUENTA: Contador = { likes: 0, comentarios: 0 };
const VISITA = 'musikeeo-feed-visita';

const ciudad = (s?: string) => (s || '').split(',')[0].trim();
const linea = (...xs: (string | undefined | false)[]) => xs.filter(Boolean).join(' · ');

/** La primera frase de un texto, sin las #etiquetas, para ponerla sobre la foto */
const titular = (s: string) => s.replace(/#[\p{L}\p{N}_]+/gu, '').trim().split(/\n|(?<=[.!?])\s/)[0].trim().slice(0, 80);

// Cuándo entró por última vez, y se apunta esta. En la misma media hora sigue siendo la misma visita
function ultimaVisita(): number | null {
    try {
        const [ahora, antes] = [Date.now(), JSON.parse(localStorage.getItem(VISITA) || 'null') as { de: number; previa: number | null } | null];
        if (antes && ahora - antes.de < 1_800_000) return antes.previa;
        localStorage.setItem(VISITA, JSON.stringify({ de: ahora, previa: antes?.de ?? null }));
        return antes?.de ?? null;
    } catch { return null; }
}

// Lo apuntado en el Cancionero de este aparato, sin cargarlo entero ni gastar lecturas de la nube
function delCancionero(uid: string | null) {
    const leer = <T,>(que: string): T[] => {
        try { const v = JSON.parse(localStorage.getItem(`musikeeo-${que}-v1:${uid ?? 'invitado'}`) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
    };
    const repertorios = leer<Repertorio>('repertorios');
    return {
        canciones: leer('cancionero').length, repertorios: repertorios.length,
        citas: tuSemana({ bolos: leer<Bolo>('bolos'), repertorios, tareas: leer<Tarea>('tareas'), hoy: new Date() }),
    };
}

export default function Feed() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, userProfile, loading, profileLoading } = useAuth();
    const ordenador = useOrdenador();
    const ancho = useOrdenadorAncho();
    const [cargando, setCargando] = useState(true);
    const [posts, setPosts] = useState<Post[]>([]);
    const [artistas, setArtistas] = useState<Artist[]>([]);
    const [bolos, setBolos] = useState<Event[]>([]);
    const [anuncios, setAnuncios] = useState<Listing[]>([]);
    const [contadores, setContadores] = useState<Map<string, Contador>>(new Map());
    const [likedIds, setLikedIds] = useState<Set<string>>(new Set());   // claves: post_… / artista_…
    const [orden, setOrden] = useState<Orden | null>(null);
    const [frase, setFrase] = useState<Frase | null>(null);
    const [recienSubidos, setRecienSubidos] = useState<string[]>([]);
    const [composerOpen, setComposerOpen] = useState(false);
    const [comentarios, setComentarios] = useState<DestinoComentarios | null>(null);
    const [cuantos, setCuantos] = useState(TANDA);

    // Se espera a saber quién es (y su perfil) para ordenar una sola vez
    const listo = !loading && !profileLoading;
    const uid = user?.uid;
    const mio = useMemo(() => listo ? delCancionero(uid ?? null) : { canciones: 0, repertorios: 0, citas: [] }, [listo, uid]);
    useEffect(() => {
        if (!listo) return;
        let vivo = true;
        const previa = ultimaVisita();
        Promise.all([
            // Las reglas de «posts» pueden no estar desplegadas: sin permiso, lista vacía
            postService.recent(40).catch(() => [] as Post[]),
            explorarService.artistas().catch(() => [] as Artist[]),
            eventService.getUpcomingEvents().catch(() => [] as Event[]),
            explorarService.anuncios().catch(() => [] as Listing[]),
            gustosService.usar(uid ?? null),
        ]).then(async ([p, a, e, l, gustos]) => {
            const conImagen = a.filter(x => x.coverPhoto || x.profilePhoto || x.clipUrl);
            const claves = [...p.map(x => `post_${x.id}`), ...conImagen.map(x => `artista_${x.id}`)];
            const [cuentas, mios] = await Promise.all([
                interaccionService.contadores(claves).catch(() => new Map<string, Contador>()),
                uid ? interaccionService.misMeGusta(uid, claves).catch(() => new Set<string>()) : Promise.resolve(new Set<string>()),
            ]);
            if (!vivo) return;

            // El orden de cada carril, con lo que se sabe ahora
            const artistaDe = new Map(a.map(x => [x.userId, x]));
            const declarado: Declarado = {
                uid, rol: userProfile?.primaryMode, estilos: userProfile?.genres, ciudad: userProfile?.location,
            };
            const ahora = Date.now();
            const grandes = recomendar([
                ...p.map(x => rasgosDePost(x, cuentas.get(`post_${x.id}`), artistaDe.get(x.authorId))),
                ...conImagen.map(x => rasgosDeArtista(x, cuentas.get(`artista_${x.id}`))),
            ], gustos, declarado, ahora);
            const ordenBolos = recomendar(e.map(rasgosDeBolo), gustos, declarado, ahora);
            const ordenAnuncios = recomendar(l.map(rasgosDeAnuncio), gustos, declarado, ahora);

            setPosts(p);
            setArtistas(conImagen);
            setBolos(e);
            setAnuncios(l);
            setContadores(cuentas);
            setLikedIds(mios);
            setOrden({
                grandes: grandes.map(x => x.rasgos.clave),
                bolos: ordenBolos.map(x => x.rasgos.clave),
                anuncios: ordenAnuncios.map(x => x.rasgos.clave),
            });
            setFrase(fraseDelDia({ hoy: new Date(), citas: mio.citas, bolos: e, ultimaVisita: previa }));
            setCargando(false);
        });
        return () => { vivo = false; };
    }, [listo, uid]); // eslint-disable-line react-hooks/exhaustive-deps

    // Rasgos de cada cosa, para apuntar los gestos
    const rasgosPorClave = useMemo(() => {
        const artistaDe = new Map(artistas.map(x => [x.userId, x]));
        const m = new Map<string, Rasgos>();
        const poner = (r: Rasgos) => m.set(r.clave, r);
        posts.forEach(x => poner(rasgosDePost(x, contadores.get(`post_${x.id}`), artistaDe.get(x.authorId))));
        artistas.forEach(x => poner(rasgosDeArtista(x, contadores.get(`artista_${x.id}`))));
        bolos.forEach(x => poner(rasgosDeBolo(x)));
        anuncios.forEach(x => poner(rasgosDeAnuncio(x)));
        return m;
    }, [posts, artistas, bolos, anuncios, contadores]);

    const senal = useCallback((clave: string, s: Senal) => {
        const r = rasgosPorClave.get(clave);
        if (r) gustosService.registrar(r, s);
    }, [rasgosPorClave]);

    const [searchParams, setSearchParams] = useSearchParams();
    const openComposer = () => user ? setComposerOpen(true) : navigate('/login', { state: { from: '/feed?subir=1' } });
    // «Publicar → un vídeo o una foto» llega con ?subir=1 (sin cuenta, primero entra y vuelve aquí)
    const pideSubir = searchParams.get('subir') === '1';
    useEffect(() => {
        if (pideSubir && !loading && !user) navigate('/login', { replace: true, state: { from: '/feed?subir=1' } });
    }, [pideSubir, loading, user, navigate]);
    const cerrarComposer = () => {
        setComposerOpen(false);
        if (pideSubir) setSearchParams({}, { replace: true });
    };

    const objetivoPost = (p: Post): Objetivo => ({ tipo: 'post', refId: p.id, duenioId: p.authorId });
    const objetivoArtista = (a: Artist): Objetivo => ({ tipo: 'artista', refId: a.id, duenioId: a.userId });
    const cuenta = (clave: string) => contadores.get(clave) || SIN_CUENTA;

    const moverContador = (clave: string, campo: keyof Contador, delta: number) =>
        setContadores(prev => {
            const n = new Map(prev);
            const c = n.get(clave) || SIN_CUENTA;
            n.set(clave, { ...c, [campo]: Math.max(0, c[campo] + delta) });
            return n;
        });

    const cambiarMeGusta = async (o: Objetivo, on: boolean) => {
        if (!user) { navigate('/login', { state: { from: location.pathname + location.search } }); return; }
        const clave = claveDe(o);
        const aplicar = (x: boolean) => {
            setLikedIds(prev => { const n = new Set(prev); if (x) n.add(clave); else n.delete(clave); return n; });
            moverContador(clave, 'likes', x ? 1 : -1);
        };
        aplicar(on);
        senal(clave, on ? 'me_gusta' : 'quitar_me_gusta');
        try { await interaccionService.setMeGusta(o, user.uid, on); }
        catch { aplicar(!on); toast.error('No se pudo guardar el me gusta'); }
    };

    const abrirComentarios = (o: Objetivo, titulo: string) => setComentarios({ objetivo: o, titulo });
    const cerrarComentarios = useCallback(() => setComentarios(null), []);
    const alComentar = (d: DestinoComentarios) => {
        const clave = claveDe(d.objetivo);
        moverContador(clave, 'comentarios', 1);
        senal(clave, 'comentar');
    };
    const alBorrarComentario = (d: DestinoComentarios) => moverContador(claveDe(d.objetivo), 'comentarios', -1);

    const deletePost = async (p: Post) => {
        if (!window.confirm('¿Eliminar esta publicación?')) return;
        try { await postService.remove(p); setPosts(prev => prev.filter(x => x.id !== p.id)); toast.success('Publicación eliminada'); }
        catch { toast.error('No se pudo eliminar'); }
    };

    const alPublicar = (p: Post) => {
        setPosts(prev => [p, ...prev]);
        setRecienSubidos(prev => [`post_${p.id}`, ...prev]);
    };

    // Visor de vídeos (?reel=id): recorre los vídeos reales (publicaciones y clips de artista)
    const openReelId = searchParams.get('reel');
    const openReel = (id: string) => setSearchParams({ reel: id });
    const closeReel = () => {
        // Si se abrió desde el feed, «atrás» de verdad; si entró por enlace directo, quitar el parámetro
        if (location.key !== 'default') navigate(-1);
        else setSearchParams({}, { replace: true });
    };
    const abrirClip = (a: Artist) => { senal(`artista_${a.id}`, 'abrir'); openReel(idReelArtista(a)); };
    // El visor sigue el mismo orden que el feed
    const viewerReels = useMemo(() => {
        const pos = new Map((orden?.grandes || []).map((c, i) => [c, i]));
        return reelsDe(posts, artistas)
            .map(r => { const c = contadores.get(claveDeReel(r)) || SIN_CUENTA; return { ...r, likes: c.likes, comments: c.comentarios }; })
            .sort((x, y) => (pos.get(claveDeReel(x)) ?? 1e9) - (pos.get(claveDeReel(y)) ?? 1e9));
    }, [posts, artistas, orden, contadores]);
    const likedReels = useMemo(() => new Set(viewerReels.filter(r => likedIds.has(claveDeReel(r))).map(r => r.id)), [viewerReels, likedIds]);
    const viewerIndex = openReelId ? viewerReels.findIndex(r => r.id === openReelId) : -1;

    // Cada carril, en el orden del algoritmo; lo que acabas de subir, arriba del todo
    const enOrden = useMemo(() => {
        const porClave = new Map<string, Grande>([
            ...posts.map(p => [`post_${p.id}`, { kind: 'post' as const, clave: `post_${p.id}`, p }] as const),
            ...artistas.map(a => [`artista_${a.id}`, { kind: 'artista' as const, clave: `artista_${a.id}`, a }] as const),
        ]);
        const claves = orden ? [...recienSubidos, ...orden.grandes.filter(c => !recienSubidos.includes(c))] : [];
        const boloDe = new Map(bolos.map(e => [`bolo_${e.id}`, e]));
        const anuncioDe = new Map(anuncios.map(x => [`anuncio_${x.id}`, x]));
        return {
            grandes: claves.map(c => porClave.get(c)).filter((x): x is Grande => !!x),
            bolos: (orden?.bolos || []).map(c => boloDe.get(c)).filter((x): x is Event => !!x),
            anuncios: (orden?.anuncios || []).map(c => anuncioDe.get(c)).filter((x): x is Listing => !!x),
        };
    }, [orden, recienSubidos, posts, artistas, bolos, anuncios]);

    // ─── La portada del día ─────────────────────────────────────────────────
    const portada = useMemo(() => {
        // En la portada no sales tú: es lo que hacen los demás
        const deOtros = (g: Grande) => (g.kind === 'artista' ? g.a.userId : g.p.authorId) !== uid;
        const grandes = enOrden.grandes.filter(deOtros);
        // La historia: lo primero que tenga una foto que aguante a lo ancho
        const principal = grandes.find(g => g.kind === 'artista' ? !!g.a.coverPhoto : g.p.mediaType === 'image') ?? grandes[0];
        const historia: HistoriaPortada | null = !principal ? null : principal.kind === 'artista'
            ? {
                clave: principal.clave, titulo: principal.a.artistName, foto: principal.a.coverPhoto || principal.a.profilePhoto || principal.a.clipPoster, a: `/artist/${principal.a.slug}`,
                linea: linea((principal.a.genres || []).slice(0, 2).map((g, i) => i ? g.toLowerCase() : g).join(' y '), ciudad(principal.a.city), principal.a.priceFrom ? `desde ${precioBolo(principal.a.priceFrom)}` : ''),
            }
            : {
                clave: principal.clave, foto: principal.p.mediaType === 'image' ? principal.p.mediaUrl : principal.p.posterUrl,
                titulo: titular(principal.p.caption) || principal.p.authorName,
                linea: linea(principal.p.caption ? principal.p.authorName : '', ciudad(principal.p.ciudad)),
                a: principal.p.mediaType === 'image' ? `/profile/${principal.p.authorId}` : undefined,
            };
        const clip = grandes.find((g): g is Extract<Grande, { kind: 'artista' }> => g.kind === 'artista' && !!g.a.clipUrl && g.clave !== principal?.clave)?.a ?? null;
        // Dos baldosas: el bolo que más te encaja y el que más prisa tiene. Sin bolos, dos puertas útiles
        const [primero, ...resto] = enOrden.bolos;
        // La segunda, de otro color que la primera: urgente si hay y, si no, la fecha más cercana
        const otroColor = resto.filter(e => escenaDeBolo(e).fondo !== escenaDeBolo(primero).fondo);
        const conPrisa = resto.find(esUrgente) ?? [...(otroColor.length ? otroColor : resto)].sort((a, b) => a.date.localeCompare(b.date))[0];
        const huecos = MOMENTOS.filter(m => userProfile?.primaryMode === 'organizer' ? m.slug !== 'vender' : true);
        const baldosas: PiezaBaldosa[] = [
            ...(primero ? [{ bolo: primero }] : []), ...(conPrisa ? [{ bolo: conPrisa }] : []),
            ...huecos.map(momento => ({ momento })),
        ].slice(0, 2);
        const anuncio = enOrden.anuncios.find(l => l.images?.[0]) ?? null;
        // Quién hay: de tu ciudad si hay bastantes; si no, los que acaban de llegar
        const fuera = new Set([principal?.clave, clip ? `artista_${clip.id}` : '']);
        const otros = artistas.filter(a => a.userId !== uid && !fuera.has(`artista_${a.id}`));
        const suCiudad = ciudad(userProfile?.location) || null;
        const cerca = suCiudad ? otros.filter(a => enCiudad(a.city, suCiudad)) : [];
        const gente = cerca.length >= 3
            ? { titulo: `Tocan en ${suCiudad}`, artistas: cerca.slice(0, 4) }
            : { titulo: 'Acaban de llegar', artistas: [...otros].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 4) };
        return {
            historia, clip, baldosas, anuncio, gente,
            usados: new Set([principal?.clave, ordenador && clip ? `artista_${clip.id}` : undefined].filter(Boolean) as string[]),
        };
    }, [enOrden, artistas, uid, userProfile?.location, userProfile?.primaryMode, ordenador]);

    const abrirHistoria = () => {
        const h = portada.historia;
        if (!h) return;
        senal(h.clave, 'abrir');
        if (!h.a) openReel(h.clave.replace(/^post_/, ''));
    };

    // Lo que ya está arriba no se repite abajo
    const enBaldosa = new Set(portada.baldosas.flatMap(b => 'bolo' in b ? [b.bolo.id] : []));
    const masBolos = enOrden.bolos.filter(e => !enBaldosa.has(e.id));
    const masAnuncios = enOrden.anuncios.filter(l => !ordenador || l.id !== portada.anuncio?.id);
    const columna = enOrden.grandes.filter(g => !portada.usados.has(g.clave));
    const caras = enOrden.grandes.flatMap(g => g.kind === 'artista' ? [g.a] : []).slice(0, 14);

    // Se van pintando por tandas al bajar
    const fondo = useRef<HTMLDivElement>(null);
    const quedan = columna.length > cuantos;
    useEffect(() => {
        const el = fondo.current;
        if (!el || !quedan) return;
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setCuantos(n => n + TANDA); }, { rootMargin: '1200px 0px' });
        io.observe(el);
        return () => io.disconnect();
    }, [quedan, cuantos]);

    const nombre = userProfile?.displayName || user?.displayName || 'Tú';
    const foto = userProfile?.photoURL || user?.photoURL || undefined;
    const vacio = !cargando && enOrden.grandes.length === 0 && enOrden.bolos.length === 0 && enOrden.anuncios.length === 0;

    // En el móvil, entre publicaciones van saliendo la lista de bolos y el Mercado
    const intercalado = (i: number) => {
        if (i === 0 && !ordenador && masBolos.length > 0) return <BolosParaTi bolos={masBolos} max={3} onAbrir={e => senal(`bolo_${e.id}`, 'abrir')} />;
        if (i === 2 && masAnuncios.length > 2) return <FilaMercado anuncios={masAnuncios.slice(0, 8)} onAbrir={l => senal(`anuncio_${l.id}`, 'abrir')} />;
        return null;
    };

    const publicacion = (g: Grande) => {
        const c = cuenta(g.clave);
        return (
            <Visto onVisto={() => senal(g.clave, 'impresion')}>
                {g.kind === 'post' ? (
                    <TarjetaPost post={g.p} liked={likedIds.has(g.clave)} likes={c.likes} comentarios={c.comentarios} myId={user?.uid}
                        onLike={(p, on) => void cambiarMeGusta(objetivoPost(p), on)} onComentar={() => abrirComentarios(objetivoPost(g.p), g.p.authorName)}
                        onOpen={() => { senal(g.clave, 'abrir'); openReel(g.p.id); }} onDelete={deletePost}
                        onPerfil={() => senal(g.clave, 'perfil')} />
                ) : (
                    <TarjetaArtistaGrande a={g.a} liked={likedIds.has(g.clave)} likes={c.likes} comentarios={c.comentarios}
                        onLike={on => void cambiarMeGusta(objetivoArtista(g.a), on)}
                        onComentar={() => abrirComentarios(objetivoArtista(g.a), g.a.artistName)}
                        onAbrirClip={() => abrirClip(g.a)} onPerfil={() => senal(g.clave, 'perfil')} onIr={navigate} />
                )}
            </Visto>
        );
    };

    const accionPrincipal = 'pulsable h-[52px] px-6 rounded-[14px] bg-primary text-primary-foreground text-[16px] font-bold flex items-center justify-center gap-2';

    return (
        <div className="mx-auto max-w-[1288px] px-4 md:px-6 pt-4 md:pt-7 pb-10 lg:pb-16">
            <CabeceraDia frase={frase} />
            <div className="mt-4 lg:mt-5">
                {cargando ? <EsqueletoPortada /> : (
                    <PortadaDelDia historia={portada.historia} clip={portada.clip} baldosas={portada.baldosas} anuncio={portada.anuncio} gente={portada.gente} ordenador={ordenador}
                        onHistoria={abrirHistoria} onClip={abrirClip} onBolo={e => senal(`bolo_${e.id}`, 'abrir')} onAnuncio={l => senal(`anuncio_${l.id}`, 'abrir')}
                        onArtista={a => senal(`artista_${a.id}`, 'perfil')} />
                )}
            </div>

            <div className="mt-8 lg:mt-12 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[228px_minmax(0,1fr)_320px] lg:gap-10 xl:gap-12 lg:items-start">
                {ancho && (
                    <aside aria-label="Lo tuyo" className="sticky top-[calc(var(--menu)+28px)] space-y-8">
                        {mio.citas.length > 0 && <TuSemana citas={mio.citas} />}
                        {listo && (user ? <BaldosaCancionero canciones={mio.canciones} repertorios={mio.repertorios} /> : <CreaTuFicha />)}
                        {mio.citas.length < 3 && <TeHaceFalta />}
                    </aside>
                )}

                <div className="min-w-0 space-y-10 lg:space-y-12">
                    {(caras.length >= 4 || user) && (
                        <div className="space-y-5">
                            {!cargando && caras.length >= 4 && <Caras artistas={caras} onClip={abrirClip} onPerfil={a => senal(`artista_${a.id}`, 'perfil')} />}
                            {user && <Compositor nombre={nombre} foto={foto} toca={userProfile?.primaryMode !== 'organizer' && userProfile?.primaryMode !== 'provider'} onSubir={openComposer} />}
                        </div>
                    )}

                    {cargando ? <EsqueletoFeed /> : vacio ? (
                        // Vacío honesto: no hay nada que enseñar todavía
                        <section className="py-6 text-center">
                            <img src={OBJETO_3D.microfono} alt="" loading="lazy" className="mx-auto h-[120px] w-[90px] object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.16)]" />
                            <h2 className="mt-3 text-[20px] font-bold text-foreground">Tu feed aún está en silencio</h2>
                            <p className="mt-1 mx-auto max-w-xs text-[15px] text-muted-foreground">Cuando la gente suba vídeos, publique bolos o venda equipo, lo verás aquí.</p>
                            <button onClick={() => user ? openComposer() : navigate('/register')} className={`${accionPrincipal} mt-5 mx-auto`}>
                                {user ? 'Subir el primer vídeo' : 'Crear mi ficha'} <ArrowRight className="h-5 w-5" />
                            </button>
                        </section>
                    ) : (
                        <>
                            {columna.slice(0, cuantos).map((g, i) => (
                                <div key={g.clave} className="space-y-10 lg:space-y-12">
                                    {publicacion(g)}
                                    {intercalado(i)}
                                </div>
                            ))}
                            {columna.length === 0 && intercalado(0)}
                            {columna.length < 3 && intercalado(2)}

                            {quedan ? <div ref={fondo} className="h-24" aria-hidden /> : (
                                // Final del feed: qué hacer ahora
                                <section className="pt-2 pb-2 text-center">
                                    <span className="mx-auto h-12 w-12 rounded-full bg-fill flex items-center justify-center text-foreground"><Check className="h-6 w-6" strokeWidth={2.5} /></span>
                                    <h2 className="mt-3 text-[20px] font-bold text-foreground">Ya estás al día</h2>
                                    <p className="mt-1 mb-5 mx-auto max-w-xs text-[15px] text-muted-foreground">
                                        {user ? 'Sube un vídeo tocando y aparece aquí para toda la escena.' : 'Crea tu ficha gratis para publicar y que te encuentren.'}
                                    </p>
                                    <div className="flex flex-col sm:flex-row gap-2 justify-center">
                                        <button onClick={() => user ? openComposer() : navigate('/register')} className={accionPrincipal}>
                                            {user ? 'Subir un vídeo' : 'Crear mi ficha'} <ArrowRight className="h-5 w-5" />
                                        </button>
                                        <Link to="/explorar" className="pulsable h-[52px] px-6 rounded-[14px] bg-fill text-foreground text-[16px] font-bold flex items-center justify-center">Explorar Musikeeo</Link>
                                    </div>
                                </section>
                            )}
                        </>
                    )}
                </div>

                {ordenador && (
                    <aside aria-label="Bolos y Mercado" className="sticky top-[calc(var(--menu)+28px)] space-y-9">
                        {!ancho && mio.citas.length > 0 && <TuSemana citas={mio.citas} />}
                        {cargando
                            ? <div aria-hidden className="animate-pulse space-y-4">{[0, 1, 2].map(i => <div key={i} className="h-[62px] rounded-2xl bg-fill" />)}</div>
                            : <BolosParaTi bolos={masBolos.length ? masBolos : enOrden.bolos} onAbrir={e => senal(`bolo_${e.id}`, 'abrir')} />}
                        {!ancho && listo && (user ? <BaldosaCancionero canciones={mio.canciones} repertorios={mio.repertorios} /> : <CreaTuFicha />)}
                        {!cargando && columna.length < 3 && masAnuncios.length > 0 && <MercadoLateral anuncios={masAnuncios} onAbrir={l => senal(`anuncio_${l.id}`, 'abrir')} />}
                        <PieLegal />
                    </aside>
                )}
            </div>

            <NewPostSheet open={composerOpen || (pideSubir && !!user)} onClose={cerrarComposer} onPosted={alPublicar} />
            <HojaComentarios destino={comentarios} onCerrar={cerrarComentarios} onComentado={alComentar} onBorrado={alBorrarComentario} />
            {createPortal(
                <AnimatePresence>
                    {openReelId && viewerIndex >= 0 && (
                        <ReelsViewer key="viewer" reels={viewerReels} initialIndex={viewerIndex} onClose={closeReel}
                            likedIds={likedReels} onLike={(r: Reel, on: boolean) => void cambiarMeGusta(objetivoDeReel(r), on)}
                            onComentar={(r: Reel) => abrirComentarios(objetivoDeReel(r), r.authorName)}
                            onSenal={(r: Reel, s: Senal) => senal(claveDeReel(r), s)} />
                    )}
                </AnimatePresence>,
                document.body
            )}
        </div>
    );
}
