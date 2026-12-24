import { Suspense, useEffect, type MouseEvent } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { MenuArriba } from '../components/layout/MenuArriba';
import { TopBar } from '../components/layout/TopBar';
import { BottomNav } from '../components/layout/BottomNav';
import { descolgar, ES_FICHA } from '../lib/descolgar';
import { traerFichas } from '../lib/fichas';
import { conBarraPropia } from '../lib/rutas';
import { OnboardingGuide } from '../components/onboarding/OnboardingGuide';

// La app: menú arriba en el ordenador; cabecera y pastilla en el móvil. El menú no se mueve mientras
// llega el código de una pantalla: solo espera el hueco de dentro
export const MainLayout = () => {
    const { pathname } = useLocation(), navigate = useNavigate();

    // Con la pantalla ya puesta, se traen las fichas
    useEffect(() => {
        const t = window.setTimeout(traerFichas, 2500);
        return () => window.clearTimeout(t);
    }, []);

    // Tocar un papel (en el muro, en la ruta o en otra ficha) lo descuelga: viaja hasta su ficha. Se
    // coge antes que el enlace, que ya no navega por su cuenta, pero lo suyo (apuntar qué se abre) sí lo hace
    const alTocar = (e: MouseEvent) => {
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]'), papel = a?.closest<HTMLElement>('.colgado'), ruta = a?.getAttribute('href') ?? '';
        if (!papel || !ES_FICHA.test(ruta) || a?.target === '_blank') return;
        e.preventDefault();
        descolgar(papel, ruta, () => navigate(ruta));
    };

    return (
        <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-clip">
            <MenuArriba />
            <TopBar />
            <main onClickCapture={alTocar} className={`flex-1 min-w-0 ${conBarraPropia(pathname) ? 'pb-0' : 'pb-pie'} md:pb-0 relative z-0`}>
                <Suspense fallback={<div className="min-h-[80vh]" />}>
                    <Outlet />
                </Suspense>
            </main>
            <BottomNav />
            <OnboardingGuide />
        </div>
    );
};
