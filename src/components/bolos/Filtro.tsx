import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useDesplegable } from '../../hooks/useDesplegable';
import { useMedia } from '../../hooks/useMedia';
import { BotonHoja, Hoja } from '../cancionero/Hoja';

export interface Opcion<T> { id: T; nombre: string; corto?: string; cuantos?: number }

interface Props<T> { nombre: string; valor: T; base: T; opciones: Opcion<T>[]; onElegir: (v: T) => void }

// Un filtro del tablón: su nombre y una flecha; elegido, dice lo que has elegido. En el
// ordenador cuelga del botón; en el móvil sube una hoja. Cada opción dice cuántos bolos quedan.
export function Filtro<T extends string | number>(p: Props<T>) {
    const cuelga = useMedia('(min-width: 768px)');
    return cuelga ? <ConMenu {...p} /> : <ConHoja {...p} />;
}

function Opciones<T extends string | number>({ opciones, valor, onElegir, alto }: { opciones: Opcion<T>[]; valor: T; onElegir: (v: T) => void; alto: string }) {
    return opciones.map(o => (
        <button key={String(o.id)} type="button" role="menuitemradio" aria-checked={o.id === valor} onClick={() => onElegir(o.id)}
            disabled={o.cuantos === 0 && o.id !== valor}
            className={cn('w-full flex items-center gap-3 rounded-xl px-3 text-left text-foreground hover:bg-fill focus-visible:bg-fill focus:outline-none disabled:opacity-40 disabled:hover:bg-transparent', alto, o.id === valor && 'font-semibold')}>
            <span className="min-w-0 flex-1 truncate">{o.nombre}</span>
            {o.id === valor ? <Check className="h-[18px] w-[18px] shrink-0" strokeWidth={2.4} />
                : o.cuantos !== undefined && <span className="shrink-0 text-[14px] tabular-nums text-muted-foreground">{o.cuantos}</span>}
        </button>
    ));
}

function Boton({ texto, activo, abierto, onClick, menu }: { texto: string; activo: boolean; abierto: boolean; onClick: () => void; menu: 'menu' | 'dialog' }) {
    return (
        <button type="button" onClick={onClick} aria-haspopup={menu} aria-expanded={abierto}
            className={cn('shrink-0 h-11 flex items-center gap-1 text-[15px] whitespace-nowrap hover:text-foreground', activo ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground')}>
            {texto}
            <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', abierto && menu === 'menu' && 'rotate-180')} />
        </button>
    );
}
const textoDe = <T,>({ nombre, valor, base, opciones }: Props<T>) => {
    const o = valor !== base ? opciones.find(x => x.id === valor) : undefined;
    return o ? o.corto ?? o.nombre : nombre;
};

function ConMenu<T extends string | number>(p: Props<T>) {
    const { abierto, cerrar, alternar, caja } = useDesplegable();
    return (
        <div ref={caja} className="relative shrink-0">
            <Boton texto={textoDe(p)} activo={p.valor !== p.base} abierto={abierto} onClick={alternar} menu="menu" />
            <AnimatePresence>
                {abierto && (
                    <motion.div role="menu" aria-label={p.nombre} initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 -ml-3 top-[calc(100%+4px)] z-50 w-[256px] max-h-[60vh] overflow-y-auto origin-top-left rounded-[18px] bg-sheet border border-hairline shadow-e3 p-1.5 text-[15px]">
                        <Opciones opciones={p.opciones} valor={p.valor} alto="h-11" onElegir={v => { p.onElegir(v); cerrar(); }} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function ConHoja<T extends string | number>(p: Props<T>) {
    const [abierta, setAbierta] = useState(false);
    const cerrar = () => setAbierta(false);
    return (
        <>
            <Boton texto={textoDe(p)} activo={p.valor !== p.base} abierto={abierta} onClick={() => setAbierta(true)} menu="dialog" />
            <Hoja abierta={abierta} onCerrar={cerrar} titulo={p.nombre} derecha={<BotonHoja fuerte onClick={cerrar}>Listo</BotonHoja>}>
                <div role="menu" aria-label={p.nombre} className="px-2 pb-3 text-[17px]">
                    <Opciones opciones={p.opciones} valor={p.valor} alto="h-[52px]" onElegir={v => { p.onElegir(v); cerrar(); }} />
                </div>
            </Hoja>
        </>
    );
}

/** Filtrar por una palabra: el campo, siempre a la vista donde cabe; donde no, detrás de «Palabra» */
export function FiltroPalabra({ valor, onCambiar }: { valor: string; onCambiar: (v: string) => void }) {
    const [abierta, setAbierta] = useState(false);
    const cerrar = () => setAbierta(false);
    return (
        <>
            <Boton texto={valor ? `«${valor}»` : 'Palabra'} activo={!!valor} abierto={abierta} onClick={() => setAbierta(true)} menu="dialog" />
            <Hoja abierta={abierta} onCerrar={cerrar} titulo="Palabra" izquierda={valor ? <BotonHoja onClick={() => onCambiar('')}>Borrar</BotonHoja> : undefined} derecha={<BotonHoja fuerte onClick={cerrar}>Listo</BotonHoja>}>
                <form onSubmit={e => { e.preventDefault(); cerrar(); }} className="px-4 pt-1 pb-5">
                    <input autoFocus type="search" enterKeyHint="search" value={valor} onChange={e => onCambiar(e.target.value)} placeholder="rumba, sábado, Sitges…" aria-label="Filtrar los bolos por una palabra"
                        className="w-full h-[52px] rounded-[14px] bg-fill px-4 text-[16px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/10" />
                </form>
            </Hoja>
        </>
    );
}
