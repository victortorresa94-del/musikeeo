import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { dia } from '../../lib/dias';
import { paginaDe, type Fecha } from '../../lib/misBolos';
import { cn } from '../../lib/utils';
import type { Puesto } from '../../types/cancionero';
import { diaSemana } from '../bolos/tablon';
import { Etiqueta } from '../tarjetas/Tarjetas';
import { dondeEs, estadoDe, FONDO } from './fecha';

/** El día en su cuadro, del color de lo que es: una boda, un bar, una plaza, un ensayo o el estudio */
export function DiaDe({ f, className }: { f: Fecha; className?: string }) {
    const d = dia(f.dia);
    return (
        <span className={cn('flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center rounded-[18px] text-foreground', FONDO[f.tipo], className)}>
            <span className="text-[14px] font-semibold leading-none text-foreground/65">{diaSemana(d)}</span>
            <span className="mt-1 text-[28px] font-extrabold leading-none tracking-[-0.04em]">{d.getDate()}</span>
        </span>
    );
}

/** Un bolo tuyo en la lista: el día, qué es, a qué hora y dónde, y si hay algo pendiente */
export function FilaFecha({ f, puestos, apuntados }: { f: Fecha; puestos: Puesto[]; /** Cuántos esperan respuesta, si lo has publicado tú */ apuntados: number }) {
    const e = estadoDe(f, puestos, apuntados), linea = [f.hora, dondeEs(f)].filter(Boolean).join(' · ');
    return (
        <Link to={paginaDe(f)} className="-mx-2 flex items-center gap-4 rounded-[24px] p-2 active:bg-fill/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-foreground md:-mx-3 md:p-3 md:hover:bg-fill/70">
            <DiaDe f={f} className={f.pasada ? 'opacity-60' : undefined} />
            <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[17px] font-bold leading-[1.2] tracking-[-0.015em] text-foreground md:text-[18px]">{f.titulo}</span>
                {linea && <span className="mt-0.5 block truncate text-[15px] leading-snug text-muted-foreground md:text-[16px]">{linea}</span>}
                {e && <Etiqueta className={cn('mt-1.5 inline-block', e.fondo)}>{e.dice}</Etiqueta>}
            </span>
            <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
        </Link>
    );
}
