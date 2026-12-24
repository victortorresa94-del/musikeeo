import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { useSinLeer } from '../../hooks/useSinLeer';
import { ThemeToggle } from '../ui/ThemeToggle';
import { BuscadorArriba, BuscadorLupa } from './Buscador';
import { DESTINOS_ARRIBA, enMiCuenta, MENSAJES } from './destinos';
import { Icono } from './iconos';
import { MenuCuenta } from './MenuCuenta';
import { MenuPublicar } from './MenuPublicar';

// El menú de arriba en el ordenador y la tableta (dic-2026, Víctor: «en pc quisiera un menú
// arriba», con el nivel de Artiverse): logo, buscador de toda la app, a dónde se va, publicar y
// tu cuenta. La pantalla en la que estás va en negro, con el icono lleno y una raya que viaja.
export function MenuArriba() {
    const { pathname, search } = useLocation();
    const { user, loading } = useAuth();
    const sinLeer = useSinLeer();
    // Al volver del login, a la página donde estaba
    const vuelta = { from: pathname + search };
    const destinos = user ? DESTINOS_ARRIBA : DESTINOS_ARRIBA.filter(d => d !== MENSAJES);

    return (
        <header className="hidden md:block sticky top-0 z-40 h-menu">
            <span aria-hidden className="cristal absolute inset-0 border-b border-hairline" />
            <div className="relative mx-auto h-full max-w-[1440px] px-5 lg:px-8 flex items-center gap-3 lg:gap-5">
                <Link to={user ? '/feed' : '/home'} aria-label="Musikeeo, inicio" className="pulsable shrink-0 flex items-center gap-2.5">
                    <img src="/logo-musikeeo.png?v=6" alt="" width={38} height={38} className="h-[38px] w-[38px] rounded-[10px]" />
                    <span className="hidden xl:block text-[19px] font-bold tracking-tight text-foreground">Musikeeo</span>
                </Link>
                <BuscadorArriba className="hidden lg:block flex-1 max-w-[380px]" />
                <BuscadorLupa className="lg:hidden" />

                <nav aria-label="Principal" className="ml-auto h-full flex">
                    {destinos.map(d => {
                        const activo = d.casa.test(pathname);
                        const avisos = d === MENSAJES ? sinLeer : 0;
                        return (
                            <Link key={d.id} to={d.a} aria-current={activo ? 'page' : undefined}
                                className={cn('group relative h-full w-[68px] lg:w-[84px] flex flex-col items-center justify-center gap-[3px]', activo ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                                <span className="relative">
                                    <Icono n={d.icono} lleno={activo} className="h-6 w-6 transition-transform duration-200 ease-out group-hover:-translate-y-px" />
                                    {avisos > 0 && (
                                        <span className="absolute -top-1 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[11px] font-bold leading-[18px] text-center">
                                            {avisos > 9 ? '9+' : avisos}
                                        </span>
                                    )}
                                </span>
                                <span className={cn('text-[12px] leading-none', activo ? 'font-semibold' : 'font-medium')}>{d.nombre}</span>
                                {avisos > 0 && <span className="sr-only">{avisos === 1 ? '1 conversación sin leer' : `${avisos} conversaciones sin leer`}</span>}
                                {activo && <motion.span layoutId="menu-activo" transition={{ type: 'spring', stiffness: 450, damping: 36 }} className="absolute bottom-0 inset-x-3.5 h-[3px] rounded-t-full bg-foreground" />}
                            </Link>
                        );
                    })}
                </nav>

                {/* Mientras no se sabe si hay sesión, el hueco se queda: nada salta al llegar */}
                <div className={cn('shrink-0 flex items-center justify-end gap-3', loading && 'min-w-[148px]')}>
                    {!loading && user && <><MenuPublicar /><MenuCuenta activa={enMiCuenta(pathname)} /></>}
                    {!loading && !user && (
                        <>
                            <ThemeToggle />
                            <Link to="/login" state={vuelta} className="h-10 px-2 text-[15px] font-semibold text-foreground flex items-center hover:opacity-70">Entrar</Link>
                            <Link to="/register" state={vuelta} className="pulsable h-10 px-5 rounded-full bg-foreground text-background text-[15px] font-semibold flex items-center">Crear cuenta</Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
