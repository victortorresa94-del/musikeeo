import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { MenuArriba } from '../components/layout/MenuArriba';
import { TopBar } from '../components/layout/TopBar';
import { BottomNav } from '../components/layout/BottomNav';
import { conBarraPropia } from '../lib/rutas';
import { OnboardingGuide } from '../components/onboarding/OnboardingGuide';

// La app: menú arriba en el ordenador; cabecera y pastilla en el móvil. El menú no se mueve mientras
// llega el código de una pantalla: solo espera el hueco de dentro
export const MainLayout = () => {
    const { pathname } = useLocation();

    return (
        <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-clip">
            <MenuArriba />
            <TopBar />
            <main className={`flex-1 min-w-0 ${conBarraPropia(pathname) ? 'pb-0' : 'pb-pie'} md:pb-0 relative z-0`}>
                <Suspense fallback={<div className="min-h-[80vh]" />}>
                    <Outlet />
                </Suspense>
            </main>
            <BottomNav />
            <OnboardingGuide />
        </div>
    );
};
