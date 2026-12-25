import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

// Filas juntas en una caja gris, como en los ajustes de cualquier móvil: el nombre a la izquierda y
// lo suyo a la derecha.

export const Filitas = ({ titulo, nota, children, className }: { titulo?: string; nota?: ReactNode; children: ReactNode; className?: string }) => (
    <section aria-label={titulo} className={className}>
        {titulo && <h2 className="mb-3 text-[20px] font-bold leading-tight tracking-[-0.02em] text-foreground">{titulo}</h2>}
        <div className="divide-y divide-hairline overflow-hidden rounded-[20px] bg-fill">{children}</div>
        {nota && <p className="mt-2.5 text-[15px] leading-snug text-muted-foreground">{nota}</p>}
    </section>
);

/** Algo que se rellena en su fila. `sinCampo`: lo de la derecha no es un campo, son botones */
export function Filita({ que, children, sinCampo }: { que: string; children: ReactNode; sinCampo?: boolean }) {
    const nombre = 'text-[16px] leading-snug text-muted-foreground', clase = 'grid min-h-[56px] grid-cols-[104px_minmax(0,1fr)] gap-x-4 px-4 md:grid-cols-[150px_minmax(0,1fr)] md:px-5';
    // Lo que puede ocupar varias líneas lleva su nombre arriba, a la altura de la primera
    return sinCampo ? <div role="group" aria-label={que} className={clase}><span className={cn(nombre, 'pt-[17px]')}>{que}</span>{children}</div>
        : <label className={cn(clase, 'items-center focus-within:ring-2 focus-within:ring-inset focus-within:ring-foreground first:rounded-t-[20px] last:rounded-b-[20px]')}><span className={nombre}>{que}</span>{children}</label>;
}
export const CAMPO_FILA = 'h-[56px] w-full min-w-0 bg-transparent text-[17px] text-foreground placeholder:text-muted-foreground/65 focus:outline-none';

const FILA = 'flex min-h-[56px] w-full items-center gap-4 px-4 py-2.5 text-left md:px-5';
interface EnFila { nombre: ReactNode; nota?: ReactNode }
const Dice = ({ nombre, nota, peligro }: EnFila & { peligro?: boolean }) => (
    <span className="min-w-0 flex-1">
        <span className={cn('block text-[17px] font-medium leading-snug [overflow-wrap:anywhere]', peligro ? 'text-destructive' : 'text-foreground')}>{nombre}</span>
        {nota && <span className="mt-0.5 block text-[15px] leading-snug text-muted-foreground">{nota}</span>}
    </span>
);
/** Una fila que lleva a algún sitio o hace algo al tocarla */
export function FilaBoton({ nombre, nota, a, onClick, peligro, ocupado }: EnFila & { a?: string; onClick?: () => void; peligro?: boolean; ocupado?: boolean }) {
    const clase = cn(FILA, 'transition-colors hover:bg-fill-strong active:bg-fill-strong focus-visible:bg-fill-strong focus-visible:outline-none'), dentro = <><Dice nombre={nombre} nota={nota} peligro={peligro} />{!peligro && <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />}</>;
    return a ? <Link to={a} className={clase}>{dentro}</Link> : <button type="button" onClick={onClick} disabled={ocupado} className={cn(clase, 'disabled:opacity-60')}>{dentro}</button>;
}
/** Una fila con lo suyo a la derecha: un interruptor, un botón, una palabra */
export const FilaCon = ({ nombre, nota, children }: EnFila & { children?: ReactNode }) => <div className={FILA}><Dice nombre={nombre} nota={nota} />{children}</div>;
