import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { FOCO } from '../ui/estilos';

export interface Circulo { id: string; nombre: string; a: string; imagen: string; puesto: boolean; /** El dibujo ya trae su color de fondo */ entera?: boolean; fondo?: string }

/** Las familias de una lista, en redondo: Guitarras, Sonido… o Guitarra, Bajo, Voz… */
export function Circulos({ etiqueta, cosas, className }: { etiqueta: string; cosas: Circulo[]; className?: string }) {
    return (
        <nav aria-label={etiqueta} className={cn('-mx-4 flex gap-1.5 overflow-x-auto px-3 pb-1 hide-scrollbar md:mx-0 md:gap-4 md:px-0', className)}>
            {cosas.map(c => (
                <Link key={c.id} to={c.a} replace aria-current={c.puesto ? 'true' : undefined} className={cn('pulsable group flex w-[78px] shrink-0 flex-col items-center gap-1.5 rounded-2xl pt-1 md:w-[92px]', FOCO)}>
                    <span className={cn('relative block h-[62px] w-[62px] overflow-hidden rounded-full ring-offset-[3px] ring-offset-background md:h-[76px] md:w-[76px]', c.fondo ?? 'bg-fill', c.puesto && 'ring-[2.5px] ring-foreground')}>
                        <img src={c.imagen} alt="" decoding="async" draggable={false} className={c.entera ? 'h-full w-full scale-[1.18] object-cover' : 'absolute inset-0 m-auto h-[82%] w-[82%] object-contain'} />
                    </span>
                    <span className={cn('max-w-full truncate text-[13px] leading-tight md:text-[15px]', c.puesto ? 'font-bold text-foreground' : 'font-medium text-foreground/80')}>{c.nombre}</span>
                </Link>
            ))}
        </nav>
    );
}
