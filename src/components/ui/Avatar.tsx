import { useState } from 'react';
import { cn } from '../../lib/utils';

// La cara de alguien, redonda. Sin foto (o si no carga), su inicial: nunca una cara inventada.
// El tamaño y la letra, por `className` («h-9 w-9 text-[14px]»)
export function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
    const [rota, setRota] = useState<string | null>(null);
    return !src || rota === src ? (
        <span className={cn('rounded-full bg-fill-strong flex items-center justify-center font-semibold text-foreground', className)}>
            {(name || '·').trim().slice(0, 1).toUpperCase()}
        </span>
    ) : (
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setRota(src)} className={cn('rounded-full object-cover', className)} />
    );
}
