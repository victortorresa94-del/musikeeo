import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { useSinLeer } from '../../hooks/useSinLeer';
import { BuscadorArriba, BuscadorLupa } from './Buscador';
import { destinosDe, enMiCuenta, INICIO, MENSAJES } from './destinos';
import { Marca } from './Marca';
import { MenuCuenta } from './MenuCuenta';
import { ColgarAlgo } from './MenuPublicar';

// El menú de arriba en el ordenador y la tableta (dic-2026, sueño «La ruta»): cuatro palabras, sin
// iconos, y una raya amarilla que viaja a donde estás. A la derecha, «Me falta…» y tu cara.
export function MenuArriba() {
    const { pathname, search } = useLocation();
    const { user, loading } = useAuth();
    const sinLeer = useSinLeer();
    // Al volver del login, a la página donde estaba
    const vuelta = { from: pathname + search };
    // En el muro, la frase grande ya es el buscador
    const enMuro = /^\/muro/.test(pathname);

    return (
        <header className="cabecera hidden md:block sticky top-0 z-40 h-menu">
            <span aria-hidden className="cristal absolute inset-0" />
            <div className="relative mx-auto h-full max-w-[1560px] px-6 lg:px-10 flex items-center gap-6 lg:gap-9">
                <Marca a={user ? INICIO : '/'} />
                <nav aria-label="Principal" className="h-full flex gap-1 lg:gap-3">
                    {destinosDe(!!user).map(d => {
                        const activo = d.casa.test(pathname), avisos = d === MENSAJES ? sinLeer : 0;
                        return (
                            <Link key={d.id} to={d.a} aria-current={activo ? 'page' : undefined}
                                className={cn('relative h-full px-2.5 lg:px-3 flex items-center text-[16px] lg:text-[17px] text-foreground', activo ? 'font-bold' : 'font-medium hover:opacity-65')}>
                                {/* Lo ancho de la negrita, reservado: al cambiar de sitio nada se mueve */}
                                <span className="relative grid">
                                    <span className="col-start-1 row-start-1">{d.nombre}</span>
                                    <span aria-hidden className="col-start-1 row-start-1 invisible font-bold">{d.nombre}</span>
                                    {activo && <motion.span layoutId="menu-activo" transition={{ type: 'spring', stiffness: 420, damping: 34 }} className="absolute inset-x-0 -bottom-[7px] h-1 rounded-full bg-primary" />}
                                </span>
                                {avisos > 0 && (
                                    <span className="ml-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-destructive text-destructive-foreground text-[12px] font-bold leading-5 text-center">
                                        <span aria-hidden>{avisos > 9 ? '9+' : avisos}</span>
                                        <span className="sr-only">{avisos === 1 ? '1 conversación sin leer' : `${avisos} conversaciones sin leer`}</span>
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* Mientras no se sabe si hay sesión, el hueco se queda: nada salta al llegar */}
                <div className={cn('ml-auto min-w-0 flex items-center justify-end gap-3 lg:gap-4', loading && 'min-w-[148px]')}>
                    {!enMuro && <><BuscadorArriba className="hidden lg:block w-[232px] xl:w-[290px]" /><BuscadorLupa className="lg:hidden" /></>}
                    {!loading && user && <><ColgarAlgo /><MenuCuenta activa={enMiCuenta(pathname)} /></>}
                    {!loading && !user && (
                        <>
                            <Link to="/login" state={vuelta} className="h-11 px-2 text-[16px] font-semibold text-foreground flex items-center hover:opacity-70">Entrar</Link>
                            <Link to="/register" state={vuelta} className="pulsable h-11 px-5 rounded-full bg-foreground text-background text-[15px] font-semibold flex items-center whitespace-nowrap">Crear cuenta</Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
