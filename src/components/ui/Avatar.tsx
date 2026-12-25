import { useState } from 'react';
import { cn } from '../../lib/utils';

// La cara de alguien, redonda. Sin foto (o mientras llega, o si no carga), su inicial: nunca una cara inventada.
// El tamaño y la letra, por `className` («h-9 w-9 text-[14px]»)
export function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
    const [llego, setLlego] = useState<{ src: string; bien: boolean }>(), va = llego?.src === src ? llego : undefined;
    return (
        <span className={cn('relative overflow-hidden rounded-full bg-fill-strong flex items-center justify-center font-semibold text-foreground', className)}>
            {!(src && va?.bien) && <span aria-hidden>{(name || '·').trim().slice(0, 1).toUpperCase()}</span>}
            {src && va?.bien !== false && <img src={src} alt="" loading="lazy" decoding="async" onLoad={() => setLlego({ src, bien: true })} onError={() => setLlego({ src, bien: false })} className="absolute inset-0 h-full w-full object-cover" />}
        </span>
    );
}
