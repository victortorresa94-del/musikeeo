import type { ReactNode } from 'react';
import { Link, type To } from 'react-router-dom';
import { cn } from '../../lib/utils';
import type { Application } from '../../services/applicationService';
import type { Event } from '../../types';
import { diaSemana, esUrgente, fechaDe, horaDe, mesCorto, precioBolo } from './tablon';

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface MarcasBolo {
    estado?: Application['status'];
    mio?: boolean;
    guardado?: boolean;
    tocas?: boolean;        // ese día ya tienes un bolo en el Cancionero
}

/** Lo que te toca a ti de este bolo, en una línea: tuyo, postulado, urgente… */
function marca(e: Event, m: MarcasBolo): ReactNode {
    if (m.mio) return <span className="text-foreground">{e.cubierto ? 'Tuyo, ya cubierto' : 'Lo has publicado tú'}</span>;
    if (m.estado === 'accepted') return <span className="text-pastel-menta-ink">Te han aceptado</span>;
    if (m.estado === 'rejected') return <span className="text-muted-foreground">Esta vez no ha sido</span>;
    if (m.estado) return <span className="text-foreground">Postulación enviada</span>;
    if (e.cubierto) return <span className="text-muted-foreground">Ya está cubierto</span>;
    if (m.tocas) return <span className="text-pastel-melocoton-ink">Ese día ya tocas</span>;
    if (esUrgente(e)) return <span className="text-destructive">Urgente</span>;
    if (m.guardado) return <span className="text-muted-foreground">Guardado</span>;
    return null;
}

/** Un bolo en una línea: el día en grande, qué es y dónde, y el caché a la derecha */
export function FilaBolo({ bolo, a, activa, apagada, replace, marcas = {}, onIr }: {
    bolo: Event; a: To; activa?: boolean; apagada?: boolean; replace?: boolean; marcas?: MarcasBolo; onIr?: () => void;
}) {
    const f = fechaDe(bolo.date);
    const precio = precioBolo(bolo.price);
    const nota = marca(bolo, marcas);
    return (
        <Link to={a} replace={replace} onClick={onIr} data-fila={bolo.id} aria-current={activa ? 'true' : undefined}
            className={cn('group -mx-3 my-1 px-3 py-2.5 rounded-2xl flex items-center gap-3 md:gap-4', activa ? 'bg-fill-strong' : 'hover:bg-fill', apagada && 'opacity-60')}>
            <span className="w-9 md:w-[78px] shrink-0 flex flex-col md:flex-row items-center gap-[3px] md:gap-2.5">
                {f ? (
                    <>
                        <span className="md:w-[34px] text-[22px] md:text-[26px] font-bold leading-none tabular-nums tracking-tight text-foreground">{f.d.getDate()}</span>
                        <span className="text-[12px] md:text-[13px] font-medium leading-[1.2] text-muted-foreground">
                            <span className="block">{mayuscula(diaSemana(f.d))}</span>
                            <span className="hidden md:block">{mesCorto(f.d)}</span>
                        </span>
                    </>
                ) : <span className="text-[12px] font-medium leading-tight text-center md:text-left text-muted-foreground">Por fijar</span>}
            </span>
            <span aria-hidden className="md:hidden w-px self-stretch my-0.5 bg-hairline-strong" />
            <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold leading-[1.3] text-foreground line-clamp-2">{bolo.title}</span>
                <span className="mt-0.5 block truncate text-[14px] leading-snug text-muted-foreground">
                    {[bolo.location, horaDe(f)].filter(Boolean).join(' · ')}
                </span>
                {nota && <span className="mt-0.5 block text-[13px] font-semibold leading-snug">{nota}</span>}
            </span>
            <span className={cn('shrink-0 text-right', precio === 'A convenir' ? 'text-[14px] text-muted-foreground' : 'text-[16px] font-bold tabular-nums text-foreground')}>{precio}</span>
        </Link>
    );
}

export function FilaBoloEsqueleto() {
    return (
        <span aria-hidden className="my-1 py-2.5 flex items-center gap-4 animate-pulse">
            <span className="h-10 w-9 md:w-[78px] shrink-0 rounded-xl bg-fill" />
            <span className="flex-1 space-y-2"><span className="block h-4 w-3/5 rounded bg-fill-strong" /><span className="block h-3 w-2/5 rounded bg-fill" /></span>
            <span className="h-4 w-14 rounded bg-fill-strong" />
        </span>
    );
}
