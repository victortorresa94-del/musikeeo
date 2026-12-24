import { useEffect, useState } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import { ENLACE } from '../ruta/piezas';

/** Confirmar el correo: una línea al final de tu perfil. Si lo confirmas en otra pestaña, al volver ya no está */
export function ConfirmaCorreo() {
    const { user } = useAuth(), [como, setComo] = useState<'' | 'yendo' | 'enviado' | 'mal'>(''), [, vuelveAMirar] = useState(0);
    useEffect(() => {
        if (!user || user.emailVerified) return;
        const mira = () => { if (!document.hidden) user.reload().then(() => vuelveAMirar(n => n + 1)).catch(() => { /* sin red: otra vez será */ }); };
        document.addEventListener('visibilitychange', mira);
        return () => document.removeEventListener('visibilitychange', mira);
    }, [user]);
    if (!user?.email || user.emailVerified) return null;

    const manda = () => {
        setComo('yendo');
        sendEmailVerification(user, { url: `${window.location.origin}/profile`, handleCodeInApp: false })
            .then(() => setComo('enviado'), e => { console.error('No se ha podido mandar el enlace:', e); setComo('mal'); });
    };
    return (
        <div className="max-w-[34em]" aria-live="polite">
            <p className="text-[16px] leading-snug text-foreground">
                {como === 'enviado' ? 'Enviado. Mira también en la carpeta de spam.' : como === 'mal' ? 'No se ha podido mandar. Prueba dentro de un rato.' : <>Te falta confirmar tu correo. El enlace está en <span className="font-semibold [overflow-wrap:anywhere]">{user.email}</span>.</>}
            </p>
            {como !== 'enviado' && <button type="button" onClick={manda} disabled={como === 'yendo'} className={`${ENLACE} disabled:opacity-60`}>{como === 'yendo' ? 'Mandando…' : 'Mandarlo otra vez'}</button>}
        </div>
    );
}
