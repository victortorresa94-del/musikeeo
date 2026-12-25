import { memo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useGuardados } from '../../hooks/useGuardados';
import { useReacciones } from '../../hooks/useReacciones';
import { figuraDeAnuncio, precioDeAnuncio } from '../../lib/anuncio';
import { figuraMusico, type Persona } from '../../lib/oferta';
import { minuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';
import type { Event, Listing } from '../../types';
import type { Sala } from '../../services/explorarService';
import { ciudadCorta, diaSemana, etiquetasDe, fechaDe, horaDe, mesCorto, precioBolo } from '../bolos/tablon';
import { Icono } from '../layout/iconos';
import { cuandoDe, escenaDe, pagan } from './bolo';
import { Corazon, Foto, Sello } from './Foto';

// Lo que hay en Musikeeo, siempre con la misma cara: foto redondeada arriba con su corazón, el
// nombre en negrita, una línea gris y el precio. Las usan el inicio, el mercado, los bolos, las
// categorías, las fichas y los perfiles.

const NOMBRE = 'block truncate text-[16px] font-bold leading-tight tracking-[-0.01em] text-foreground md:text-[17px]';
const LINEA = 'block truncate text-[14px] leading-[1.35] text-muted-foreground md:text-[15px]';
const PRECIO = 'block truncate text-[15px] font-semibold leading-tight text-foreground md:text-[16px]';

export type EstadoApuntado = 'pending' | 'accepted' | 'rejected';

/** Una persona o una banda. Con `alElegir`, un botón para ir sumándolas y preguntarles a la vez */
export const TarjetaGente = memo(function TarjetaGente({ g, sello, prioridad, mia, elegida, alElegir, alAbrir }: {
    g: Persona; sello?: string; prioridad?: boolean; mia?: boolean; elegida?: boolean; alElegir?: (g: Persona) => void; alAbrir?: () => void;
}) {
    const { gusta, meGusta } = useReacciones(), esArtista = g.clave.startsWith('artista_'), puesto = esArtista && gusta(g.clave);
    return (
        <article className="relative">
            <Link to={g.a} onClick={alAbrir} className="block rounded-[18px]">
                <Foto src={g.foto} figura={g.dibujo} clave={g.clave} prioridad={prioridad}>
                    {(mia || sello) && <Sello>{mia ? 'Tú' : sello}</Sello>}
                    {g.clip && <span aria-hidden className="absolute bottom-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/55"><Icono n="feed" lleno className="h-[15px] w-[15px] text-white" /></span>}
                </Foto>
                <span className="mt-2.5 block">
                    <span className={NOMBRE}>{g.nombre}</span>
                    <span className={cn(LINEA, 'mt-0.5')}>{[g.estilos, g.ciudad].filter(Boolean).join(' · ')}</span>
                    {!!g.precio && <span className={cn(PRECIO, 'mt-1')}><span className="font-medium text-muted-foreground">desde</span> {precioBolo(g.precio)}</span>}
                </span>
            </Link>
            {esArtista && !mia && <Corazon puesto={puesto} de={g.nombre} alTocar={() => void meGusta({ tipo: 'artista', refId: g.clave.slice(8), duenioId: g.uid }, !puesto)} />}
            {alElegir && !mia && (
                <span className="absolute inset-x-0 top-0 block aspect-square pointer-events-none">
                    <button type="button" role="checkbox" aria-checked={!!elegida} aria-label={`Preguntar a ${g.nombre}`} onClick={() => alElegir(g)}
                        className={cn('pulsable pointer-events-auto absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-full shadow-e2', elegida ? 'bg-primary text-primary-foreground' : 'bg-white text-[#0E0E11]')}>
                        {elegida ? <Check className="h-[22px] w-[22px]" strokeWidth={3} /> : <Icono n="mas" className="h-[22px] w-[22px]" />}
                    </button>
                </span>
            )}
        </article>
    );
});

/** Una sala o un bar donde tocar */
export const TarjetaSala = memo(function TarjetaSala({ s, prioridad }: { s: Sala; prioridad?: boolean }) {
    return (
        <Link to={`/profile/${s.uid}`} className="block rounded-[18px]">
            <Foto src={s.photoURL} figura="/images/figuras/sala.webp" clave={s.uid} prioridad={prioridad} />
            <span className={cn(NOMBRE, 'mt-2.5')}>{s.displayName}</span>
            <span className={cn(LINEA, 'mt-0.5')}>{ciudadCorta(s.location) || 'Sala'}</span>
        </Link>
    );
});

/** Algo de equipo: el precio, primero, como en cualquier mercado de segunda mano */
export const TarjetaAnuncio = memo(function TarjetaAnuncio({ l, mio, prioridad, sello, alAbrir }: { l: Listing; mio?: boolean; prioridad?: boolean; sello?: string; alAbrir?: () => void }) {
    const { ids, alternar } = useGuardados('anuncio'), puesto = ids.has(l.id), { cifra, lapso } = precioDeAnuncio(l);
    const dicho = sello ?? (mio ? 'Es tuyo' : l.urgent ? 'Urge' : l.type === 'alquiler' ? 'Se alquila' : l.type === 'prestamo' ? 'Se presta' : undefined);
    return (
        <article className="relative">
            <Link to={`/market/${l.id}`} onClick={alAbrir} className="block rounded-[18px]">
                <Foto src={l.images?.[0]} figura={figuraDeAnuncio(l)} clave={l.id} prioridad={prioridad} holgura="h-[74%] w-[74%]">{dicho && <Sello>{dicho}</Sello>}</Foto>
                <span className="mt-2.5 block">
                    <span className="block truncate text-[18px] font-extrabold leading-tight tracking-[-0.02em] text-foreground md:text-[19px]">{cifra}{lapso && <span className="text-[14px] font-semibold tracking-normal text-muted-foreground">{lapso}</span>}</span>
                    <span className="mt-0.5 block truncate text-[15px] font-medium leading-[1.35] text-foreground md:text-[16px]">{l.title.replace(/\s+/g, ' ').trim()}</span>
                    {l.userLocation && <span className={cn(LINEA, 'mt-0.5 !flex items-center gap-1')}><Icono n="pin" className="h-[15px] w-[15px] shrink-0" />{ciudadCorta(l.userLocation)}</span>}
                </span>
            </Link>
            {!mio && <Corazon puesto={puesto} de={l.title} alTocar={() => alternar(l.id)} />}
        </article>
    );
});

interface DeBolo {
    e: Event; mio?: boolean; estado?: EstadoApuntado; prioridad?: boolean; alAbrir?: () => void;
    /** Lo que se dice encima, si no es lo de siempre: «2 apuntados». Vacío, nada */
    dicho?: string;
}
const selloDe = (e: Event, mio?: boolean, estado?: EstadoApuntado) => e.cubierto ? 'Cubierto' : estado === 'accepted' ? 'Estás dentro' : estado === 'pending' ? 'Apuntado' : mio ? 'Es tuyo' : undefined;

/** El día en su hoja de calendario, encima de la foto */
function Dia({ e, className }: { e: Event; className?: string }) {
    const f = e.sinDia ? null : fechaDe(e.date);
    if (!f) return null;
    return (
        <span className={cn('absolute left-2.5 top-2.5 z-[1] flex w-[52px] flex-col items-center rounded-[13px] bg-white pb-1.5 pt-1 text-[#0E0E11] shadow-[0_1px_4px_rgba(0,0,0,0.18)]', className)}>
            <span className="text-[12px] font-semibold leading-tight text-[#61616B]">{diaSemana(f.d)}</span>
            <span className="text-[21px] font-extrabold leading-none tracking-[-0.03em]">{f.d.getDate()}</span>
            <span className="mt-0.5 text-[12px] font-semibold leading-none">{mesCorto(f.d)}</span>
        </span>
    );
}

/** Un bolo, en grande: su día sobre la foto, y qué, dónde y cuánto */
export const TarjetaBolo = memo(function TarjetaBolo({ e, mio, estado, dicho, prioridad, alAbrir }: DeBolo) {
    const { ids, alternar } = useGuardados('bolo'), puesto = ids.has(e.id), sello = dicho ?? selloDe(e, mio, estado), hora = e.sinDia ? '' : horaDe(fechaDe(e.date));
    return (
        <article className="relative">
            <Link to={`/eventos/${e.id}`} onClick={alAbrir} className="block rounded-[18px]">
                <Foto src={e.imageUrl} figura={escenaDe(e)} clave={e.id} prioridad={prioridad} className="aspect-[4/3]" holgura="h-[88%] w-[88%]">
                    <Dia e={e} />
                    {sello && <Sello className="bottom-2.5 top-auto">{sello}</Sello>}
                </Foto>
                <span className="mt-2.5 block">
                    <span className="line-clamp-2 text-[16px] font-bold leading-[1.22] tracking-[-0.01em] text-foreground md:text-[17px]">{e.title}</span>
                    <span className={cn(LINEA, 'mt-0.5')}>{[ciudadCorta(e.location), hora].filter(Boolean).join(' · ')}</span>
                    <span className={cn(PRECIO, 'mt-1')}>{pagan(e)}</span>
                </span>
            </Link>
            {!mio && <Corazon puesto={puesto} de={e.title} alTocar={() => alternar(e.id)} />}
        </article>
    );
});

/** Un bolo, en su fila: la foto a un lado y, al otro, cuándo, qué, dónde y cuánto */
export const FilaBolo = memo(function FilaBolo({ e, mio, estado, dicho, prioridad, alAbrir }: DeBolo) {
    const { ids, alternar } = useGuardados('bolo'), puesto = ids.has(e.id), sello = dicho ?? selloDe(e, mio, estado), etiquetas = etiquetasDe(e, 2);
    return (
        <article className="relative">
            <Link to={`/eventos/${e.id}`} onClick={alAbrir} className="flex items-center gap-4 rounded-[18px] active:opacity-80">
                <Foto src={e.imageUrl} figura={escenaDe(e)} clave={e.id} prioridad={prioridad} className="h-[112px] w-[112px] shrink-0" holgura="h-[90%] w-[90%]" />
                <span className="min-w-0 flex-1 pr-9">
                    <span className="block text-[14px] font-semibold text-primary-ink first-letter:uppercase">{cuandoDe(e)}</span>
                    <span className="mt-0.5 line-clamp-2 text-[17px] font-bold leading-[1.2] tracking-[-0.015em] text-foreground">{e.title}</span>
                    <span className={cn(LINEA, 'mt-0.5')}>{[ciudadCorta(e.location), ...etiquetas].filter(Boolean).slice(0, 2).join(' · ')}</span>
                    <span className="mt-1 flex items-center gap-2"><span className="text-[16px] font-bold text-foreground">{pagan(e)}</span>{sello && <Etiqueta>{sello}</Etiqueta>}</span>
                </span>
            </Link>
            {!mio && (
                <button type="button" aria-pressed={puesto} aria-label={`Guardar: ${e.title}`} onClick={() => alternar(e.id)} className="absolute -right-2.5 top-0 flex h-11 w-11 items-center justify-center text-foreground active:scale-90">
                    <Icono n="corazon" lleno={puesto} className={cn('h-6 w-6', puesto && 'text-[#F0284A]')} />
                </button>
            )}
        </article>
    );
});

const loQuePide = (e: Event) => /^(se )?(busc|necesit|falta)/i.test(e.title) ? e.title : `Se busca ${minuscula(e.title)}`;
const figuraSeBusca = (e: Event) => figuraMusico([e.title, ...(e.tags || [])]);

/** Un «se busca», en su cuadro: la figura de quien falta */
export const TarjetaSeBusca = memo(function TarjetaSeBusca({ e, mio, estado, dicho, prioridad, alAbrir }: DeBolo) {
    const sello = dicho ?? selloDe(e, mio, estado);
    return (
        <Link to={`/eventos/${e.id}`} onClick={alAbrir} className="block rounded-[18px]">
            <Foto figura={figuraSeBusca(e)} clave={e.id} prioridad={prioridad} holgura="h-[90%] w-[90%]">{sello && <Sello>{sello}</Sello>}</Foto>
            <span className="mt-2.5 line-clamp-2 text-[16px] font-bold leading-[1.22] tracking-[-0.01em] text-foreground md:text-[17px]">{loQuePide(e)}</span>
            <span className={cn(LINEA, 'mt-0.5')}>{[ciudadCorta(e.location), cuandoDe(e)].filter(Boolean).join(' · ')}</span>
        </Link>
    );
});

/** Un «se busca», en su fila: qué piden, cuándo, dónde y quién lo pide */
export const FilaSeBusca = memo(function FilaSeBusca({ e, mio, estado, dicho, prioridad, alAbrir }: DeBolo) {
    const sello = dicho ?? selloDe(e, mio, estado);
    return (
        <Link to={`/eventos/${e.id}`} onClick={alAbrir} className="flex items-center gap-4 rounded-[18px] active:opacity-80">
            <Foto figura={figuraSeBusca(e)} clave={e.id} prioridad={prioridad} className="h-[104px] w-[104px] shrink-0" holgura="h-[92%] w-[92%]" />
            <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[17px] font-bold leading-[1.2] tracking-[-0.015em] text-foreground">{loQuePide(e)}</span>
                <span className={cn(LINEA, 'mt-1')}>{[cuandoDe(e), ciudadCorta(e.location)].filter(Boolean).join(' · ')}</span>
                <span className="mt-1 flex items-center gap-2">
                    <span className="truncate text-[15px] font-semibold text-foreground">{e.price ? precioBolo(e.price) : e.organizerName}</span>
                    {sello && <Etiqueta>{sello}</Etiqueta>}
                </span>
            </span>
        </Link>
    );
});

/** Una palabra corta al lado de otra cosa: «Apuntado», «Nuevo» */
export const Etiqueta = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cn('shrink-0 rounded-full bg-fill-strong px-2.5 py-1 text-[13px] font-semibold leading-none text-foreground', className)}>{children}</span>;

/** El hueco de una tarjeta mientras llega */
export const EnBlanco = ({ proporcion = 'aspect-square', className }: { proporcion?: string; className?: string }) => (
    <div aria-hidden className={cn('animate-pulse', className)}>
        <span className={cn('block rounded-[18px] bg-fill', proporcion)} />
        <span className="mt-3 block h-4 w-[70%] rounded-full bg-fill" /><span className="mt-2 block h-3.5 w-[46%] rounded-full bg-fill" />
    </div>
);
export const FilaEnBlanco = () => (
    <div aria-hidden className="flex animate-pulse items-center gap-4">
        <span className="h-[112px] w-[112px] shrink-0 rounded-[18px] bg-fill" />
        <span className="flex-1"><span className="block h-3.5 w-[42%] rounded-full bg-fill" /><span className="mt-2.5 block h-5 w-[80%] rounded-full bg-fill" /><span className="mt-2.5 block h-3.5 w-[54%] rounded-full bg-fill" /></span>
    </div>
);
