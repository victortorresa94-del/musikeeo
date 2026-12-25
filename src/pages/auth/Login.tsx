import { signInWithEmailAndPassword } from 'firebase/auth';
import { Link, useLocation } from 'react-router-dom';
import { ConQue } from '../../components/entrar/Cuenta';
import { ENLACE, GRIS, TITULO } from '../../components/ui/estilos';
import { useAuth } from '../../context/AuthContext';
import { useTitulo } from '../../hooks/useTitulo';
import { auth } from '../../lib/firebase';
import { razonDe } from '../../lib/miPase';

/** Entrar. Al saberse quién es, App lleva a donde iba (RequireAnon) */
export default function Login() {
    const { state, search } = useLocation(), from = (state as { from?: string } | null)?.from, { loginWithDev } = useAuth();
    // Recién borrada la cuenta (components/perfil/BorrarCuenta): se dice que ya está
    const adios = new URLSearchParams(search).has('adios'), razon = adios ? 'No queda nada tuyo aquí. Si un día vuelves, aquí estaremos.' : razonDe(from);
    useTitulo('Entrar');
    return (
        <>
            <h1 className={TITULO}>{adios ? 'Tu cuenta está borrada' : 'Hola otra vez'}</h1>
            {razon && <p className="mt-2 text-[17px] leading-snug text-muted-foreground">{razon}</p>}
            <ConQue boton="Entrar" alSeguir={async (correo, clave) => { await signInWithEmailAndPassword(auth, correo, clave); }} pie={
                <>
                    <p className="mt-2 text-center"><Link to="/forgot-password" state={{ from }} className={ENLACE}>No me acuerdo de la contraseña</Link></p>
                    <div className="mt-6 border-t border-hairline-strong pt-6">
                        <p className="mb-3 text-center text-[16px] text-muted-foreground">¿Primera vez por aquí?</p>
                        <Link to="/register" state={{ from }} className={`${GRIS} w-full`}>Crear cuenta</Link>
                    </div>
                    {import.meta.env.DEV && <button type="button" onClick={loginWithDev} className="mt-6 text-[14px] text-muted-foreground underline underline-offset-4">Modo de desarrollo, sin cuenta</button>}
                </>
            } />
        </>
    );
}
