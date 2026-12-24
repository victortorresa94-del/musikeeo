import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { useDesplegable } from '../../hooks/useDesplegable';
import { Hoja } from '../cancionero/Hoja';
import { COLGABLES, type Colgable } from './destinos';
import { Icono } from './iconos';

// Colgar algo en el muro, desde cualquier pantalla: un bolo, a quién buscas, un vídeo, equipo o una
// fecha tuya. En el ordenador cuelga del menú de arriba; en el móvil es el + amarillo y sube una hoja.

const Objeto = ({ c }: { c: Colgable }) => (
    <span className={cn('relative shrink-0 h-14 w-14 rounded-2xl', c.fondo)}>
        <img src={c.objeto} alt="" loading="lazy" decoding="async" className="absolute inset-x-0 bottom-1 mx-auto h-[116%] w-[88%] object-contain object-bottom" />
    </span>
);
const Texto = ({ c }: { c: Colgable }) => (
    <span className="min-w-0">
        <span className="block text-[17px] font-bold leading-tight text-foreground">{c.titulo}</span>
        <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{c.bajada}</span>
    </span>
);

export function ColgarAlgo() {
    const { abierto, alternar, cerrar, caja } = useDesplegable();
    return (
        <div ref={caja} className="relative">
            <button onClick={alternar} aria-haspopup="menu" aria-expanded={abierto}
                className="pulsable h-11 px-5 rounded-full bg-foreground text-background text-[15px] font-semibold whitespace-nowrap">
                Colgar algo
            </button>
            <AnimatePresence>
                {abierto && (
                    <motion.div role="menu" aria-label="Colgar algo" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute right-0 top-[calc(100%+12px)] z-50 w-[372px] origin-top-right rounded-[24px] bg-sheet shadow-e3 p-2.5">
                        {COLGABLES.map(c => (
                            <Link key={c.id} role="menuitem" to={c.a} onClick={cerrar}
                                className="flex items-center gap-4 rounded-2xl px-2.5 py-2.5 hover:bg-fill focus-visible:bg-fill focus:outline-none">
                                <Objeto c={c} /><Texto c={c} />
                            </Link>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

/** El + del móvil, con su hoja */
export function BotonColgar() {
    const navigate = useNavigate();
    const [abierta, setAbierta] = useState(false);
    const elegir = (c: Colgable) => { setAbierta(false); navigate(c.a); };
    return (
        <>
            <button onClick={() => setAbierta(true)} aria-label="Colgar algo" aria-haspopup="dialog"
                className="pulsable pointer-events-auto h-[58px] w-[58px] rounded-full bg-primary text-primary-foreground shadow-e3 flex items-center justify-center">
                <Icono n="mas" className="h-6 w-6" />
            </button>
            <Hoja abierta={abierta} onCerrar={() => setAbierta(false)} titulo="Colgar algo">
                <div className="px-3 pt-2 pb-5">
                    {COLGABLES.map(c => (
                        <button key={c.id} onClick={() => elegir(c)} className="w-full flex items-center gap-4 rounded-2xl px-2 py-3 text-left active:bg-fill">
                            <Objeto c={c} /><Texto c={c} />
                        </button>
                    ))}
                </div>
            </Hoja>
        </>
    );
}
