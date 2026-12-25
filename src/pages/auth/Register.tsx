import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ConQue } from '../../components/entrar/Cuenta';
import { Presentarse, QueHaces } from '../../components/entrar/Rellenar';
import { ENLACE, TITULO } from '../../components/ui/estilos';
import { ponPase, useMiPase } from '../../hooks/useMiPase';
import { useTitulo } from '../../hooks/useTitulo';
import { auth } from '../../lib/firebase';
import { pasoDe, type Paso } from '../../lib/miPase';

/** Hacerse la cuenta: qué haces, cómo te llamas y con qué entras. Con la cuenta hecha, App pasa a
 *  /onboarding y allí la ficha se guarda sola */
export default function Register() {
    const x = useMiPase(), { search, state } = useLocation(), navigate = useNavigate(), paso = pasoDe('/register', search, x);
    const from = (state as { from?: string } | null)?.from;
    const a = (p: Paso) => navigate({ pathname: '/register', search: `?paso=${p}` }, { state });
    const yaTengo = <p className="mt-6 text-center text-[16px] text-muted-foreground">¿Ya tienes cuenta? <Link to="/login" state={{ from }} className={ENLACE}>Entrar</Link></p>;
    useTitulo('Crear cuenta');

    if (paso === 'rol') return <><QueHaces alElegir={rol => { ponPase(rol === x.rol ? {} : { rol, que: [], web: null }); a('datos'); }} />{yaTengo}</>;
    if (paso === 'datos') return <Presentarse boton="Continuar" alSeguir={() => { ponPase({ listo: true }); a('cuenta'); }} />;
    return (
        <>
            <h1 className={TITULO}>Crea tu cuenta</h1>
            <p className="mt-2 text-[17px] leading-snug text-muted-foreground">Es gratis. Con ella entras desde cualquier sitio.</p>
            <ConQue nueva boton="Crear mi cuenta" alSeguir={async (correo, clave) => {
                const { user } = await createUserWithEmailAndPassword(auth, correo, clave);
                // Ni el nombre ni el correo de confirmación hacen esperar a nadie
                void updateProfile(user, { displayName: x.nombre.trim() }).catch(e => console.warn('El nombre de la cuenta:', e));
                void sendEmailVerification(user, { url: `${window.location.origin}/app`, handleCodeInApp: false }).catch(e => console.warn('El correo de confirmación:', e));
            }} pie={yaTengo} />
        </>
    );
}
