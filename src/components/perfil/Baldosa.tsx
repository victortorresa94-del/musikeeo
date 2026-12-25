import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

/** Una baldosa pastel con su objeto en 3D y el nombre debajo */
export function Baldosa({ a, objeto, fondo, nombre, numero }: { a: string; objeto: string; fondo: string; nombre: string; numero?: number }) {
    return (
        <Link to={a} className="pulsable flex flex-col">
            <span className={cn('relative block aspect-[1.9/1] overflow-hidden rounded-[20px] md:aspect-auto md:min-h-[104px] md:flex-1', fondo)}>
                <img src={objeto} alt="" draggable={false} decoding="async" className="pointer-events-none absolute inset-0 m-auto h-[80%] w-[80%] object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.14)]" />
                {!!numero && <span className="absolute right-2 top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-background px-2 text-[14px] font-bold tabular-nums text-foreground">{numero}</span>}
            </span>
            <span className="mt-1.5 block text-[16px] font-bold leading-tight tracking-[-0.01em] text-foreground">{nombre}</span>
        </Link>
    );
}
