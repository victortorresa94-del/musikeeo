import { Link, useLocation } from 'react-router-dom';
import { sinCabecera } from '../../lib/rutas';
import { useAuth } from '../../context/AuthContext';
import { usePendientes } from '../../hooks/usePendientes';
import { Avatar } from '../ui/Avatar';
import { BuscadorLupa } from './Buscador';
import { INICIO } from './destinos';
import { Marca } from './Marca';

// La cabecera del móvil: logo, lupa y tu cara (o «Entrar»). Sobre una escena, como el cielo de la
// ruta, se queda sin fondo (html[data-escena], en index.css). En el ordenador manda MenuArriba
export const TopBar = () => {
    const { pathname, search } = useLocation();
    const { user, userProfile, loading } = useAuth(), { cuantos } = usePendientes();
    if (sinCabecera(pathname)) return null;
    const nombre = userProfile?.displayName || user?.displayName || 'Tú';

    return (
        <header className="cabecera cabecera-movil md:hidden sticky top-[env(safe-area-inset-top)] z-30 h-menu text-foreground">
            <span aria-hidden className="cristal absolute inset-0" />
            <div className="relative h-full pl-4 pr-3 flex items-center justify-between">
                <Marca a={user ? INICIO : '/'} />
                <div className="flex items-center gap-1">
                    <BuscadorLupa className="text-current" />
                    {!loading && !user && (
                        <Link to="/login" state={{ from: pathname + search }} className="pulsable ml-1 h-10 px-4 rounded-full bg-foreground text-background text-[15px] font-semibold flex items-center">Entrar</Link>
                    )}
                    {user && (
                        <Link to="/profile" aria-label={cuantos ? `Tu perfil, ${cuantos} sin contestar` : 'Tu perfil'} className="pulsable relative h-11 w-11 flex items-center justify-center">
                            <Avatar src={userProfile?.photoURL || user.photoURL} name={nombre} className="h-9 w-9 text-[15px] ring-1 ring-hairline-strong" />
                            {cuantos > 0 && <span aria-hidden className="absolute -right-0.5 top-0 min-w-[20px] h-5 px-1.5 rounded-full bg-destructive text-destructive-foreground text-[12px] font-bold leading-5 text-center">{cuantos > 9 ? '9+' : cuantos}</span>}
                        </Link>
                    )}
                </div>
            </div>
        </header>
    );
};
