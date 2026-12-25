import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { FOCO } from '../ui/estilos';

/** Una pregunta de Publicar. Cerrada es una fila con lo contestado; al tocarla se abre en su sitio, y
 *  al contestar se cierra y se abre la siguiente */
export function Paso({ id, pregunta, que, valor, abierto, alAbrir, children }: {
    id: string;
    /** «¿Qué día?», abierta */
    pregunta: string;
    /** «Cuándo», cerrada */
    que: string;
    /** Lo contestado; vacío, aún nada */
    valor: string; abierto: boolean; alAbrir: () => void; children: ReactNode;
}) {
    const caja = useRef<HTMLElement>(null), antes = useRef(abierto);
    // La que se acaba de abrir, a la vista: las de arriba se han encogido
    useEffect(() => {
        const nueva = abierto && !antes.current;
        antes.current = abierto;
        if (!nueva || !caja.current) return;
        const r = caja.current.getBoundingClientRect(), arriba = 88, abajo = window.innerHeight - 104;
        if (r.top < arriba || r.bottom > abajo) window.scrollTo({ top: window.scrollY + r.top - arriba, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, [abierto]);
    return (
        <section ref={caja} id={`paso-${id}`} className={cn('rounded-[24px]', abierto ? 'bg-sheet p-5 shadow-e3 ring-1 ring-hairline md:p-6' : 'bg-fill')}>
            {abierto ? (
                <>
                    <h2 className="mb-4 text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-foreground md:text-[27px]">{pregunta}</h2>
                    {children}
                </>
            ) : (
                <button type="button" aria-expanded={false} onClick={alAbrir} className={cn('pulsable flex min-h-[64px] w-full items-center justify-between gap-5 rounded-[24px] px-5 py-3 text-left md:px-6', FOCO)}>
                    <span className="shrink-0 text-[16px] text-muted-foreground">{que}</span>
                    <span className={cn('min-w-0 text-right text-[17px] leading-snug', valor ? 'font-bold text-foreground' : 'text-muted-foreground')}>{valor || 'Elegir'}</span>
                </button>
            )}
        </section>
    );
}
