import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { COMMON_LINKS, NAVIGATION_CONFIG } from '../config/navigation';
import { MenuArriba } from '../components/layout/MenuArriba';
import { BottomNav } from '../components/layout/BottomNav';

// «Mi cuenta»: la ficha, el calendario, los vídeos, los precios y los ajustes. En el ordenador va
// bajo el menú de arriba, con sus secciones a la izquierda; en el móvil, atrás y una fila de pestañas.
export const PanelLayout = () => {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { userProfile } = useAuth();
    const secciones = [...NAVIGATION_CONFIG[userProfile?.primaryMode || 'musician'], ...COMMON_LINKS];

    // En la app instalada no hay botón «atrás» del navegador: si hay historial dentro de la app
    // se vuelve; si se entró directo, a tu perfil
    const volver = () => {
        const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (idx > 0) navigate(-1);
        else navigate('/profile');
    };

    // La pestaña donde estás, siempre a la vista
    const fila = useRef<HTMLDivElement>(null);
    useEffect(() => { fila.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [pathname]);

    return (
        <div className="min-h-screen bg-background text-foreground overflow-x-clip">
            <MenuArriba />
            {/* Móvil: atrás y las secciones, en una sola barra */}
            <header className="md:hidden sticky top-[env(safe-area-inset-top)] z-30">
                <span aria-hidden className="cristal absolute inset-0 border-b border-hairline" />
                <div className="relative h-menu flex items-center">
                    <button onClick={volver} aria-label="Volver" className="h-11 w-11 shrink-0 flex items-center justify-center text-foreground active:opacity-60">
                        <ChevronLeft className="h-7 w-7" />
                    </button>
                    <nav ref={fila} aria-label="Mi cuenta" className="flex-1 min-w-0 flex gap-1.5 overflow-x-auto hide-scrollbar pr-4">
                        {secciones.map(s => (
                            <Link key={s.href} to={s.href} replace aria-current={pathname === s.href ? 'page' : undefined}
                                className={cn('pulsable shrink-0 h-9 px-3.5 rounded-full text-[14px] font-semibold flex items-center', pathname === s.href ? 'bg-foreground text-background' : 'bg-fill text-foreground')}>
                                {s.label}
                            </Link>
                        ))}
                    </nav>
                </div>
            </header>

            <div className="mx-auto max-w-[1240px] md:px-6 lg:px-8 md:flex md:items-start md:gap-8 lg:gap-12">
                <aside className="hidden md:block w-[210px] shrink-0 sticky top-menu pt-9">
                    <p className="px-3 mb-3 text-[20px] font-bold text-foreground">Mi cuenta</p>
                    <nav aria-label="Mi cuenta" className="space-y-0.5">
                        {secciones.map(s => {
                            const activa = pathname === s.href;
                            return (
                                <Link key={s.href} to={s.href} aria-current={activa ? 'page' : undefined}
                                    className={cn('h-11 px-3 rounded-xl flex items-center gap-3 text-[15px]', activa ? 'bg-fill font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-fill')}>
                                    <s.icon className="h-[19px] w-[19px] shrink-0" strokeWidth={activa ? 2.1 : 1.8} /> {s.label}
                                </Link>
                            );
                        })}
                    </nav>
                </aside>
                <main className="flex-1 min-w-0 pb-28 md:pb-16">
                    <Outlet />
                </main>
            </div>

            {/* La misma barra de la app: siempre se puede salir */}
            <BottomNav />
        </div>
    );
};
