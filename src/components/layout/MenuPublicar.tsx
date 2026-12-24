import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { useDesplegable } from '../../hooks/useDesplegable';
import { Hoja } from '../cancionero/Hoja';
import { PUBLICABLES, type Publicable } from './destinos';
import { Icono } from './iconos';

// Publicar, desde cualquier pantalla: un bolo, un vídeo o equipo. En el ordenador cuelga del
// menú de arriba; en el móvil es el + del centro de la barra, y sube una hoja.

function Objeto({ p, className }: { p: Publicable; className?: string }) {
    return (
        <span className={cn('relative shrink-0 rounded-2xl', p.fondo, className)}>
            <img src={p.objeto} alt="" loading="lazy" decoding="async" className="absolute inset-x-0 bottom-1 mx-auto h-[112%] w-[88%] object-contain object-bottom" />
        </span>
    );
}

export function MenuPublicar() {
    const { abierto, alternar, cerrar, caja } = useDesplegable();
    return (
        <div ref={caja} className="relative">
            <button onClick={alternar} aria-haspopup="menu" aria-expanded={abierto}
                className="pulsable h-10 px-5 rounded-full bg-foreground text-background text-[15px] font-semibold">
                Publicar
            </button>
            <AnimatePresence>
                {abierto && (
                    <motion.div role="menu" aria-label="Publicar" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute right-0 top-[calc(100%+12px)] z-50 w-[348px] origin-top-right rounded-[22px] bg-sheet border border-hairline shadow-e3 p-2">
                        {PUBLICABLES.map(p => (
                            <Link key={p.id} role="menuitem" to={p.a} onClick={cerrar}
                                className="flex items-center gap-3.5 rounded-2xl p-2.5 hover:bg-fill focus-visible:bg-fill focus:outline-none">
                                <Objeto p={p} className="h-14 w-14" />
                                <span className="min-w-0">
                                    <span className="block text-[16px] font-bold text-foreground">{p.titulo}</span>
                                    <span className="block text-[13px] leading-snug text-muted-foreground">{p.bajada}</span>
                                </span>
                            </Link>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

/** El + del móvil, con su hoja */
export function BotonMas() {
    const navigate = useNavigate();
    const [abierta, setAbierta] = useState(false);
    const elegir = (p: Publicable) => { setAbierta(false); navigate(p.a); };
    return (
        <>
            <button onClick={() => setAbierta(true)} aria-label="Publicar" aria-haspopup="dialog"
                className="flex flex-1 items-center justify-center">
                <span className="pulsable h-11 w-11 rounded-full bg-foreground text-background flex items-center justify-center"><Icono n="mas" className="h-[22px] w-[22px]" /></span>
            </button>
            <Hoja abierta={abierta} onCerrar={() => setAbierta(false)} titulo="Publicar">
                <div className="px-4 pt-4 pb-5 space-y-3">
                    {PUBLICABLES.map(p => (
                        <button key={p.id} onClick={() => elegir(p)} className={cn('pulsable relative w-full h-[104px] rounded-[22px] text-left', p.fondo)}>
                            <span className="absolute inset-y-0 left-5 right-[124px] flex flex-col justify-center">
                                <span className="text-[18px] font-bold leading-tight text-foreground">{p.titulo}</span>
                                <span className="mt-1 text-[13px] leading-snug text-foreground/70">{p.bajada}</span>
                            </span>
                            <img src={p.objeto} alt="" decoding="async" className="absolute right-3 bottom-2 h-[108px] w-[108px] object-contain object-bottom" />
                        </button>
                    ))}
                </div>
            </Hoja>
        </>
    );
}
