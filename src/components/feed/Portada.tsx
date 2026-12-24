import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, Music2, Play } from 'lucide-react';
import { cn } from '../../lib/utils';
import { diaLargo, type Frase } from '../../lib/portada';
import { escenaDeBolo } from '../../config/objetos3d';
import type { Momento } from '../../config/categorias';
import type { Artist, Event, Listing } from '../../types';
import { cuandoCorto, precioBolo } from '../bolos/tablon';
import { Foto } from '../explorar/Tarjetas';
import { Avatar } from '../ui/Avatar';
import { VideoSolo } from './VideoSolo';

// La portada del día (sueño «La portada del día», dic-2026): la fecha, lo tuyo en una frase y un
// mosaico con una historia grande, dos baldosas, un vídeo, algo del Mercado y quién hay cerca.
// Todo son cosas reales de la app; si falta una, su sitio lo ocupa una puerta útil o desaparece.

const ciudad = (s?: string) => (s || '').split(',')[0].trim();
const linea = (...xs: (string | undefined | false)[]) => xs.filter(Boolean).join(' · ');
const generos = (a: Artist) => (a.genres || []).slice(0, 2).map((g, i) => (i ? g.toLowerCase() : g)).join(' y ');
const UNIDAD: Record<string, string> = { dia: ' al día', semana: ' a la semana', total: '' };
const precioAnuncio = (l: Listing) => l.type === 'prestamo' ? 'Préstamo' : `${precioBolo(l.price)}${l.type === 'alquiler' && l.priceUnit ? UNIDAD[l.priceUnit] ?? '' : ''}`;

export interface HistoriaPortada {
    clave: string;
    titulo: string;
    linea: string;
    foto?: string;
    /** A dónde lleva; sin ella, `onAbrir` abre el visor */
    a?: string;
}

export function CabeceraDia({ frase }: { frase: Frase | null }) {
    const hoy = new Date();
    return (
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
                <h1 className="text-[28px] leading-[1.1] font-bold text-foreground">
                    <span className="lg:hidden">{diaLargo(hoy, true)}</span>
                    <span className="hidden lg:inline">{diaLargo(hoy)}</span>
                </h1>
                {/* El hueco se guarda desde el principio: el mosaico no salta al llegar la frase */}
                <p className="mt-1 min-h-[24px] text-[16px] leading-6 text-muted-foreground">
                    {frase && (frase.a
                        ? <Link to={frase.a} className="group inline-flex items-center gap-0.5 hover:text-foreground">{frase.texto}<ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" /></Link>
                        : frase.texto)}
                </p>
            </div>
            {frase?.tocar && (
                <Link to={frase.tocar} className="pulsable h-11 px-5 rounded-full bg-primary text-primary-foreground text-[15px] font-bold flex items-center gap-2">
                    <Play className="h-4 w-4 fill-current" /> Abrir el set
                </Link>
            )}
        </header>
    );
}

// Cada pieza entra detrás de la anterior, una sola vez
function Pieza({ i, className, children }: { i: number; className?: string; children: ReactNode }) {
    return (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * i, duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className={className}>
            {children}
        </motion.div>
    );
}

const CAJA = 'pulsable group relative block h-full w-full overflow-hidden rounded-[22px] text-left';

/** Fondo pastel, un objeto que asoma, qué es y dónde. Sirve para un bolo y para una puerta de la app */
function Baldosa({ a, fondo, objeto, titulo, bajada, dato, grande, onAbrir }: {
    a: string; fondo: string; objeto: string; titulo: string; bajada?: string; dato?: string; grande?: boolean; onAbrir?: () => void;
}) {
    return (
        <Link to={a} onClick={onAbrir} className={cn(CAJA, 'flex flex-col justify-end p-3.5 lg:p-5', fondo)}>
            <span className={cn('relative flex-1 min-h-0 mb-2 lg:mb-3', grande ? 'lg:-mt-1' : '')}>
                <img src={objeto} alt="" decoding="async"
                    className="absolute inset-0 m-auto h-full max-w-[86%] object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.16)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5 group-hover:-rotate-2" />
            </span>
            <span className={cn('block font-bold text-foreground line-clamp-2 text-[15.5px]', grande ? 'lg:text-[23px]' : 'lg:text-[18px]', 'leading-[1.18] lg:leading-[1.16]')}>{titulo}</span>
            {bajada && <span className={cn('mt-0.5 block truncate text-[13px] text-foreground/70', grande ? 'lg:mt-1.5 lg:text-[16px]' : 'lg:text-[14px]')}>{bajada}</span>}
            {dato && <span className={cn('mt-0.5 block text-[14px] font-semibold text-foreground', grande && 'lg:text-[17px]')}>{dato}</span>}
        </Link>
    );
}

export const BaldosaBolo = ({ e, grande, onAbrir }: { e: Event; grande?: boolean; onAbrir?: () => void }) => {
    const { objeto, fondo } = escenaDeBolo(e);
    return <Baldosa a={`/eventos/${e.id}`} fondo={fondo} objeto={objeto} titulo={e.title} grande={grande} onAbrir={onAbrir}
        bajada={linea(ciudad(e.location), cuandoCorto(e.date))} dato={precioBolo(e.price)} />;
};

const BaldosaMomento = ({ m, grande }: { m: Momento; grande?: boolean }) =>
    <Baldosa a={m.destino} fondo={m.fondo} objeto={m.imagen} titulo={m.titulo} bajada={m.bajada} grande={grande} />;

/** Un texto sobre la foto, abajo, con su sombra para que se lea */
const SobreFoto = ({ titulo, bajada, grande }: { titulo: string; bajada?: string; grande?: boolean }) => (
    <>
        <span className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
        <span className={cn('absolute inset-x-0 bottom-0', grande ? 'p-4 lg:p-6' : 'p-3.5 lg:p-4')}>
            <span className={cn('block font-bold text-white line-clamp-2', grande ? 'text-[25px] lg:text-[34px] tracking-tight max-w-[18ch] lg:max-w-[22ch] [text-wrap:balance]' : 'text-[16px] lg:text-[18px]', 'leading-[1.12] lg:leading-[1.1]')}>{titulo}</span>
            {bajada && <span className={cn('mt-1 block truncate text-white/85', grande ? 'text-[14px] lg:text-[16px]' : 'text-[13px]')}>{bajada}</span>}
        </span>
    </>
);

function Historia({ h, onAbrir }: { h: HistoriaPortada; onAbrir: () => void }) {
    const dentro = (
        <>
            <Foto src={h.foto} icon={Music2} className="absolute inset-0 h-full w-full object-[50%_30%] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025]" />
            <SobreFoto titulo={h.titulo} bajada={h.linea} grande />
        </>
    );
    return h.a
        ? <Link to={h.a} onClick={onAbrir} className={cn(CAJA, 'bg-fill')}>{dentro}</Link>
        : <button onClick={onAbrir} className={cn(CAJA, 'bg-fill')}>{dentro}</button>;
}

function Clip({ a, onAbrir }: { a: Artist; onAbrir: () => void }) {
    return (
        <button onClick={onAbrir} aria-label={`Ver el vídeo de ${a.artistName}`} className={cn(CAJA, 'bg-fill')}>
            <VideoSolo src={a.clipUrl!} poster={a.clipPoster || a.coverPhoto || a.profilePhoto} className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute left-3 top-3 h-8 w-8 rounded-full bg-black/45 backdrop-blur flex items-center justify-center text-white"><Play className="h-3.5 w-3.5 fill-current ml-0.5" /></span>
            <SobreFoto titulo={a.artistName} bajada={linea(generos(a), ciudad(a.city))} />
        </button>
    );
}

function DelMercado({ l, onAbrir }: { l: Listing; onAbrir: () => void }) {
    return (
        <Link to={`/market/${l.id}`} onClick={onAbrir} className={cn(CAJA, 'flex flex-col bg-pastel-menta')}>
            <span className="relative flex-1 min-h-0 overflow-hidden">
                <Foto src={l.images?.[0]} className="absolute inset-0 h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]" />
            </span>
            <span className="p-4">
                <span className="block truncate text-[17px] font-bold text-foreground">{l.title}</span>
                <span className="mt-0.5 block truncate text-[14px] text-foreground/70"><b className="font-semibold text-foreground">{precioAnuncio(l)}</b>{ciudad(l.userLocation) && ` · ${ciudad(l.userLocation)}`}</span>
            </span>
        </Link>
    );
}

function Gente({ titulo, artistas, onAbrir }: { titulo: string; artistas: Artist[]; onAbrir: (a: Artist) => void }) {
    return (
        <section aria-label={titulo} className="h-full rounded-[22px] bg-fill p-4 pb-2 flex flex-col">
            <h2 className="px-1 text-[17px] font-bold text-foreground">{titulo}</h2>
            <ul className="mt-1.5 flex-1 flex flex-col justify-around">
                {artistas.map(a => (
                    <li key={a.id}>
                        <Link to={`/artist/${a.slug}`} onClick={() => onAbrir(a)} className="-mx-1 flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-fill">
                            <Avatar src={a.profilePhoto || a.coverPhoto} name={a.artistName} className="h-10 w-10 shrink-0 text-[15px]" />
                            <span className="min-w-0">
                                <span className="block truncate text-[15px] font-semibold leading-tight text-foreground">{a.artistName}</span>
                                <span className="mt-0.5 block truncate text-[13px] leading-tight text-muted-foreground">{linea(generos(a), ciudad(a.city))}</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export type PiezaBaldosa = { bolo: Event } | { momento: Momento };

/** El mosaico. En el móvil, la historia y dos baldosas (lo demás va saliendo al bajar) */
export function PortadaDelDia({ historia, clip, baldosas, anuncio, gente, ordenador, onHistoria, onClip, onBolo, onAnuncio, onArtista }: {
    historia: HistoriaPortada | null; clip: Artist | null; baldosas: PiezaBaldosa[]; anuncio: Listing | null;
    gente: { titulo: string; artistas: Artist[] } | null; ordenador: boolean;
    onHistoria: () => void; onClip: (a: Artist) => void; onBolo: (e: Event) => void; onAnuncio: (l: Listing) => void; onArtista: (a: Artist) => void;
}) {
    const baldosa = (b: PiezaBaldosa | undefined, grande: boolean) => b && ('bolo' in b
        ? <BaldosaBolo e={b.bolo} grande={grande} onAbrir={() => onBolo(b.bolo)} />
        : <BaldosaMomento m={b.momento} grande={grande} />);

    if (!ordenador) {
        return (
            <section aria-label="La portada de hoy" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                {historia && <Pieza i={0} className="col-span-2 aspect-[4/3] md:aspect-auto md:h-[320px]"><Historia h={historia} onAbrir={onHistoria} /></Pieza>}
                {baldosas.slice(0, 2).map((b, i) => <Pieza key={i} i={i + 1} className="h-[190px] md:h-[320px]">{baldosa(b, false)}</Pieza>)}
            </section>
        );
    }
    const abajo = [
        clip && <Clip a={clip} onAbrir={() => onClip(clip)} />,
        baldosas[1] && baldosa(baldosas[1], false),
        anuncio && <DelMercado l={anuncio} onAbrir={() => onAnuncio(anuncio)} />,
        gente && gente.artistas.length >= 3 && <Gente titulo={gente.titulo} artistas={gente.artistas} onAbrir={onArtista} />,
    ].filter(Boolean) as ReactNode[];
    return (
        <section aria-label="La portada de hoy" className="space-y-4">
            <div className="flex gap-4 h-[340px]">
                {historia && <Pieza i={0} className="flex-[2.05] min-w-0"><Historia h={historia} onAbrir={onHistoria} /></Pieza>}
                {baldosas[0] && <Pieza i={1} className="flex-1 min-w-0">{baldosa(baldosas[0], true)}</Pieza>}
            </div>
            {abajo.length > 0 && (
                <div className="flex gap-4 h-[284px]">
                    {abajo.map((x, i) => <Pieza key={i} i={i + 2} className="flex-1 min-w-0">{x}</Pieza>)}
                </div>
            )}
        </section>
    );
}

export function EsqueletoPortada() {
    return (
        <div aria-hidden className="animate-pulse">
            <div className="grid grid-cols-2 gap-3 lg:hidden">
                <div className="col-span-2 aspect-[4/3] rounded-[22px] bg-fill" />
                <div className="h-[190px] rounded-[22px] bg-fill" /><div className="h-[190px] rounded-[22px] bg-fill" />
            </div>
            <div className="hidden lg:block space-y-4">
                <div className="flex gap-4 h-[340px]"><div className="flex-[2.05] rounded-[22px] bg-fill" /><div className="flex-1 rounded-[22px] bg-fill" /></div>
                <div className="grid grid-cols-4 gap-4 h-[284px]">{[0, 1, 2, 3].map(i => <div key={i} className="rounded-[22px] bg-fill" />)}</div>
            </div>
        </div>
    );
}
