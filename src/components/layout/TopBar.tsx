import { Link, useLocation } from 'react-router-dom';
import { sinCabecera } from '../../lib/rutas';
import { useAuth } from '../../context/AuthContext';
import { useSinLeer } from '../../hooks/useSinLeer';
import { BuscadorLupa } from './Buscador';
import { Icono } from './iconos';

// La cabecera del móvil: logo, lupa y mensajes (o entrar, sin cuenta). En el ordenador manda MenuArriba
export const TopBar = () => {
    const { pathname, search } = useLocation();
    const { user, loading } = useAuth();
    const sinLeer = useSinLeer();
    // Al volver del login, regresar a la página donde estaba
    const vuelta = { from: pathname + search };
    if (sinCabecera(pathname)) return null;

    return (
        <header className="md:hidden sticky top-[env(safe-area-inset-top)] z-30 h-menu">
            <span aria-hidden className="cristal absolute inset-0 border-b border-hairline" />
            <div className="relative h-full pl-4 pr-2 flex items-center justify-between">
                <Link to={user ? '/feed' : '/home'} className="flex items-center gap-2">
                    <img src="/logo-musikeeo.png?v=6" alt="" width={30} height={30} className="h-[30px] w-[30px] rounded-lg" />
                    <span className="font-heading font-bold text-[18px] tracking-tight text-foreground">Musikeeo</span>
                </Link>
                <div className="flex items-center">
                    <BuscadorLupa />
                    {!loading && !user && (
                        <Link to="/register" state={vuelta} className="pulsable ml-1 mr-2 h-9 px-4 rounded-full bg-foreground text-background text-[14px] font-semibold flex items-center">Crear cuenta</Link>
                    )}
                    {user && (
                        <Link to="/messages" aria-label={sinLeer ? `Mensajes, ${sinLeer} sin leer` : 'Mensajes'} className="pulsable relative h-11 w-11 rounded-full flex items-center justify-center text-foreground">
                            <Icono n="mensajes" className="h-6 w-6" />
                            {sinLeer > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-destructive ring-2 ring-background" />}
                        </Link>
                    )}
                </div>
            </div>
        </header>
    );
};
