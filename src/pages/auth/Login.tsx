import { signInWithEmailAndPassword } from 'firebase/auth';
import { Link, useLocation } from 'react-router-dom';
import { ConQue } from '../../components/entrar/Cuenta';
import { Titular } from '../../components/muro/Descolgado';
import { ENLACE, GRIS } from '../../components/ruta/piezas';
import { useAuth } from '../../context/AuthContext';
import { useTitulo } from '../../hooks/useTitulo';
import { auth } from '../../lib/firebase';
import { razonDe } from '../../lib/miPase';

/** Entrar. Al saberse quién es, App lleva a donde iba (RequireAnon) */
export default function Login() {
    const { state, search } = useLocation(), from = (state as { from?: string } | null)?.from, { loginWithDev } = useAuth();
    // Recién borrada la cuenta (components/perfil/BorrarCuenta): se dice que ya está
    const adios = new URLSearchParams(search).has('adios'), razon = adios ? 'No queda nada tuyo aquí. Si un día vuelves, te hacemos otro pase.' : razonDe(from);
    useTitulo('Entrar');
    return (
        <>
            <Titular>{adios ? 'Tu cuenta está borrada.' : 'Hola otra vez.'}</Titular>
            {razon && <p className="mt-3 max-w-[34ch] text-[18px] leading-snug text-foreground/80 md:text-[20px]">{razon}</p>}
            <ConQue boton="Entrar" alSeguir={async (correo, clave) => { await signInWithEmailAndPassword(auth, correo, clave); }} pie={
                <>
                    <Link to="/forgot-password" state={{ from }} className={`${ENLACE} mt-2`}>No me acuerdo de la contraseña</Link>
                    <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-hairline-strong pt-6">
                        <p className="text-[17px] font-semibold text-foreground">¿Primera vez por aquí?</p>
                        <Link to="/register" state={{ from }} className={GRIS}>Hazte tu pase</Link>
                    </div>
                    {import.meta.env.DEV && <button type="button" onClick={loginWithDev} className="mt-6 text-[14px] text-muted-foreground underline underline-offset-4">Modo de desarrollo, sin cuenta</button>}
                </>
            } />
        </>
    );
}
