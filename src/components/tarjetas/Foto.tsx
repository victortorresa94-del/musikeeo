import { useState, type ReactNode } from 'react';
import { enChico } from '../../lib/ligera';
import { cn } from '../../lib/utils';

const FONDOS = ['bg-pastel-mantequilla', 'bg-pastel-cielo', 'bg-pastel-menta', 'bg-pastel-lavanda', 'bg-pastel-melocoton', 'bg-pastel-rosa'];
const fondoDe = (clave: string) => FONDOS[[...clave].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % FONDOS.length];

/** La foto de una tarjeta. Sin foto (o si no carga), su figura sobre un color: nunca una cara inventada */
export function Foto({ src, figura, clave, prioridad, grande, className = 'aspect-square', holgura = 'h-[82%] w-[82%]', children }: {
    src?: string; figura: string; clave: string; prioridad?: boolean;
    /** Ocupa media pantalla: la figura va entera, no la de las tarjetas */
    grande?: boolean;
    /** La proporción y lo que haga falta: «aspect-[4/3]» */
    className?: string;
    /** Lo que ocupa la figura dentro de su color */
    holgura?: string;
    children?: ReactNode;
}) {
    const [rota, setRota] = useState('');
    const foto = src && src !== rota ? src : undefined;
    return (
        <span className={cn('relative block overflow-hidden rounded-[18px]', foto ? 'bg-fill' : fondoDe(clave), className)}>
            <img src={foto ?? (grande ? figura : enChico(figura))} alt="" loading={prioridad ? undefined : 'lazy'} fetchPriority={prioridad ? 'high' : undefined} decoding="async" draggable={false} onError={() => { if (foto) setRota(foto); }}
                className={foto ? 'absolute inset-0 h-full w-full object-cover' : cn('absolute inset-0 m-auto object-contain', holgura)} />
            {children}
        </span>
    );
}

/** Lo que se dice encima de la foto: «Libre el sábado», «Se alquila». «Ejemplo», más callado: manda la foto */
export const Sello = ({ children, className }: { children: ReactNode; className?: string }) => (
    <span className={cn('absolute left-2.5 top-2.5 z-[1] flex h-7 max-w-[calc(100%-60px)] items-center truncate rounded-full bg-white px-3 text-[13px] font-bold text-[#0E0E11] shadow-[0_1px_4px_rgba(0,0,0,0.18)]', children === 'Ejemplo' && 'h-[26px] bg-black/50 px-2.5 font-semibold text-white shadow-none', className)}>{children}</span>
);

/** El corazón de encima de la foto: se guarda sin salir de donde estás */
export function Corazon({ puesto, de, alTocar, className }: { puesto: boolean; de: string; alTocar: () => void; className?: string }) {
    return (
        <button type="button" aria-pressed={puesto} aria-label={`Me gusta: ${de}`} onClick={alTocar}
            className={cn('absolute right-0.5 top-0.5 z-[2] flex h-12 w-12 items-center justify-center transition-transform active:scale-90', className)}>
            <svg viewBox="0 0 24 24" aria-hidden className="h-[27px] w-[27px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
                <path d="M12 20.4C7.900 17.500 3.300 13.900 3.300 9.200 3.300 6.400 5.400 4.400 7.900 4.400c1.700 0 3.200.9 4.100 2.500.9-1.600 2.400-2.500 4.100-2.500 2.500 0 4.600 2 4.600 4.800 0 4.700-4.600 8.300-8.700 11.200Z"
                    className={cn('stroke-white transition-[fill] duration-200', puesto ? 'fill-[#F0284A]' : 'fill-black/35')} strokeWidth="1.900" strokeLinejoin="round" />
            </svg>
        </button>
    );
}
