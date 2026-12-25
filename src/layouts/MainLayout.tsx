import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '../components/layout/ErrorBoundary';
import { MenuArriba } from '../components/layout/MenuArriba';
import { TopBar } from '../components/layout/TopBar';
import { BottomNav } from '../components/layout/BottomNav';
import { YaEsta } from '../components/layout/YaEsta';
import { traerFichas } from '../lib/fichas';
import { conBarraPropia } from '../lib/rutas';

// La app: menú arriba en el ordenador; barra abajo en el móvil. El menú no se mueve mientras llega el
// código de una pantalla: solo espera el hueco de dentro
export const MainLayout = () => {
    const { pathname } = useLocation();

    // Con la pantalla ya puesta, se traen las fichas: al tocar una tarjeta se abre sin esperar
    useEffect(() => {
        const t = window.setTimeout(traerFichas, 2500);
        return () => window.clearTimeout(t);
    }, []);

    return (
        <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-clip">
            <MenuArriba />
            <TopBar />
            <main className={`flex-1 min-w-0 ${conBarraPropia(pathname) ? 'pb-0' : 'pb-pie'} md:pb-0 relative z-0`}>
                <ErrorBoundary ruta={pathname}>
                    <Suspense fallback={<div data-espera className="min-h-[80vh]" />}>
                        <Outlet />
                        <YaEsta />
                    </Suspense>
                </ErrorBoundary>
            </main>
            <BottomNav />
        </div>
    );
};
