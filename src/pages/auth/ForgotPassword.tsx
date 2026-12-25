import { useState, type FormEvent } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Correo } from '../../components/entrar/Cuenta';
import { AMARILLO, GRIS, MAL, TITULO } from '../../components/ui/estilos';
import { useTitulo } from '../../hooks/useTitulo';
import { auth } from '../../lib/firebase';
import { correoVale, errorDe } from '../../lib/miPase';

export default function ForgotPassword() {
    const { state } = useLocation(), [correo, setCorreo] = useState(''), [va, setVa] = useState(false), [error, setError] = useState(''), [enviado, setEnviado] = useState(false);
    useTitulo('Otra contraseña');
    const manda = async (e: FormEvent) => {
        e.preventDefault();
        if (!correoVale(correo)) { setError('Ese correo no está bien escrito.'); return; }
        setVa(true); setError('');
        try { await sendPasswordResetEmail(auth, correo.trim()); setEnviado(true); }
        catch (x) {
            const codigo = (x as { code?: string }).code;
            // No se dice si hay o no una cuenta con ese correo
            if (codigo === 'auth/user-not-found') setEnviado(true); else setError(errorDe(codigo));
        } finally { setVa(false); }
    };
    if (enviado) return (
        <>
            <h1 className={TITULO}>Mira tu correo</h1>
            <p className="mt-2 break-words text-[17px] leading-snug text-muted-foreground">Si hay una cuenta con {correo.trim()}, te llega un enlace para poner otra contraseña. Mira también en la carpeta de correo no deseado.</p>
            <Link to="/login" state={state} className={`${GRIS} mt-7 w-full`}>Volver a entrar</Link>
        </>
    );
    return (
        <>
            <h1 className={TITULO}>Pon otra contraseña</h1>
            <p className="mt-2 text-[17px] leading-snug text-muted-foreground">Te mandamos un enlace al correo con el que entras.</p>
            <form onSubmit={e => void manda(e)} noValidate className="mt-6 space-y-4">
                <Correo valor={correo} alEscribir={setCorreo} />
                {error && <p role="alert" className={MAL}>{error}</p>}
                <button type="submit" aria-busy={va} className={`${AMARILLO} w-full`}>{va ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Enviando" /> : 'Mandarme el enlace'}</button>
            </form>
        </>
    );
}
