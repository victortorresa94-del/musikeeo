import { Suspense, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ponPase, useMiPase } from '../../hooks/useMiPase';
import { enElPase, pasoDe, type Paso } from '../../lib/miPase';
import { Marca } from '../layout/Marca';
import { Trazo } from '../muro/Descolgado';
import { ParedDeFondo } from '../muro/ParedDeFondo';
import { PaseNuevo } from './PaseNuevo';
import '../../entrar.css';

const ANTES: Partial<Record<Paso, string>> = { datos: '?paso=rol', cuenta: '?paso=datos', olvido: '/login' };

/** La entrada: entrar, hacerse la cuenta y el primer día son el mismo sitio, con el mismo pase
 *  colgado delante. Al pasar de una cosa a otra no se descuelga */
export default function Entrada() {
    const { pathname, search, state } = useLocation(), navigate = useNavigate(), { user } = useAuth();
    const x = useMiPase(), paso = pasoDe(pathname, search, x), mio = paso === 'datos' || paso === 'cuenta' || paso === 'listo';
    const e = enElPase(x), antes = ANTES[paso];
    useEffect(() => { window.scrollTo(0, 0); }, [paso]);
    return (
        <div className="entrada" data-paso={paso}>
            <ParedDeFondo />
            <header className="entrada-menu lado">
                <Marca a="/" />
                {!user && <Link to="/muro" className="entrada-muro">Ver el muro<span className="max-md:hidden">&nbsp;sin cuenta</span></Link>}
            </header>
            <main className="lado entrada-dos">
                {paso !== 'rol' && (
                    <div className="entrada-pase">
                        {mio ? <PaseNuevo paso={paso} fondo={e.fondo} figura={e.figura} foto={x.foto?.url ?? user?.photoURL ?? undefined} nombre={x.nombre.trim()} que={e.que} banda={e.banda} nota={`desde ${new Date().getFullYear()}`} alPonerFoto={paso === 'datos' ? foto => ponPase({ foto }) : undefined} />
                            : <PaseNuevo paso={paso} fondo="#FDE7A0" figura="banda" nombre="Todo acceso" que="Bolos, músicos, salas y equipo" banda="Entra" nota="y a tocar" />}
                    </div>
                )}
                <div className="entrada-texto">
                    {antes && <button type="button" onClick={() => navigate(antes.startsWith('?') ? { pathname, search: antes } : antes, { state })} className="entrada-atras"><Trazo n="atras" className="h-5 w-5" /> Volver</button>}
                    <Suspense fallback={<div className="min-h-[50vh]" />}><Outlet /></Suspense>
                </div>
            </main>
        </div>
    );
}
