import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { BuscadorArriba, BuscadorLupa } from './Buscador';
import { IrAMensajes } from './Cabecera';
import { DESTINOS, enMiCuenta, INICIO } from './destinos';
import { Marca } from './Marca';
import { MenuCuenta } from './MenuCuenta';
import { PublicarAlgo } from './MenuPublicar';

// El menú de arriba en el ordenador y la tableta: el logo, cinco sitios, el buscador y, a la derecha,
// mensajes, «Publicar» y tu cara.
export function MenuArriba() {
    const { pathname, search } = useLocation();
    const { user, loading } = useAuth();
    // Al volver del login, a la página donde estaba
    const vuelta = { from: pathname + search };
    // Donde la página ya tiene su buscador, aquí no se repite
    const suyo = pathname === INICIO || /^\/(market|eventos|se-busca|explorar(\/[^/]+)?)\/?$/.test(pathname);

    // Publicando ya, el botón de publicar es el de la página
    const publicando = /^\/(publicar|market\/create)\/?$/.test(pathname);

    return (
        <header className="cabecera hidden md:block sticky top-0 z-40 h-menu border-b border-hairline">
            <span aria-hidden className="cristal absolute inset-0" />
            <div className="lado relative h-full flex items-center gap-5 lg:gap-8">
                <Marca a={INICIO} />
                <nav aria-label="Principal" className="h-full flex lg:gap-1.5">
                    {DESTINOS.map(d => {
                        const activo = d.casa.test(pathname);
                        return (
                            <Link key={d.id} to={d.a} aria-current={activo ? 'page' : undefined}
                                className={cn('relative h-full px-2.5 lg:px-3 flex items-center text-[16px]', activo ? 'font-bold text-foreground' : 'font-medium text-muted-foreground hover:text-foreground')}>
                                {/* Lo ancho de la negrita, reservado: al cambiar de sitio nada se mueve */}
                                <span className="grid">
                                    <span className="col-start-1 row-start-1">{d.nombre}</span>
                                    <span aria-hidden className="col-start-1 row-start-1 invisible font-bold">{d.nombre}</span>
                                </span>
                                {activo && <motion.span layoutId="menu-activo" transition={{ type: 'spring', stiffness: 420, damping: 34 }} className="absolute inset-x-2.5 lg:inset-x-3 bottom-0 h-[3px] rounded-t-full bg-foreground" />}
                            </Link>
                        );
                    })}
                </nav>

                {/* Mientras no se sabe si hay sesión, el hueco se queda: nada salta al llegar */}
                <div className={cn('ml-auto min-w-0 flex items-center justify-end gap-2 lg:gap-3', loading && 'min-w-[148px]')}>
                    {!suyo && <><BuscadorArriba className="hidden min-[1180px]:block w-[232px] xl:w-[300px]" /><BuscadorLupa className="min-[1180px]:hidden" /></>}
                    {!loading && user && <><IrAMensajes className="hover:bg-fill" />{!publicando && <PublicarAlgo />}<MenuCuenta activa={enMiCuenta(pathname)} /></>}
                    {!loading && !user && (
                        <>
                            {!publicando && <PublicarAlgo />}
                            <Link to="/login" state={vuelta} className="pulsable h-11 px-5 rounded-full bg-foreground text-background text-[15px] font-semibold flex items-center whitespace-nowrap">Entrar</Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
