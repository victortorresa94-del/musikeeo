import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { HoraBolo } from '../../types/cancionero';

/** A qué hora es cada cosa. El día del bolo dice por dónde vais, como el seguimiento de un pedido: lo
 *  hecho con su marca y lo de ahora en amarillo */
export function Horario({ horas, paso }: { horas: HoraBolo[]; paso?: { pasadas: boolean[]; ahora: number } }) {
    return (
        <ol className="mt-4">
            {horas.map((h, i) => {
                const hecho = !!paso?.pasadas[i], ahora = paso?.ahora === i;
                return (
                    <li key={i} aria-current={ahora ? 'step' : undefined} className="relative flex min-h-[52px] items-start gap-3.5 last:min-h-0">
                        {i < horas.length - 1 && <span aria-hidden className={cn('absolute bottom-0 left-[11px] top-6 w-0.5', hecho ? 'bg-foreground' : 'bg-foreground/15')} />}
                        <span aria-hidden className={cn('relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full', hecho ? 'bg-foreground text-background' : ahora ? 'bg-primary ring-4 ring-primary/30' : 'border-2 border-foreground/25 bg-background')}>{hecho && <Check className="h-[15px] w-[15px]" strokeWidth={3.4} />}</span>
                        <span className="w-[54px] shrink-0 text-[17px] font-bold leading-6 tabular-nums text-foreground">{h.hora || '·'}</span>
                        <span className={cn('min-w-0 text-[17px] leading-6', ahora ? 'font-bold text-foreground' : hecho ? 'text-muted-foreground' : 'text-foreground')}>{h.que}{h.hasta && <span className="font-medium text-muted-foreground">, hasta las {h.hasta}</span>}</span>
                    </li>
                );
            })}
        </ol>
    );
}
