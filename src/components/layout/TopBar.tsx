import { Link, useLocation } from 'react-router-dom';
import { sinCabecera } from '../../lib/rutas';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Avatar';
import { BuscadorLupa } from './Buscador';
import { Entrar, IrAMensajes } from './Cabecera';
import { INICIO } from './destinos';
import { Marca } from './Marca';

// La cabecera del móvil en las pantallas que no llevan la suya (el Cancionero, el mapa): logo, lupa,
// mensajes y tu cara. En el ordenador manda MenuArriba
export const TopBar = () => {
    const { pathname } = useLocation();
    const { user, userProfile, loading } = useAuth();
    if (sinCabecera(pathname)) return null;
    const nombre = userProfile?.displayName || user?.displayName || 'Tú';

    return (
        <header className="cabecera cabecera-movil md:hidden sticky top-[env(safe-area-inset-top)] z-30 h-menu text-foreground">
            <span aria-hidden className="cristal absolute inset-0" />
            <div className="relative h-full pl-4 pr-3 flex items-center justify-between">
                <Marca a={INICIO} />
                <div className="flex items-center gap-0.5">
                    <BuscadorLupa className="text-current" />
                    {!loading && !user && <Entrar className="ml-1" />}
                    {user && (
                        <>
                            <IrAMensajes />
                            <Link to="/profile" aria-label="Tu perfil" className="pulsable flex h-11 w-11 items-center justify-center">
                                <Avatar src={userProfile?.photoURL || user.photoURL} name={nombre} className="h-9 w-9 text-[15px] ring-1 ring-hairline-strong" />
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
};
