import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ConQue } from '../../components/entrar/Cuenta';
import { QueHaces, RellenarPase } from '../../components/entrar/Rellenar';
import { Titular } from '../../components/muro/Descolgado';
import { ENLACE } from '../../components/ruta/piezas';
import { ponPase, useMiPase } from '../../hooks/useMiPase';
import { useTitulo } from '../../hooks/useTitulo';
import { auth } from '../../lib/firebase';
import { pasoDe, type Paso } from '../../lib/miPase';

/** Hacerse la cuenta: primero el pase, que se ve crecer, y al final dónde guardarlo. Con la cuenta
 *  hecha, App pasa a /onboarding y allí el pase se guarda solo */
export default function Register() {
    const x = useMiPase(), { search, state } = useLocation(), navigate = useNavigate(), paso = pasoDe('/register', search, x);
    const from = (state as { from?: string } | null)?.from;
    const a = (p: Paso) => navigate({ pathname: '/register', search: `?paso=${p}` }, { state });
    useTitulo('Hazte tu pase');

    if (paso === 'rol') return (
        <>
            <QueHaces alElegir={rol => { ponPase(rol === x.rol ? {} : { rol, que: [], web: null }); a('datos'); }} />
            <p className="mt-7 text-[17px] text-muted-foreground md:mt-12 md:text-center">¿Ya tienes cuenta? <Link to="/login" state={{ from }} className={ENLACE}>Entrar</Link></p>
        </>
    );
    if (paso === 'datos') return <RellenarPase boton="Guardar mi pase" pie="Es gratis. Lo puedes cambiar cuando quieras." alSeguir={() => { ponPase({ listo: true }); a('cuenta'); }} />;
    return (
        <>
            <Titular>¿Dónde te lo guardamos?</Titular>
            <p className="mt-3 max-w-[40ch] text-[18px] leading-snug text-foreground/80 md:text-[20px]">Con tu correo entras desde cualquier sitio. Es gratis.</p>
            <ConQue nueva boton="Guardar mi pase" alSeguir={async (correo, clave) => {
                const { user } = await createUserWithEmailAndPassword(auth, correo, clave);
                // Ni el nombre ni el correo de confirmación hacen esperar a nadie
                void updateProfile(user, { displayName: x.nombre.trim() }).catch(e => console.warn('El nombre de la cuenta:', e));
                void sendEmailVerification(user, { url: `${window.location.origin}/app`, handleCodeInApp: false }).catch(e => console.warn('El correo de confirmación:', e));
            }} pie={<p className="mt-4 text-[17px] text-muted-foreground">¿Ya tienes cuenta? <Link to="/login" state={{ from }} className={ENLACE}>Entrar</Link></p>} />
        </>
    );
}
