import { Link } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { cuandoEs, dia, type Cita } from '../../lib/portada';
import { MOMENTOS } from '../../config/categorias';
import { escenaDeBolo } from '../../config/objetos3d';
import type { Event, Listing } from '../../types';
import { diaSemana, fechaDe, horaDe, mesCorto, precioBolo } from '../bolos/tablon';
import { Foto } from '../explorar/Tarjetas';
import { TituloFila } from './TarjetasFeed';

// Las columnas de los lados del Feed en el ordenador. En el móvil, «Bolos para ti» y el Mercado
// van saliendo entre las publicaciones.

const ciudad = (s?: string) => (s || '').split(',')[0].trim();

// ─── Izquierda: lo tuyo ──────────────────────────────────────────────────────
export function TuSemana({ citas }: { citas: Cita[] }) {
    const hoy = new Date();
    return (
        <section aria-label="Tu semana">
            <h2 className="text-[20px] font-bold text-foreground">Tu semana</h2>
            <ul className="mt-2">
                {citas.slice(0, 4).map(c => {
                    const d = dia(c.fecha);
                    const cerca = cuandoEs(hoy, c.fecha);
                    return (
                        <li key={c.clave} className="border-b border-hairline last:border-0">
                            <Link to={c.a} className="group flex gap-4 py-3">
                                <span className="w-[52px] shrink-0 pt-px text-[14px] text-muted-foreground">
                                    {cerca === 'Hoy' || cerca === 'Mañana' ? <b className="font-semibold text-foreground">{cerca}</b> : <>{diaSemana(d)} <b className="font-semibold text-foreground">{d.getDate()}</b></>}
                                </span>
                                <span className="min-w-0">
                                    <span className="block text-[15px] font-semibold leading-snug text-foreground line-clamp-2 group-hover:underline underline-offset-2">{c.titulo}</span>
                                    {(c.hora || c.lugar) && <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{[c.hora, c.lugar].filter(Boolean).join(' · ')}</span>}
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

export function BaldosaCancionero({ canciones, repertorios }: { canciones: number; repertorios: number }) {
    const linea = canciones > 0
        ? [`${canciones} ${canciones === 1 ? 'canción' : 'canciones'}`, repertorios > 0 && `${repertorios} ${repertorios === 1 ? 'repertorio' : 'repertorios'}`].filter(Boolean).join(' · ')
        : 'Tus letras y acordes, también sin cobertura';
    return (
        <Link to="/cancionero" className="pulsable group relative flex items-center gap-3 overflow-hidden rounded-[22px] bg-pastel-menta py-4 pl-3 pr-4">
            <img src="/images/cancionero/repertorios.webp" alt="" className="h-[76px] w-[76px] shrink-0 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.16)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:-rotate-3" />
            <span className="min-w-0">
                <span className="block text-[17px] font-bold text-foreground">Cancionero</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-pastel-menta-ink">{linea}</span>
            </span>
        </Link>
    );
}

/** Las puertas de la app por lo que te hace falta hoy */
export function TeHaceFalta() {
    return (
        <section aria-label="¿Qué te hace falta?">
            <h2 className="text-[20px] font-bold text-foreground">¿Qué te hace falta?</h2>
            <ul className="mt-2">
                {MOMENTOS.map(m => (
                    <li key={m.slug}>
                        <Link to={m.destino} className="group flex items-center gap-3 py-2">
                            <span className={cn('h-12 w-12 shrink-0 rounded-[14px] p-1.5', m.fondo)}><img src={m.imagen} alt="" loading="lazy" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110" /></span>
                            <span className="text-[14px] font-semibold leading-snug text-foreground group-hover:underline underline-offset-2">{m.titulo}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

// ─── Derecha: lo que hay ─────────────────────────────────────────────────────
export function BolosParaTi({ bolos, max = 4, onAbrir }: { bolos: Event[]; max?: number; onAbrir?: (e: Event) => void }) {
    return (
        <section aria-label="Bolos para ti">
            <TituloFila titulo="Bolos para ti" a={bolos.length ? '/eventos' : undefined} etiqueta="Ver todos los bolos" />
            {bolos.length === 0 ? (
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                    Ahora mismo no hay bolos abiertos. <Link to="/publicar" className="font-semibold text-foreground underline underline-offset-2">Publica el primero</Link>
                </p>
            ) : (
                <ul className="mt-1">
                    {bolos.slice(0, max).map(e => {
                        const f = fechaDe(e.date);
                        const { fondo, tinta } = escenaDeBolo(e);
                        return (
                            <li key={e.id} className="border-b border-hairline last:border-0">
                                <Link to={`/eventos/${e.id}`} onClick={() => onAbrir?.(e)} className="group flex items-center gap-3.5 py-3">
                                    <span className={cn('h-[58px] w-[54px] shrink-0 rounded-[14px] flex flex-col items-center justify-center', fondo)}>
                                        <span className="text-[21px] font-bold leading-none text-foreground">{f?.d.getDate() ?? '·'}</span>
                                        <span className={cn('mt-1 text-[12px] font-semibold leading-none', tinta)}>{f ? mesCorto(f.d) : ''}</span>
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-[15px] font-semibold leading-snug text-foreground line-clamp-2 group-hover:underline underline-offset-2">{e.title}</span>
                                        <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{[f && diaSemana(f.d), horaDe(f), ciudad(e.location)].filter(Boolean).join(' · ')}</span>
                                    </span>
                                    <span className="shrink-0 text-[15px] font-semibold text-foreground">{precioBolo(e.price)}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}

const UNIDAD: Record<string, string> = { dia: '/día', semana: '/semana', total: '' };
export function MercadoLateral({ anuncios, onAbrir }: { anuncios: Listing[]; onAbrir?: (l: Listing) => void }) {
    return (
        <section aria-label="Recién llegado al Mercado">
            <TituloFila titulo="Del Mercado" a="/explorar/segunda-mano" etiqueta="Ver todo el Mercado" />
            <ul className="mt-1">
                {anuncios.slice(0, 3).map(l => (
                    <li key={l.id}>
                        <Link to={`/market/${l.id}`} onClick={() => onAbrir?.(l)} className="group flex items-center gap-3.5 py-2">
                            <Foto src={l.images?.[0]} className="h-16 w-16 shrink-0 rounded-[14px]" />
                            <span className="min-w-0">
                                <span className="block text-[15px] font-semibold leading-snug text-foreground line-clamp-1 group-hover:underline underline-offset-2">{l.title}</span>
                                <span className="mt-0.5 block text-[14px] text-foreground">{l.type === 'prestamo' ? 'Préstamo' : `${precioBolo(l.price)}${l.type === 'alquiler' && l.priceUnit ? UNIDAD[l.priceUnit] ?? '' : ''}`}</span>
                                <span className="block truncate text-[13px] text-muted-foreground">{ciudad(l.userLocation)}</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
            <Link to="/market/create" className="pulsable mt-2 h-10 w-full rounded-full bg-fill flex items-center justify-center gap-1.5 text-[14px] font-semibold text-foreground"><Plus className="h-4 w-4" /> Vender o alquilar algo</Link>
        </section>
    );
}

export function CreaTuFicha() {
    return (
        <Link to="/register" className="pulsable group block overflow-hidden rounded-[22px] bg-pastel-mantequilla p-5">
            <img src="/images/3d/guitarra.webp" alt="" className="h-[104px] object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.16)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:rotate-3" />
            <span className="mt-3 block text-[18px] font-bold leading-tight text-foreground">Que te encuentren a ti</span>
            <span className="mt-1 flex items-center gap-0.5 text-[14px] text-pastel-mantequilla-ink">Crea tu ficha, es gratis <ChevronRight className="h-4 w-4" /></span>
        </Link>
    );
}

export function PieLegal() {
    const enlace = 'hover:text-foreground hover:underline underline-offset-2';
    return (
        <footer className="border-t border-hairline pt-4 text-[13px] leading-6 text-muted-foreground">
            <p className="flex flex-wrap gap-x-3">
                <Link to="/home" className={enlace}>Qué es Musikeeo</Link>
                <Link to="/privacidad" className={enlace}>Privacidad</Link>
                <Link to="/terminos" className={enlace}>Condiciones</Link>
                <Link to="/cookies" className={enlace}>Cookies</Link>
                <Link to="/aviso-legal" className={enlace}>Aviso legal</Link>
            </p>
            <p>Hecho en Barcelona</p>
        </footer>
    );
}
