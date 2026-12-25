import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useCookieConsent } from '../lib/cookieConsent';
import { conBarraPropia } from '../lib/rutas';
import { cn } from '../lib/utils';

export default function CookieBanner() {
    const { hasDecided, accept, reject } = useCookieConsent();
    // En el bolo (Tocar, a pantalla completa) no puede tapar la canción: se pregunta en otra pantalla
    const { pathname } = useLocation();
    if (/^\/cancionero\/repertorio\/[^/]+\/tocar/.test(pathname) || /^\/(grupo|bolo|taller)(\/|$)/.test(pathname)) return null;

    return (
        <AnimatePresence>
            {!hasDecided && (
                <motion.section
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                    role="dialog"
                    aria-label="Aviso de cookies"
                    className={cn('fixed inset-x-3 z-[60] rounded-[18px] bg-sheet p-4 shadow-e3 ring-1 ring-hairline md:inset-x-auto md:bottom-5 md:right-5 md:w-[380px]',
                        conBarraPropia(pathname) ? 'bottom-[calc(92px+env(safe-area-inset-bottom))]' : 'bottom-[calc(var(--pie)+6px)]')}
                >
                    <p className="text-[15px] leading-snug text-foreground">
                        Usamos las cookies justas para que esto funcione. Con tu permiso, también contamos visitas para mejorar.{' '}
                        <Link to="/cookies" className="font-semibold underline decoration-1 underline-offset-[3px]">Saber más</Link>
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                        <button type="button" onClick={reject} className="pulsable h-11 rounded-xl bg-fill text-[15px] font-semibold text-foreground">Solo las justas</button>
                        <button type="button" onClick={accept} className="pulsable h-11 rounded-xl bg-foreground text-[15px] font-semibold text-background">Vale, todas</button>
                    </div>
                </motion.section>
            )}
        </AnimatePresence>
    );
}
