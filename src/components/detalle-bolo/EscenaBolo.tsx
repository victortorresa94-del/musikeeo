import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { escenaDeBolo, repartoDeBolo } from '../../config/objetos3d';
import type { Event } from '../../types';

/** La cabecera de un bolo: su foto o, sin foto, quién toca y con qué, de pie sobre su color */
export function EscenaBolo({ bolo, apagada, className }: { bolo: Event; apagada?: boolean; className?: string }) {
    const quieto = useReducedMotion();
    const [rota, setRota] = useState(false);
    const { fondo } = escenaDeBolo(bolo);
    const foto = !rota && bolo.imageUrl;
    return (
        <div className={cn('relative overflow-hidden', foto ? 'bg-fill' : fondo, apagada && 'grayscale opacity-70', className)}>
            {foto ? (
                <img src={foto} alt="" onError={() => setRota(true)} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
                <>
                    {/* El suelo: la luz viene de arriba */}
                    <span aria-hidden className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-b from-transparent to-black/[0.07]" />
                    <div aria-hidden className="absolute inset-x-6 top-0 bottom-[7%] flex items-end justify-center gap-[3%]">
                        {repartoDeBolo(bolo).map(([src, alto], i) => (
                            <motion.img key={src} src={src} alt="" decoding="async"
                                initial={quieto ? false : { opacity: 0, y: 26, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ type: 'spring', stiffness: 260, damping: 22, delay: 0.04 + i * 0.08 }}
                                className={cn('w-auto max-w-[52%] object-contain object-bottom drop-shadow-[0_10px_12px_rgba(0,0,0,0.2)]', alto)} />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
