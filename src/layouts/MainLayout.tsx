import { Outlet, useLocation } from 'react-router-dom';
import { MenuArriba } from '../components/layout/MenuArriba';
import { TopBar } from '../components/layout/TopBar';
import { BottomNav } from '../components/layout/BottomNav';
import { conBarraPropia } from '../lib/rutas';
import { OnboardingGuide } from '../components/onboarding/OnboardingGuide';

// La app: menú arriba en el ordenador; cabecera y barra de pestañas en el móvil
export const MainLayout = () => {
    const { pathname } = useLocation();

    return (
        <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-clip">
            <MenuArriba />
            <TopBar />
            <main className={`flex-1 min-w-0 ${conBarraPropia(pathname) ? 'pb-0' : 'pb-24'} md:pb-6 relative z-0`}>
                <div className="animate-fade-in-up w-full">
                    <Outlet />
                </div>
            </main>
            <BottomNav />
            <OnboardingGuide />
        </div>
    );
};
