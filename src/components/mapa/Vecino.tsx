import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { dondeAnda, figuraDe, horaCorta, lineaDe, type PuntoMapa } from '../../lib/mapa';
import type { Posicion } from '../../lib/ubicacion';
import { cn } from '../../lib/utils';
import { FOCO } from '../ui/estilos';

/** La tarjeta de abajo en el móvil: todas igual de anchas, con la siguiente asomando */
const TARJETA = 'vecino flex w-[min(330px,calc(100vw-52px))] shrink-0 snap-center flex-col justify-between rounded-[22px] p-3.5 shadow-e2 lg:w-auto lg:shadow-none';
const HACE = 'pulsable flex h-11 flex-1 items-center justify-center whitespace-nowrap rounded-full px-4 text-[15px] font-semibold';

function Foto({ p }: { p: PuntoMapa }) {
    const [rota, setRota] = useState(''), foto = p.foto && rota !== p.foto ? p.foto : '';
    return (
        <span className="relative h-[72px] w-[72px] shrink-0">
            <img src={foto || figuraDe(p)} alt="" referrerPolicy="no-referrer" decoding="async" draggable={false} onError={() => setRota(p.foto)}
                className={cn('h-full w-full rounded-[18px]', foto ? 'object-cover' : 'bg-pastel-mantequilla object-contain p-1.5 pb-0')} />
        </span>
    );
}

/** Alguien que tienes cerca. En el ordenador es una fila que se abre al elegirla; en el móvil, su tarjeta */
export function Vecino({ p, yo, elegido, alElegir }: { p: PuntoMapa; yo: Posicion | null; elegido: boolean; alElegir: () => void }) {
    return (
        <li data-vecino={p.uid} className={cn(TARJETA, 'bg-sheet lg:p-2.5', elegido ? 'es-elegido lg:bg-fill' : 'lg:bg-transparent lg:hover:bg-fill')}>
            <button type="button" onClick={alElegir} aria-pressed={elegido} className={cn('flex w-full items-center gap-3.5 rounded-[18px] text-left', FOCO)}>
                <Foto p={p} />
                <span className="min-w-0 flex-1 text-[15px] leading-[1.35] text-muted-foreground">
                    <b className="block truncate text-[18px] font-bold leading-[1.25] tracking-[-0.01em] text-foreground">{p.nombre}</b>
                    <span className="block truncate">{lineaDe(p)}</span>
                    {p.ahora && p.caduca
                        ? <span className="flex items-center gap-1.5 truncate font-semibold text-pastel-menta-ink"><i aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-current" />Aquí hasta las {horaCorta(p.caduca)}</span>
                        : <span className="block truncate">{dondeAnda(p, yo)}</span>}
                </span>
            </button>
            <div className={cn('mt-3 flex gap-2', !elegido && 'lg:hidden')}>
                <Link to={`/messages?userId=${encodeURIComponent(p.uid)}`} className={cn(HACE, 'bg-primary text-primary-foreground')}>Escribirle</Link>
                <Link to={`/profile/${encodeURIComponent(p.uid)}`} className={cn(HACE, 'bg-fill text-foreground lg:bg-background')}>Ver su ficha</Link>
            </div>
        </li>
    );
}

/** Un aviso entre la gente: cómo sales tú, que no hay nadie o preguntar a todos a la vez */
export const Aviso = ({ titulo, children, hace }: { titulo: string; children?: ReactNode; hace?: ReactNode }) => (
    <li className={cn(TARJETA, 'es-aviso bg-sheet lg:mb-2 lg:bg-pastel-mantequilla lg:p-5')}>
        <div className="px-1 pt-0.5 lg:p-0">
            <b className="block text-[18px] font-bold leading-tight tracking-[-0.01em]">{titulo}</b>
            {children && <p className="mt-1 text-pretty text-[15px] leading-snug text-muted-foreground lg:text-pastel-mantequilla-ink">{children}</p>}
        </div>
        {hace && <div className="mt-3 flex flex-wrap items-center gap-2">{hace}</div>}
    </li>
);
