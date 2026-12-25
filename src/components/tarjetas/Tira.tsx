import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { SECCION } from '../ui/estilos';

// Lo ancho de cada tarjeta, según lo que lleva dentro. En el móvil asoma siempre la siguiente
const ANCHO = {
    normal: 'auto-cols-[43%] sm:auto-cols-[29%] md:auto-cols-[calc((100%-60px)/4)] lg:auto-cols-[calc((100%-80px)/5)] xl:auto-cols-[calc((100%-100px)/6)]',
    ancha: 'auto-cols-[64%] sm:auto-cols-[42%] md:auto-cols-[calc((100%-40px)/3)] lg:auto-cols-[calc((100%-60px)/4)]',
    video: 'auto-cols-[38%] sm:auto-cols-[25%] md:auto-cols-[calc((100%-80px)/5)] xl:auto-cols-[calc((100%-120px)/7)]',
};
// Dentro de una columna estrecha (el feed en el ordenador) la pantalla es ancha, pero la fila no
const EN_COLUMNA = { normal: 'auto-cols-[43%] sm:auto-cols-[30%]', ancha: 'auto-cols-[64%] sm:auto-cols-[44%]', video: 'auto-cols-[38%] sm:auto-cols-[27%]' };

/** Una fila de tarjetas: en el móvil se desliza con el dedo; en el ordenador, con sus flechas */
export function Tira({ titulo, a, ancho = 'normal', enColumna, children, className }: { titulo: string; /** A dónde lleva «Ver todo» */ a?: string; ancho?: keyof typeof ANCHO; enColumna?: boolean; children: ReactNode; className?: string }) {
    const caja = useRef<HTMLDivElement>(null), tocada = useRef(false);
    const [lados, setLados] = useState({ antes: false, luego: false });
    const mira = useCallback(() => {
        const c = caja.current;
        if (c) setLados(l => { const n = { antes: c.scrollLeft > 8, luego: c.scrollLeft + c.clientWidth < c.scrollWidth - 8 }; return n.antes === l.antes && n.luego === l.luego ? l : n; });
    }, []);
    useEffect(() => {
        const c = caja.current;
        if (!c) return;
        const o = new ResizeObserver(mira);
        o.observe(c);
        return () => o.disconnect();
    }, [mira, children]);
    // Si llegan más por delante, el navegador se queda en la que estaba: hasta que se toca, se enseña desde la primera
    useEffect(() => { if (!tocada.current && caja.current) caja.current.scrollLeft = 0; }, [children]);
    const toca = () => { tocada.current = true; };
    const mueve = (d: 1 | -1) => { toca(); caja.current?.scrollBy({ left: d * caja.current.clientWidth * 0.9, behavior: 'smooth' }); };
    const flecha = 'pulsable flex h-10 w-10 items-center justify-center rounded-full bg-fill text-foreground disabled:opacity-35';
    return (
        <section aria-label={titulo} className={className}>
            <div className="flex items-end justify-between gap-4">
                <h2 className={cn(SECCION, 'min-w-0')}>{titulo}</h2>
                <div className="flex shrink-0 items-center gap-2">
                    {a && <Link to={a} aria-label={`Ver todo: ${titulo}`} className="-my-2.5 flex h-11 items-center text-[15px] font-semibold text-foreground underline-offset-4 hover:underline md:text-[16px]">Ver todo</Link>}
                    {(lados.antes || lados.luego) && (
                        <span className="ml-2 hidden gap-2 md:flex">
                            <button type="button" tabIndex={-1} aria-label="Anteriores" disabled={!lados.antes} onClick={() => mueve(-1)} className={flecha}><ChevronLeft className="h-5 w-5" /></button>
                            <button type="button" tabIndex={-1} aria-label="Siguientes" disabled={!lados.luego} onClick={() => mueve(1)} className={flecha}><ChevronRight className="h-5 w-5" /></button>
                        </span>
                    )}
                </div>
            </div>
            <div ref={caja} onScroll={mira} onPointerDown={toca} onWheel={toca} onFocus={toca} className={cn('-mx-4 mt-3.5 grid snap-x snap-mandatory scroll-px-4 grid-flow-col gap-3.5 overflow-x-auto px-4 pb-1 hide-scrollbar md:mx-0 md:mt-5 md:scroll-px-0 md:gap-5 md:px-0 [&>*]:min-w-0 [&>*]:snap-start', (enColumna ? EN_COLUMNA : ANCHO)[ancho])}>
                {children}
            </div>
        </section>
    );
}

/** La cuadrícula de las listas enteras: dos por fila en el móvil y las que quepan en el ordenador */
export const Rejilla = ({ children, ancha, className }: { children: ReactNode; /** Tarjetas más grandes */ ancha?: boolean; className?: string }) => (
    <div className={cn('grid grid-cols-2 gap-x-3.5 gap-y-7 sm:grid-cols-3 md:gap-x-5 md:gap-y-10', ancha ? 'lg:grid-cols-4' : 'lg:grid-cols-5 xl:grid-cols-6', className)}>{children}</div>
);
