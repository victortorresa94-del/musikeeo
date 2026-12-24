import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { correoVale, errorDe } from '../../lib/miPase';
import { cn } from '../../lib/utils';
import { AMARILLO, BOTON } from '../ruta/piezas';

const LEGAL = 'font-semibold text-foreground underline decoration-foreground/30 decoration-2 underline-offset-4';
const codigoDe = (e: unknown) => (e as { code?: string } | null)?.code;

/** Un campo escrito en la pared: su nombre arriba y el hueco en papel */
export function Campo({ que, children, al }: { que: string; children: ReactNode; al?: ReactNode }) {
    return (
        <div className="campo">
            <label><span className="campo-que">{que}</span>{children}</label>
            {al}
        </div>
    );
}
export const Correo = ({ valor, alEscribir }: { valor: string; alEscribir: (t: string) => void }) => (
    <Campo que="Tu correo"><input type="email" name="email" value={valor} onChange={e => alEscribir(e.target.value)} autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="nuria@correo.es" required /></Campo>
);

/** Google, o correo y contraseña. La misma hoja para entrar y para guardar un pase nuevo */
export function ConQue({ nueva, boton, pie, alSeguir }: { nueva?: boolean; boton: string; pie?: ReactNode; alSeguir: (correo: string, clave: string) => Promise<void> }) {
    const { loginWithGoogle } = useAuth();
    const [correo, setCorreo] = useState(''), [clave, setClave] = useState(''), [ver, setVer] = useState(false), [acepta, setAcepta] = useState(false);
    const [va, setVa] = useState<'' | 'google' | 'correo'>(''), [error, setError] = useState(''), [yaHay, setYaHay] = useState(false);
    const prueba = async (con: 'google' | 'correo', hace: () => Promise<void>) => {
        if (va) return;
        setVa(con); setError(''); setYaHay(false);
        // Si va bien, la pantalla cambia sola en cuanto se sabe quién es
        try { await hace(); } catch (e) { setError(errorDe(codigoDe(e))); setYaHay(codigoDe(e) === 'auth/email-already-in-use'); setVa(''); }
    };
    const manda = (e: FormEvent) => {
        e.preventDefault();
        if (!correoVale(correo)) { setError('Ese correo no está bien escrito.'); return; }
        if (clave.length < 6) { setError(nueva ? 'La contraseña, de seis letras o más.' : 'Falta la contraseña.'); return; }
        if (nueva && !acepta) { setError('Falta aceptar los términos y la política de privacidad.'); return; }
        void prueba('correo', () => alSeguir(correo.trim(), clave));
    };
    const terminos = <><Link to="/terminos" target="_blank" className={LEGAL}>términos</Link> y la <Link to="/privacidad" target="_blank" className={LEGAL}>política de privacidad</Link></>;
    return (
        <div className="mt-7 max-w-[460px]">
            <button type="button" onClick={() => void prueba('google', loginWithGoogle)} aria-busy={va === 'google'} className={cn(BOTON, 'w-full gap-3 bg-sheet text-foreground shadow-e2')}>
                {va === 'google' ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Entrando" /> : <><Google /> Seguir con Google</>}
            </button>
            <p className="mt-3 text-[14px] leading-snug text-muted-foreground">Al seguir con Google aceptas los {terminos}.</p>
            <form onSubmit={manda} noValidate className="mt-6">
                <p className="font-mano text-[25px] leading-none text-foreground">o con tu correo</p>
                <Correo valor={correo} alEscribir={setCorreo} />
                <Campo que="Contraseña" al={<button type="button" onClick={() => setVer(v => !v)} aria-pressed={ver} className="campo-ver">{ver ? 'Ocultar' : 'Ver'}</button>}>
                    <input type={ver ? 'text' : 'password'} name="password" value={clave} onChange={e => setClave(e.target.value)} autoComplete={nueva ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={nueva ? 'Seis letras o más' : ''} required />
                </Campo>
                {nueva && (
                    <label className="acepto">
                        <input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} />
                        <span aria-hidden className="casilla"><svg viewBox="0 0 24 24"><path d="M5 13.500 10 18.500 20 5.500" pathLength={1} /></svg></span>
                        <span>He leído y acepto los {terminos}. Confirmo que tengo al menos 14 años.</span>
                    </label>
                )}
                {error && <p role="alert" className="mt-4 text-[17px] font-semibold leading-snug text-destructive">{error}{yaHay && <> <Link to="/login" className="underline underline-offset-4">Entrar con ella</Link></>}</p>}
                <button type="submit" aria-busy={va === 'correo'} className={cn(AMARILLO, 'mt-5 w-full')}>{va === 'correo' ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Un momento" /> : boton}</button>
            </form>
            {pie}
        </div>
    );
}

const Google = () => (
    <svg viewBox="0 0 48 48" aria-hidden className="h-[22px] w-[22px]">
        <path fill="#FFC107" d="M43.600 20.100H42V20H24v8h11.300C33.700 32.700 29.200 36 24 36c-6.600 0-12-5.400-12-12s5.400-12 12-12c3.100 0 5.800 1.200 8 3l5.700-5.700C34 6.100 29.300 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.300-.1-2.700-.4-3.900z" />
        <path fill="#FF3D00" d="m6.300 14.700 6.600 4.800C14.700 15.100 19 12 24 12c3.100 0 5.800 1.200 8 3l5.700-5.700C34 6.100 29.300 4 24 4 16.300 4 9.700 8.300 6.300 14.700z" />
        <path fill="#4CAF50" d="M24 44c5.200 0 9.900-2 13.400-5.200l-6.200-5.200C29.200 35.100 26.700 36 24 36c-5.200 0-9.600-3.300-11.300-8l-6.500 5C9.500 39.600 16.200 44 24 44z" />
        <path fill="#1976D2" d="M43.600 20.100H42V20H24v8h11.300c-.8 2.200-2.200 4.200-4.100 5.600l6.200 5.200C37 39.200 44 34 44 24c0-1.300-.1-2.700-.4-3.900z" />
    </svg>
);
