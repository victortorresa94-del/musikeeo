import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { useCookieConsent } from '../../lib/cookieConsent';

const Analitica = lazy(() => import('@vercel/analytics/react').then(m => ({ default: m.Analytics })));

const nada = () => () => {};
/** En el HTML ya escrito no se sabe qué eligió la persona: se mira al cobrar vida */
const useEnNavegador = () => useSyncExternalStore(nada, () => true, () => false);

/** La misma elección que en la app (src/lib/cookieConsent.ts), con el papel de la web */
export function AvisoCookies() {
    const enNavegador = useEnNavegador();
    const { hasDecided, analyticsGranted, accept, reject } = useCookieConsent();
    // Primero se ve la página: sale al empezar a bajar o a los ocho segundos. Hasta que se elige no se cuenta nada
    const [toca, setToca] = useState(false);
    useEffect(() => {
        if (toca) return;
        const sal = () => { if (window.scrollY > 60) setToca(true); }, reloj = window.setTimeout(() => setToca(true), 8000);
        window.addEventListener('scroll', sal, { passive: true });
        return () => { clearTimeout(reloj); window.removeEventListener('scroll', sal); };
    }, [toca]);
    if (!enNavegador) return null;
    if (hasDecided) return analyticsGranted ? <Suspense fallback={null}><Analitica /></Suspense> : null;
    if (!toca) return null;
    return (
        <section role="dialog" aria-label="Aviso de cookies"
            className="sube fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 rounded-[18px] bg-papel p-4 shadow-e3 ring-1 ring-hilo sm:left-auto sm:right-5 sm:w-[380px]">
            <p className="text-[15px] leading-snug">
                Cookies, las justas. ¿Nos dejas contar también las visitas? <a href="/cookies" className="enlace">Saber más</a>
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={reject} className="h-11 rounded-xl bg-papel-hondo text-[15px] font-semibold">Solo las justas</button>
                <button type="button" onClick={accept} className="h-11 rounded-xl bg-tinta text-[15px] font-semibold text-papel">Vale, todas</button>
            </div>
        </section>
    );
}
