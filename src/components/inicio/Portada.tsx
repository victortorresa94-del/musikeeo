import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { BuscadorPastilla } from '../layout/Buscador';
import { Entrar, IrAMensajes } from '../layout/Cabecera';
import { Icono } from '../layout/iconos';
import { ElegirDonde } from '../tarjetas/Elegir';
import { Elige } from '../tarjetas/Elige';
import { FRASE_VACIA } from '../../lib/frase';
import { burbujasDe, type Atajo } from './atajos';
import './portada.css';

/** El inicio del móvil (el dibujo A, dic-2026): el amarillo con la pregunta y, encima de su curva, las
 *  burbujas con lo que se puede pedir */
export function Portada({ modo, ciudad, ciudades, onCiudad }: { modo?: string; ciudad: string; ciudades: string[]; onCiudad: (c: string) => void }) {
    const { user, userProfile, loading } = useAuth();
    const amarillo = useRef<HTMLDivElement>(null), [arriba, setArriba] = useState(true);
    // Mientras el amarillo está arriba, la franja de la hora y la batería va con él; al pasarlo, sale la barra pequeña
    useEffect(() => {
        const o = new IntersectionObserver(([e]) => setArriba(e.isIntersecting), { rootMargin: '-96px 0px 0px' });
        if (amarillo.current) o.observe(amarillo.current);
        return () => o.disconnect();
    }, []);
    useEffect(() => {
        const raiz = document.documentElement, color = document.querySelector('meta[name="theme-color"]'), antes = color?.getAttribute('content');
        if (!arriba) return;
        raiz.dataset.barra = 'amarilla';
        color?.setAttribute('content', '#FFD60A');
        return () => { delete raiz.dataset.barra; if (antes) color?.setAttribute('content', antes); };
    }, [arriba]);
    const [grande, ...resto] = burbujasDe(modo);
    return (
        <div className="md:hidden">
            <div ref={amarillo} className="portada-amarilla relative bg-primary text-primary-foreground">
                <div className="flex items-center justify-between gap-3 px-4 pt-2.5">
                    <Elige titulo="Dónde" boton={({ id, abierto, onClick }) => (
                        <button type="button" id={id} onClick={onClick} aria-haspopup="dialog" aria-expanded={abierto} aria-label={`Dónde: ${ciudad || 'toda España'}. Cambiar`} className="pulsable flex h-10 max-w-[56vw] items-center gap-2 rounded-full bg-white/25 pl-3 pr-3.5 text-[16px] font-semibold">
                            <Icono n="pin" className="h-5 w-5 shrink-0" /><span className="truncate">{ciudad || 'Toda España'}</span><ChevronRight className="-mr-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={2.4} />
                        </button>
                    )}>{cerrar => <ElegirDonde f={{ ...FRASE_VACIA, donde: ciudad }} ciudades={ciudades} onCambio={x => { onCiudad(x.donde); cerrar(); }} />}</Elige>
                    <div className="flex items-center gap-1">
                        {!loading && !user && <Entrar className="bg-[#0E0E11] text-white" />}
                        {user && <><IrAMensajes /><Link to="/profile" aria-label="Tu perfil" className="pulsable"><Avatar src={userProfile?.photoURL || user.photoURL} name={userProfile?.displayName || user.displayName || 'Tú'} className="h-10 w-10 bg-white/40 text-[16px]" /></Link></>}
                    </div>
                </div>
                <h1 className="px-4 pt-3 text-[10.7vw] font-extrabold leading-[1.1] tracking-[-0.05em]">¿Qué necesitas?</h1>
                <div className="px-4 pt-2.5"><BuscadorPastilla className="h-[52px] bg-white text-[#0E0E11]" /></div>
            </div>
            <nav aria-label="Qué se puede pedir" className="burbujas">
                <Burbuja x={grande} i={0} className="es-grande" />
                {resto.map((x, i) => <Burbuja key={x.id} x={x} i={i + 1} />)}
            </nav>
            <BarraPequena fuera={arriba} />
        </div>
    );
}

const Burbuja = ({ x, i, className }: { x: Atajo; i: number; className?: string }) => (
    <Link to={x.a} className={cn('burbuja', className)} style={{ '--i': i } as CSSProperties}>
        <img src={x.objeto} alt="" decoding="async" fetchPriority={i < 3 ? 'high' : undefined} draggable={false} />
        <span>{x.nombre}</span>
    </Link>
);

/** Al bajar, el buscador se queda arriba a mano */
function BarraPequena({ fuera }: { fuera: boolean }) {
    return createPortal(
        <div aria-hidden={fuera} inert={fuera} className={cn('barra-pequena fixed inset-x-0 top-0 z-40 md:hidden', !fuera && 'esta')}>
            <span aria-hidden className="cristal absolute inset-0 border-b border-hairline" />
            <div className="relative flex items-center gap-2 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+8px)]"><BuscadorPastilla quieta className="h-11 bg-fill text-foreground" /></div>
        </div>, document.body);
}
