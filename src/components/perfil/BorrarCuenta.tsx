import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import type { User as Cuenta } from 'firebase/auth';
import { errorDe } from '../../lib/miPase';
import { borrarCuenta, entraCon } from '../../services/cuentaService';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { Campo } from '../entrar/Cuenta';
import { BOTON, ENLACE } from '../ruta/piezas';

/** Borrar la cuenta: qué se va, qué se queda, y volver a decir quién eres antes de hacerlo */
export function BorrarCuenta({ cuenta, abierta, onCerrar, alDescargar }: { cuenta: Cuenta; abierta: boolean; onCerrar: () => void; alDescargar: () => void }) {
    const [clave, setClave] = useState(''), [va, setVa] = useState(false), [error, setError] = useState(''), con = entraCon(cuenta);
    const cerrar = () => { if (!va) { setClave(''); setError(''); onCerrar(); } };
    const borra = async (e: FormEvent) => {
        e.preventDefault();
        if (va) return;
        if (con === 'clave' && !clave) { setError('Falta tu contraseña.'); return; }
        setVa(true); setError('');
        // La página se carga de nuevo: no queda nada suyo a la vista ni en la memoria
        try { await borrarCuenta(cuenta, clave); window.location.replace('/login?adios=1'); }
        catch (x) {
            console.error('Borrar la cuenta:', x);
            const codigo = (x as { code?: string }).code;
            setError(codigo === 'auth/invalid-credential' || codigo === 'auth/wrong-password' ? 'Esa no es tu contraseña.' : codigo?.startsWith('auth/') ? errorDe(codigo) : 'No se ha podido borrar todo, y tu cuenta sigue abierta. Prueba otra vez con buena conexión.');
            setVa(false);
        }
    };
    return (
        <Hoja abierta={abierta} onCerrar={cerrar} titulo="Borrar la cuenta" izquierda={<BotonHoja onClick={cerrar} disabled={va}>Cancelar</BotonHoja>}>
            <form onSubmit={e => void borra(e)} noValidate className="px-5 pb-6 pt-2">
                <p className="text-[18px] font-semibold leading-snug text-foreground">Se borra tu ficha, lo que tienes colgado, tus canciones y tus fechas. No se puede deshacer.</p>
                <p className="mt-2 text-[16px] leading-snug text-muted-foreground">Lo que has escrito a otras personas se queda en su conversación.</p>
                <button type="button" onClick={alDescargar} className={`${ENLACE} mt-1`}>Quedarme antes una copia</button>
                {con === 'clave' && <Campo que="Tu contraseña"><input type="password" name="password" value={clave} onChange={e => setClave(e.target.value)} autoComplete="current-password" disabled={va} /></Campo>}
                {error && <p role="alert" className="mt-4 text-[17px] font-semibold leading-snug text-destructive">{error}</p>}
                <button type="submit" aria-busy={va} className={`${BOTON} mt-5 w-full bg-destructive text-destructive-foreground`}>{va ? <><Loader2 className="mr-2.5 h-5 w-5 animate-spin" aria-hidden /> Borrando</> : con === 'clave' ? 'Borrar mi cuenta' : 'Borrarla con mi cuenta de Google'}</button>
            </form>
        </Hoja>
    );
}
