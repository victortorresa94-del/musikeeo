import { Link, useLocation } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { conBarraPropia } from '../../lib/rutas';
import { usePendientes } from '../../hooks/usePendientes';
import { PESTANAS, type Destino } from './destinos';
import { Icono } from './iconos';
import { BotonPublicar } from './MenuPublicar';

// La barra del móvil, como en todas las apps: cuatro sitios con su nombre y, en medio, el + amarillo.
export const BottomNav = () => {
    const { pathname } = useLocation();
    const { cuantos } = usePendientes();
    if (conBarraPropia(pathname)) return null;

    const pestana = (d: Destino) => {
        const activo = d.casa.test(pathname), avisos = d.id === 'tu' ? cuantos : 0;
        return (
            <Link key={d.id} to={d.a} aria-current={activo ? 'page' : undefined} aria-label={avisos ? `${d.nombre}, ${avisos} sin contestar` : undefined}
                className={cn('flex flex-col items-center justify-center gap-[3px] active:opacity-60', activo ? 'text-foreground' : 'text-muted-foreground')}>
                <span className="relative">
                    <Icono n={d.icono} lleno={activo} className="h-[25px] w-[25px]" />
                    {avisos > 0 && <span aria-hidden className="absolute -right-1.5 -top-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[11px] font-bold leading-[18px] text-center ring-2 ring-background">{avisos > 9 ? '9+' : avisos}</span>}
                </span>
                <span className={cn('text-[11px] leading-none', activo ? 'font-bold' : 'font-medium')}>{d.nombre}</span>
            </Link>
        );
    };
    return (
        <nav aria-label="Navegación principal" className="md:hidden fixed inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom)]">
            <span aria-hidden className="cristal absolute inset-0 border-t border-hairline" />
            <div className="relative grid h-[60px] grid-cols-5">
                {PESTANAS.slice(0, 2).map(pestana)}
                <span className="flex justify-center"><BotonPublicar /></span>
                {PESTANAS.slice(2).map(pestana)}
            </div>
        </nav>
    );
};
