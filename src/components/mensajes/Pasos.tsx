import { Check } from 'lucide-react';
import type { PasoTrato } from '../../lib/trato';
import { cn } from '../../lib/utils';

/** Cómo va el pedido, en cuatro tramos: los hechos, llenos */
export const Avance = ({ pasos, className }: { pasos: PasoTrato[]; className?: string }) => (
    <span aria-hidden className={cn('flex gap-1', className)}>{pasos.map(p => <span key={p.id} className={cn('h-1 flex-1 rounded-full', p.hecho ? 'bg-foreground' : 'bg-foreground/15')} />)}</span>
);

/** Cómo va el pedido, paso a paso */
export function Pasos({ pasos }: { pasos: PasoTrato[] }) {
    const ahora = pasos.findIndex(p => !p.hecho);
    return (
        <ol aria-label="Cómo va">
            {pasos.map((p, i) => (
                <li key={p.id} aria-current={i === ahora ? 'step' : undefined} className="relative flex min-h-[46px] items-start gap-3.5 last:min-h-0">
                    {i < pasos.length - 1 && <span aria-hidden className={cn('absolute bottom-0 left-[11px] top-6 w-0.5', p.hecho ? 'bg-foreground' : 'bg-foreground/15')} />}
                    <span aria-hidden className={cn('relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full', p.hecho ? 'bg-foreground text-background' : i === ahora ? 'bg-primary ring-4 ring-primary/30' : 'border-2 border-foreground/20 bg-background')}>{p.hecho && <Check className="h-[15px] w-[15px]" strokeWidth={3.4} />}</span>
                    <span className={cn('pt-px text-[16px] leading-snug', p.hecho ? 'text-foreground' : i === ahora ? 'font-bold text-foreground' : 'text-muted-foreground')}>{p.dice}{p.hecho && <span className="sr-only">, hecho</span>}</span>
                </li>
            ))}
        </ol>
    );
}
