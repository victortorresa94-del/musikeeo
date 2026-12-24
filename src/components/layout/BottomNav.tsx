import { Link, useLocation } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { conBarraPropia } from '../../lib/rutas';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Avatar';
import { BOLOS, EXPLORAR, FEED, type Destino } from './destinos';
import { Icono } from './iconos';
import { BotonMas } from './MenuPublicar';

// La barra de pestañas del móvil, como las de iOS: dos a cada lado y el + de publicar en el
// centro. La última es tu perfil (con tu foto) o, sin cuenta, «Entrar».
const Pestana = ({ d, activa }: { d: Destino; activa: boolean }) => (
    <Link to={d.a} aria-current={activa ? 'page' : undefined}
        className={cn('flex flex-1 flex-col items-center justify-center gap-[3px] active:opacity-60 transition-opacity', activa ? 'text-foreground' : 'text-muted-foreground')}>
        <Icono n={d.icono} lleno={activa} className="h-[24px] w-[24px]" />
        <span className={cn('text-[10px] leading-none tracking-[0.01em]', activa ? 'font-semibold' : 'font-medium')}>{d.nombre}</span>
    </Link>
);

export const BottomNav = () => {
    const { pathname, search } = useLocation();
    const { user, userProfile, loading } = useAuth();
    const enPerfil = /^\/(panel|profile\/?$|messages)/.test(pathname);
    const nombre = userProfile?.displayName || user?.displayName || 'Tú';

    if (conBarraPropia(pathname)) return null;

    return (
        <nav aria-label="Navegación principal" className="md:hidden fixed bottom-0 left-0 right-0 z-50">
            <span aria-hidden className="cristal absolute inset-0 border-t border-hairline" />
            <div className="relative flex items-stretch h-[52px] mb-[env(safe-area-inset-bottom)]">
                <Pestana d={FEED} activa={FEED.casa.test(pathname)} />
                <Pestana d={EXPLORAR} activa={EXPLORAR.casa.test(pathname)} />
                <BotonMas />
                <Pestana d={BOLOS} activa={BOLOS.casa.test(pathname)} />
                <Link to={user ? '/profile' : '/login'} state={user ? undefined : { from: pathname + search }} aria-current={enPerfil ? 'page' : undefined}
                    className={cn('flex flex-1 flex-col items-center justify-center gap-[3px] active:opacity-60 transition-opacity', enPerfil ? 'text-foreground' : 'text-muted-foreground')}>
                    {user
                        ? <Avatar src={userProfile?.photoURL || user.photoURL} name={nombre} className={cn('h-6 w-6 text-[11px]', enPerfil ? 'ring-2 ring-foreground ring-offset-1 ring-offset-background' : 'ring-1 ring-hairline-strong')} />
                        : <Icono n="perfil" lleno={enPerfil} className="h-[24px] w-[24px]" />}
                    <span className={cn('text-[10px] leading-none tracking-[0.01em]', enPerfil ? 'font-semibold' : 'font-medium')}>{user || loading ? 'Perfil' : 'Entrar'}</span>
                </Link>
            </div>
        </nav>
    );
};
