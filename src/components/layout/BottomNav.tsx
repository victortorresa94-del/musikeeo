import { Link, useLocation } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { conBarraPropia } from '../../lib/rutas';
import { useAuth } from '../../context/AuthContext';
import { useSinLeer } from '../../hooks/useSinLeer';
import { destinosDe, MENSAJES } from './destinos';
import { Icono } from './iconos';
import { BotonColgar } from './MenuPublicar';

// La pastilla del móvil: flota sobre la pantalla con los cuatro sitios. En el que estás se abre y
// dice su nombre; al lado, el + amarillo para colgar algo.
export const BottomNav = () => {
    const { pathname } = useLocation();
    const { user } = useAuth();
    const sinLeer = useSinLeer();
    if (conBarraPropia(pathname)) return null;

    return (
        <div className="md:hidden pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-2.5 pb-[max(14px,calc(env(safe-area-inset-bottom)-6px))]">
            <nav aria-label="Navegación principal" className="pointer-events-auto flex items-center gap-0.5 h-[58px] rounded-full bg-foreground p-[5px] shadow-e3">
                {destinosDe(!!user).map(d => {
                    const activo = d.casa.test(pathname), avisos = d === MENSAJES ? sinLeer : 0;
                    return (
                        <Link key={d.id} to={d.a} aria-current={activo ? 'page' : undefined} aria-label={avisos ? `${d.nombre}, ${avisos} sin leer` : d.nombre}
                            className={cn('pestana pulsable relative h-12 min-w-12 rounded-full px-3 flex items-center justify-center', activo ? 'bg-background text-foreground' : 'text-background')}>
                            <Icono n={d.icono} lleno={activo} className="h-6 w-6 shrink-0" />
                            <span aria-hidden className={cn('pestana-nombre', activo && 'abierta')}><span>{d.nombre}</span></span>
                            {avisos > 0 && <span className={cn('absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-destructive ring-2', activo ? 'ring-background' : 'ring-foreground')} />}
                        </Link>
                    );
                })}
            </nav>
            <BotonColgar />
        </div>
    );
};
