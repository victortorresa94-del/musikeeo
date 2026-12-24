import { Children, isValidElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { colgarDeNuevo } from '../../lib/descolgar';
import { cn } from '../../lib/utils';
import { ParedDeFondo } from './ParedDeFondo';
import '../../muro.css';

const TRAZOS = {
    atras: 'M19.5 12H5M11 5.5 4.5 12l6.5 6.5',
    guardar: 'M6.5 4h11A1.5 1.5 0 0 1 19 5.5v15l-7-4.6-7 4.6v-15A1.5 1.5 0 0 1 6.5 4Z',
    compartir: 'M12 14.5v-11M8 7l4-3.8L16 7M6 11H5v9.5h14V11h-1',
    corazon: 'M12 20.200C7.900 17.300 3.500 13.700 3.500 9.200 3.500 6.500 5.500 4.600 7.900 4.600c1.700 0 3.200.9 4.100 2.500.9-1.600 2.400-2.500 4.100-2.500 2.400 0 4.400 1.900 4.400 4.600 0 4.500-4.400 8.100-8.500 11Z',
} as const;

/** Un botón redondo sobre la pared (solo en el móvil) */
export const Redondo = ({ children, onClick, etiqueta, activo }: { children: ReactNode; onClick: () => void; etiqueta: string; activo?: boolean }) => (
    <button type="button" onClick={onClick} aria-label={etiqueta} aria-pressed={activo} className="pulsable flex h-11 w-11 items-center justify-center rounded-full bg-sheet text-foreground shadow-e2">{children}</button>
);
export const Trazo = ({ n, className, lleno }: { n: keyof typeof TRAZOS; className?: string; lleno?: boolean }) => (
    <svg viewBox="0 0 24 24" aria-hidden className={cn('h-[21px] w-[21px]', lleno && n === 'corazon' && 'text-[#E5383B]', className)} fill={lleno ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={TRAZOS[n]} /></svg>
);

/** Una cosa del muro, descolgada: el papel en grande y al lado lo que hay que saber, escrito en la
 *  misma pared. En el móvil, el papel arriba y la acción siempre a mano */
export function Descolgado({ ruta, papel, arriba, barra, abajo, ocupado, vuelve = '/muro', children }: {
    /** Su dirección: con ella se reconoce el papel que viaja desde el muro (lib/descolgar) */
    ruta: string;
    papel: ReactNode;
    /** Botones redondos de arriba a la derecha, en el móvil */
    arriba?: ReactNode;
    /** La acción, fija abajo en el móvil */
    barra?: ReactNode;
    /** Lo que sigue en la pared, a todo lo ancho */
    abajo?: ReactNode;
    ocupado?: boolean;
    /** A dónde se vuelve si se ha entrado por un enlace */
    vuelve?: string;
    children: ReactNode;
}) {
    const navigate = useNavigate();
    // Si se entró por un enlace (sin historial), «volver» lleva a `vuelve` y no fuera de la app
    const volver = () => {
        const i = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (i > 0) colgarDeNuevo(ruta, () => navigate(-1)); else navigate(vuelve);
    };
    return (
        <article aria-busy={ocupado} className={cn('lado md:pb-20', barra ? 'pb-[calc(7.5rem+env(safe-area-inset-bottom))]' : 'pb-16')}>
            <ParedDeFondo />
            <div className="sticky top-[calc(env(safe-area-inset-top)+10px)] z-20 flex h-11 items-center justify-between md:hidden">
                <Redondo onClick={volver} etiqueta="Volver"><Trazo n="atras" /></Redondo>
                <div className="flex gap-2.5">{arriba}</div>
            </div>
            <button type="button" onClick={volver} className="mt-3 hidden h-11 items-center gap-2 text-[16px] font-semibold text-foreground/75 hover:text-foreground md:inline-flex"><Trazo n="atras" className="h-5 w-5" /> Volver</button>
            <div className="ficha-dos">
                <div className="ficha-papel"><div data-papel={ruta}>{papel}</div></div>
                <div className="min-w-0">{children}</div>
            </div>
            {abajo}
            {barra && createPortal(
                <div className="fixed inset-x-0 bottom-0 z-[45] md:hidden">
                    <span aria-hidden className="cristal absolute inset-0 border-t border-hairline" />
                    <div className="relative flex items-center gap-3 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">{barra}</div>
                </div>, document.body)}
        </article>
    );
}

/** El titular de una ficha */
export const Titular = ({ children }: { children: ReactNode }) => (
    <h1 className="text-[clamp(30px,8.6vw,38px)] font-extrabold leading-[1.04] tracking-[-0.035em] text-foreground text-balance break-words md:text-[clamp(34px,3.5vw,54px)]">{children}</h1>
);

/** Lo que hay que saber, en filas y sin cajas */
export function Filas({ filas, className }: { filas: { etiqueta: string; valor: ReactNode }[]; className?: string }) {
    if (!filas.length) return null;
    return (
        <dl className={cn('max-w-[680px] border-t border-hairline-strong', className)}>
            {filas.map(f => (
                <div key={f.etiqueta} className="grid grid-cols-[104px_minmax(0,1fr)] gap-x-4 border-b border-hairline-strong py-3.5 md:grid-cols-[150px_minmax(0,1fr)]">
                    <dt className="text-[16px] leading-snug text-muted-foreground md:text-[17px]">{f.etiqueta}</dt>
                    <dd className="break-words text-[16px] leading-snug text-foreground md:text-[17px]">{f.valor}</dd>
                </div>
            ))}
        </dl>
    );
}

/** Más cosas de la misma pared: una fila que se desliza en el móvil y seis a la vista en el ordenador */
export function MasEnLaPared({ titulo, children }: { titulo: string; children: ReactNode }) {
    // Si llegan cosas nuevas por delante, la fila vuelve a empezar: el navegador, si no, se queda con la que tenía a la vista
    const primero = Children.toArray(children)[0], primera = isValidElement(primero) ? primero.key : null;
    return (
        <section aria-label={titulo} className="mt-16 md:mt-28">
            <h2 className="font-mano text-[29px] leading-none text-foreground md:text-[38px]">{titulo}</h2>
            <div key={primera} className="tira-pared">{children}</div>
        </section>
    );
}
