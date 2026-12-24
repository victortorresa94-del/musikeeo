import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
    BadgeCheck, ChevronRight, Flag, Heart, ImagePlus, MessageCircle, MoreHorizontal, Music2, Play, Share2, Trash2, UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';
import { useDesplegable } from '../../hooks/useDesplegable';
import { postService } from '../../services/postService';
import { precioBolo } from '../bolos/tablon';
import { Foto, TarjetaAnuncio } from '../explorar/Tarjetas';
import { Avatar } from '../ui/Avatar';
import { VideoSolo } from './VideoSolo';
import type { Artist, Listing, Post } from '../../types';

// Las piezas de la columna del Feed (sueño «La foto manda», dic-2026): la foto a todo lo ancho y,
// debajo, quién es, qué cuenta y los botones. Sin cajas alrededor ni texto encima de la foto.

const fmt = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '')}K` : String(n);
const ciudad = (s?: string) => (s || '').split(',')[0].trim();
const linea = (...xs: (string | undefined | false)[]) => xs.filter(Boolean).join(' · ');

/** «hace 5 min», «hace 3 h», «ayer» o «20 oct» */
function haceCuanto(iso: string) {
    const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (isNaN(m)) return '';
    if (m < 60) return `hace ${Math.max(1, m)} min`;
    if (m < 1440) return `hace ${Math.floor(m / 60)} h`;
    if (m < 2880) return 'ayer';
    return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
}

// Corazón que estalla con el doble toque
function Estallido({ n, onFin }: { n: number; onFin: () => void }) {
    return (
        <AnimatePresence>
            {n > 0 && (
                <motion.span
                    key={n}
                    initial={{ scale: 0.3, opacity: 0 }}
                    animate={{ scale: [0.3, 1.15, 1], opacity: [0, 1, 1] }}
                    exit={{ scale: 1.4, opacity: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    onAnimationComplete={() => setTimeout(onFin, 250)}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                    <Heart className="h-24 w-24 text-white fill-white drop-shadow-[0_6px_16px_rgba(0,0,0,0.35)]" />
                </motion.span>
            )}
        </AnimatePresence>
    );
}

// ─── Avisa una vez cuando la tarjeta ha estado a la vista (60 % durante 1 s) ─
export function Visto({ onVisto, children }: { onVisto: () => void; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const aviso = useRef(onVisto);
    useEffect(() => { aviso.current = onVisto; }, [onVisto]);
    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        let t: ReturnType<typeof setTimeout> | null = null;
        let hecho = false;
        const io = new IntersectionObserver(([e]) => {
            if (hecho) return;
            if (e.intersectionRatio >= 0.6) t ??= setTimeout(() => { hecho = true; aviso.current(); io.disconnect(); }, 1000);
            else if (t) { clearTimeout(t); t = null; }
        }, { threshold: [0, 0.6] });
        io.observe(el);
        return () => { io.disconnect(); if (t) clearTimeout(t); };
    }, []);
    return <div ref={ref}>{children}</div>;
}

// ─── La base de cada publicación ─────────────────────────────────────────────
interface Opcion { icono: typeof Heart; texto: string; peligro?: boolean; a?: string; hacer?: () => void }

function Mas({ opciones }: { opciones: Opcion[] }) {
    const { abierto, alternar, cerrar, caja } = useDesplegable();
    const fila = 'w-full h-11 px-3 rounded-xl flex items-center gap-3 text-[15px] text-left hover:bg-fill focus-visible:bg-fill focus:outline-none';
    return (
        <div ref={caja} className="relative">
            <button onClick={alternar} aria-label="Más opciones" aria-haspopup="menu" aria-expanded={abierto} className="pulsable h-11 w-10 flex items-center justify-center text-muted-foreground hover:text-foreground">
                <MoreHorizontal className="h-[22px] w-[22px]" />
            </button>
            <AnimatePresence>
                {abierto && (
                    <motion.div role="menu" initial={{ opacity: 0, scale: 0.96, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute right-0 top-11 z-20 w-60 origin-top-right rounded-[18px] bg-sheet border border-hairline shadow-e3 p-1.5 text-foreground">
                        {opciones.map(o => o.a
                            ? <Link key={o.texto} role="menuitem" to={o.a} onClick={cerrar} className={fila}><o.icono className="h-[18px] w-[18px] shrink-0 text-muted-foreground" /> <span className="truncate">{o.texto}</span></Link>
                            : <button key={o.texto} role="menuitem" onClick={() => { cerrar(); o.hacer?.(); }} className={cn(fila, o.peligro && 'text-destructive')}><o.icono className={cn('h-[18px] w-[18px] shrink-0', !o.peligro && 'text-muted-foreground')} /> <span className="truncate">{o.texto}</span></button>)}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function Publicacion({ medio, etiquetaMedio, forma, perfil, foto, nombre, verificado, bajada, texto, liked, likes, comentarios, opciones, onLike, onComentar, onAbrir, onPerfil, video }: {
    medio: ReactNode; etiquetaMedio: string; forma: string; perfil: string; foto?: string; nombre: string; verificado?: boolean;
    bajada: string; texto?: ReactNode; liked: boolean; likes: number; comentarios: number; opciones: Opcion[];
    onLike: (on: boolean) => void; onComentar: () => void; onAbrir?: () => void; onPerfil?: () => void; video?: boolean;
}) {
    const [burst, setBurst] = useState(0);
    const ultimo = useRef(0);
    const like = (forzar?: boolean) => {
        if (!liked || forzar) setBurst(b => b + 1);
        if (!forzar || !liked) onLike(!liked);
        if (navigator.vibrate) navigator.vibrate(10);
    };
    // Un toque abre; doble toque da «me gusta»
    const tocar = () => {
        const ahora = Date.now();
        if (ahora - ultimo.current < 280) { ultimo.current = 0; like(true); return; }
        ultimo.current = ahora;
        if (onAbrir) setTimeout(() => { if (ultimo.current === ahora) onAbrir(); }, 290);
    };
    const boton = 'pulsable h-11 min-w-10 px-1.5 flex items-center justify-center gap-1.5 text-foreground';
    return (
        <article>
            <div className={cn('relative rounded-[22px] overflow-hidden bg-fill', forma)}>
                <button type="button" onClick={tocar} aria-label={etiquetaMedio} className="absolute inset-0 block w-full select-none touch-manipulation cursor-pointer">{medio}</button>
                {video && <span className="pointer-events-none absolute top-3 left-3 h-8 w-8 rounded-full bg-black/45 backdrop-blur flex items-center justify-center text-white"><Play className="h-3.5 w-3.5 fill-current ml-0.5" /></span>}
                <Estallido n={burst} onFin={() => setBurst(0)} />
            </div>
            <div className="mt-3 flex items-center gap-3">
                <Link to={perfil} onClick={onPerfil} aria-hidden tabIndex={-1} className="pulsable shrink-0"><Avatar src={foto} name={nombre} className="h-11 w-11 text-[16px]" /></Link>
                <div className="min-w-0 flex-1">
                    <Link to={perfil} onClick={onPerfil} className="flex items-center gap-1 text-[16px] font-bold leading-tight text-foreground hover:underline underline-offset-2">
                        <span className="truncate">{nombre}</span>
                        {verificado && <BadgeCheck className="h-4 w-4 shrink-0" aria-label="Verificado" />}
                    </Link>
                    {bajada && <p className="mt-0.5 truncate text-[14px] leading-tight text-muted-foreground">{bajada}</p>}
                </div>
                <div className="shrink-0 flex items-center -mr-2">
                    <button onClick={() => like()} aria-pressed={liked} aria-label={liked ? 'Quitar me gusta' : 'Me gusta'} className={boton}>
                        <motion.span animate={liked ? { scale: [1, 1.3, 1] } : { scale: 1 }} transition={{ duration: 0.3 }}><Heart className={cn('h-6 w-6', liked && 'fill-destructive text-destructive')} strokeWidth={1.9} /></motion.span>
                        {/* Los números solo salen si hay algo: nunca un contador inventado */}
                        {likes > 0 && <span className="text-[14px] font-semibold tabular-nums">{fmt(likes)}</span>}
                    </button>
                    <button onClick={onComentar} aria-label={comentarios > 0 ? `Ver los ${comentarios} comentarios` : 'Comentar'} className={boton}>
                        <MessageCircle className="h-6 w-6" strokeWidth={1.9} />
                        {comentarios > 0 && <span className="text-[14px] font-semibold tabular-nums">{fmt(comentarios)}</span>}
                    </button>
                    <Mas opciones={opciones} />
                </div>
            </div>
            {texto && <div className="mt-2 text-[16px] leading-[1.45] text-foreground lg:pl-14">{texto}</div>}
        </article>
    );
}

async function compartir(titulo: string, url: string, texto?: string) {
    const entera = `${window.location.origin}${url}`;
    try {
        if (navigator.share) await navigator.share({ title: titulo, text: texto, url: entera });
        else { await navigator.clipboard.writeText(entera); toast.success('Enlace copiado'); }
    } catch { /* cancelado */ }
}

// ─── Un artista ──────────────────────────────────────────────────────────────
export function TarjetaArtistaGrande({ a, onAbrirClip, liked, likes, comentarios, onLike, onComentar, onPerfil, onIr }: {
    a: Artist; onAbrirClip: () => void; liked: boolean; likes: number; comentarios: number;
    onLike: (on: boolean) => void; onComentar: () => void;
    /** Se ha tocado para ir a su ficha (para el algoritmo) */
    onPerfil?: () => void;
    /** Sin vídeo, tocar la foto lleva a la ficha */
    onIr: (a: string) => void;
}) {
    const [clipRoto, setClipRoto] = useState(false);
    const clip = a.clipUrl && !clipRoto ? a.clipUrl : '';
    const generos = (a.genres || []).slice(0, 2).map((g, i) => i ? g.toLowerCase() : g).join(' y ');
    const perfil = `/artist/${a.slug}`;
    const datos = linea(a.ficha?.formacion, a.ficha?.duracion, a.priceFrom ? `desde ${precioBolo(a.priceFrom)}` : '');
    return (
        <Publicacion video={!!clip} perfil={perfil} foto={a.profilePhoto || a.coverPhoto} nombre={a.artistName} verificado={a.isVerified}
            bajada={linea(generos, ciudad(a.city))} texto={datos || undefined}
            forma={clip ? 'aspect-[4/5] md:aspect-square' : 'aspect-[4/3] md:aspect-[3/2]'}
            etiquetaMedio={clip ? `Ver el vídeo de ${a.artistName}` : `Ver la ficha de ${a.artistName}`}
            medio={clip
                ? <VideoSolo src={clip} poster={a.clipPoster || a.coverPhoto || a.profilePhoto} onFallo={() => setClipRoto(true)} className="h-full w-full object-cover" />
                : <Foto src={a.coverPhoto || a.clipPoster || a.profilePhoto} className="h-full w-full object-[50%_30%]" icon={Music2} />}
            liked={liked} likes={likes} comentarios={comentarios} onLike={onLike} onComentar={onComentar} onPerfil={onPerfil}
            onAbrir={() => { if (clip) onAbrirClip(); else { onPerfil?.(); onIr(perfil); } }}
            opciones={[
                { icono: UserRound, texto: 'Ver su ficha', a: perfil },
                { icono: MessageCircle, texto: `Escribir a ${a.artistName}`, a: `/messages?userId=${a.userId}` },
                { icono: Share2, texto: 'Compartir', hacer: () => void compartir(a.artistName, perfil) },
            ]} />
    );
}

// ─── Una publicación de la comunidad ─────────────────────────────────────────
export function TarjetaPost({ post, liked, likes, comentarios, myId, onLike, onComentar, onOpen, onDelete, onPerfil }: {
    post: Post; liked: boolean; likes: number; comentarios: number; myId?: string;
    onLike: (p: Post, liked: boolean) => void; onComentar: () => void; onOpen: () => void; onDelete: (p: Post) => void;
    onPerfil?: () => void;
}) {
    const [entero, setEntero] = useState(false);
    const mio = myId === post.authorId;
    const video = post.mediaType === 'video';
    const largo = post.caption.length > 180;
    const denunciar = async () => {
        if (!myId) { toast('Entra para denunciar una publicación'); return; }
        try { await postService.report(post.id, myId, 'contenido inapropiado'); toast.success('Gracias. Lo revisamos.'); }
        catch { toast.error('No se pudo enviar la denuncia'); }
    };
    return (
        <Publicacion video={video} perfil={`/profile/${post.authorId}`} foto={post.authorPhoto} nombre={post.authorName}
            bajada={linea(ciudad(post.ciudad), haceCuanto(post.createdAt))} forma="aspect-[4/5] md:aspect-square"
            etiquetaMedio={video ? `Abrir el vídeo de ${post.authorName}` : `Foto de ${post.authorName}`}
            medio={video ? <VideoSolo src={post.mediaUrl} poster={post.posterUrl} className="h-full w-full object-cover" /> : <Foto src={post.mediaUrl} className="h-full w-full" />}
            liked={liked} likes={likes} comentarios={comentarios} onLike={on => onLike(post, on)} onComentar={onComentar} onPerfil={onPerfil}
            onAbrir={video ? onOpen : undefined}
            texto={post.caption && (
                <p className="whitespace-pre-line [overflow-wrap:anywhere]">
                    {largo && !entero ? <>{post.caption.slice(0, 160).trimEnd()}… <button onClick={() => setEntero(true)} className="font-semibold text-muted-foreground hover:text-foreground">más</button></> : post.caption}
                </p>
            )}
            opciones={[
                { icono: Share2, texto: 'Compartir', hacer: () => void compartir(post.authorName, `/feed?reel=${post.id}`, post.caption) },
                ...(mio ? [] : [{ icono: MessageCircle, texto: `Escribir a ${post.authorName}`, a: `/messages?userId=${post.authorId}` }]),
                mio ? { icono: Trash2, texto: 'Eliminar', peligro: true, hacer: () => onDelete(post) } : { icono: Flag, texto: 'Denunciar', hacer: () => void denunciar() },
            ]} />
    );
}

// ─── Recién llegado al Mercado ───────────────────────────────────────────────
export function FilaMercado({ anuncios, onAbrir }: { anuncios: Listing[]; onAbrir?: (l: Listing) => void }) {
    return (
        <section aria-label="Recién llegado al Mercado">
            <TituloFila titulo="Recién llegado al Mercado" a="/explorar/segunda-mano" etiqueta="Ver todo el Mercado" />
            <div className="mt-3 -mx-4 px-4 md:mx-0 md:px-0 flex gap-3 overflow-x-auto hide-scrollbar pb-2 snap-x scroll-pl-4 md:scroll-pl-0">
                {anuncios.map(l => <div key={l.id} className="snap-start" onClickCapture={() => onAbrir?.(l)}><TarjetaAnuncio l={l} ancho /></div>)}
            </div>
        </section>
    );
}

export function TituloFila({ titulo, a, etiqueta }: { titulo: string; a?: string; etiqueta?: string }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <h2 className="text-[20px] font-bold text-foreground">{titulo}</h2>
            {a && <Link to={a} aria-label={etiqueta || `Ver ${titulo.toLowerCase()}`} className="pulsable h-9 -mr-2 pl-3 pr-1.5 rounded-full flex items-center gap-0.5 text-[14px] font-semibold text-muted-foreground hover:text-foreground">Ver todo <ChevronRight className="h-4 w-4" /></Link>}
        </div>
    );
}

// ─── Caras arriba de la columna: con vídeo sin ver, el aro en negro ──────────
const VISTOS = 'musikeeo-clips-vistos';
const leerClips = (): string[] => { try { const v = JSON.parse(localStorage.getItem(VISTOS) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

export function Caras({ artistas, onClip, onPerfil }: { artistas: Artist[]; onClip: (a: Artist) => void; onPerfil: (a: Artist) => void }) {
    const [vistos, setVistos] = useState(leerClips);
    const abrir = (a: Artist) => {
        const lista = [a.id, ...vistos.filter(x => x !== a.id)].slice(0, 200);
        setVistos(lista);
        try { localStorage.setItem(VISTOS, JSON.stringify(lista)); } catch { /* sin almacenamiento */ }
        onClip(a);
    };
    const cara = (a: Artist, nuevo: boolean) => (
        <>
            <span className={cn('block h-[68px] w-[68px] rounded-full p-[3px]', nuevo ? 'ring-2 ring-foreground ring-inset' : 'ring-1 ring-hairline-strong ring-inset')}>
                <Avatar src={a.profilePhoto || a.coverPhoto} name={a.artistName} className="h-full w-full text-[20px]" />
            </span>
            <span className="w-full truncate text-center text-[12px] text-muted-foreground">{a.artistName}</span>
        </>
    );
    const caja = 'pulsable shrink-0 w-[74px] flex flex-col items-center gap-1.5';
    return (
        <nav aria-label="Artistas en Musikeeo" className="-mx-4 px-4 md:mx-0 md:px-0 flex gap-2.5 overflow-x-auto hide-scrollbar py-0.5">
            {artistas.map(a => a.clipUrl
                ? <button key={a.id} onClick={() => abrir(a)} aria-label={`Ver el vídeo de ${a.artistName}`} className={caja}>{cara(a, !vistos.includes(a.id))}</button>
                : <Link key={a.id} to={`/artist/${a.slug}`} onClick={() => onPerfil(a)} className={caja}>{cara(a, false)}</Link>)}
        </nav>
    );
}

// ─── Publicar, en una línea (solo con sesión) ────────────────────────────────
export function Compositor({ nombre, foto, toca, onSubir }: { nombre: string; foto?: string; toca: boolean; onSubir: () => void }) {
    return (
        <button onClick={onSubir} className="group w-full flex items-center gap-3 border-b border-hairline pb-4 text-left">
            <Avatar src={foto} name={nombre} className="h-11 w-11 shrink-0 text-[16px]" />
            <span className="min-w-0 flex-1 truncate text-[17px] text-muted-foreground group-hover:text-foreground">{toca ? '¿Qué has tocado hoy?' : '¿Qué ha sonado hoy?'}</span>
            <span className="pulsable shrink-0 h-10 px-4 rounded-full bg-fill flex items-center gap-2 text-[14px] font-semibold text-foreground"><ImagePlus className="h-[18px] w-[18px]" /> Subir</span>
        </button>
    );
}

// ─── Mientras carga ──────────────────────────────────────────────────────────
export function EsqueletoFeed() {
    return (
        <div aria-hidden className="space-y-10 animate-pulse">
            {[0, 1].map(i => (
                <div key={i}>
                    <div className="aspect-[4/5] md:aspect-square rounded-[22px] bg-fill" />
                    <div className="mt-3 flex items-center gap-3">
                        <div className="h-11 w-11 rounded-full bg-fill" />
                        <div className="space-y-2"><div className="h-4 w-36 rounded-full bg-fill" /><div className="h-3 w-24 rounded-full bg-fill" /></div>
                    </div>
                </div>
            ))}
        </div>
    );
}
