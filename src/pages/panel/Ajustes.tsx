import { useCallback, useEffect, useRef, useState } from 'react';
import { sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTitulo } from '../../hooks/useTitulo';
import { auth } from '../../lib/firebase';
import { subirFotos, type Foto } from '../../lib/fotos';
import { CARA_DE, paseDe } from '../../lib/miFicha';
import { enElPase, errorDe } from '../../lib/miPase';
import type { UserMode } from '../../types';
import { descargarMisDatos, entraCon } from '../../services/cuentaService';
import { leerMiFicha } from '../../services/fichaService';
import { userService } from '../../services/userService';
import { PieLegal } from '../../components/layout/PieLegal';
import { SelectorTema } from '../../components/layout/MenuCuenta';
import { CAMPO_FILA, Filita, Filitas } from '../../components/colgar/Extras';
import { PaseNuevo } from '../../components/entrar/PaseNuevo';
import { AjusteMapa } from '../../components/mapa/AjusteMapa';
import { Redondo, Titular, Trazo } from '../../components/muro/Descolgado';
import { ParedDeFondo } from '../../components/muro/ParedDeFondo';
import { Redondel } from '../../components/muro/Redondel';
import { BorrarCuenta } from '../../components/perfil/BorrarCuenta';
import { ENLACE, GRIS } from '../../components/ruta/piezas';
import '../../entrar.css';
import '../../mificha.css';

const MODOS: { modo: UserMode; dice: string }[] = [{ modo: 'musician', dice: 'Toco' }, { modo: 'provider', dice: 'Sonido, luces o equipo' }, { modo: 'organizer', dice: 'Programo música' }];
type Guardado = '' | 'Guardando…' | 'Guardado' | 'mal';

/** Los ajustes, con tu pase delante: lo que cambias se imprime en él. Se guardan solos */
export default function Ajustes() {
    const { user, userProfile, logout, refreshProfile } = useAuth(), { isDark, setLight, setDark } = useTheme(), navigate = useNavigate(), uid = user?.uid;
    const modo = userProfile?.primaryMode || 'musician', cara = CARA_DE[modo];
    const [nombre, setNombre] = useState(userProfile?.displayName || user?.displayName || ''), [ciudad, setCiudad] = useState(userProfile?.location ?? '');
    const [foto, setFoto] = useState(''), [puestas, setPuestas] = useState<string[]>(userProfile?.skills ?? []), [estado, setEstado] = useState<Guardado>(''), [borrar, setBorrar] = useState(false), [copiando, setCopiando] = useState(false);
    useTitulo('Ajustes');

    // Lo que hace lo dice su ficha, que es donde lo va cambiando
    useEffect(() => {
        if (!uid) return;
        let vivo = true;
        void leerMiFicha(uid, cara).then(p => { if (vivo) setPuestas(p.artista?.tags ?? p.proveedor?.services ?? p.perfil?.skills ?? []); }).catch(() => { /* el pase sale con lo que hay */ });
        return () => { vivo = false; };
    }, [uid, cara]);

    // ── Se guarda solo, poco después de dejar de escribir ──
    const cola = useRef<{ displayName?: string; location?: string; photoURL?: string }>({}), reloj = useRef(0);
    const guarda = useCallback(async () => {
        window.clearTimeout(reloj.current);
        const parche = cola.current;
        if (!uid || !Object.keys(parche).length) return;
        cola.current = {};
        try { await userService.updateProfile(uid, parche); setEstado('Guardado'); void refreshProfile(); }
        catch (e) { console.error('Los ajustes:', e); cola.current = { ...parche, ...cola.current }; setEstado('mal'); }
    }, [uid, refreshProfile]);
    const cambia = (parche: typeof cola.current) => {
        Object.assign(cola.current, parche); setEstado('Guardando…');
        window.clearTimeout(reloj.current); reloj.current = window.setTimeout(() => void guarda(), 800);
    };
    const ultima = useRef(guarda);
    useEffect(() => { ultima.current = guarda; }, [guarda]);
    useEffect(() => {
        const ya = () => void ultima.current();
        window.addEventListener('pagehide', ya);
        return () => { window.removeEventListener('pagehide', ya); ya(); };
    }, []);

    if (!user) return null;
    const pase = enElPase(paseDe(cara, nombre, ciudad, puestas)), con = entraCon(user), corto = nombre.trim().length < 2, correo = user.email ?? '', arroba = correo.indexOf('@') + 1;
    const desde = userProfile?.createdAt ? new Date(userProfile.createdAt).getFullYear() : 0;
    const volver = () => { const i = (window.history.state as { idx?: number } | null)?.idx ?? 0; if (i > 0) navigate(-1); else navigate('/profile'); };

    const ponFoto = async (f: Foto) => {
        setFoto(f.url); setEstado('Guardando…');
        try { const [photoURL] = await subirFotos([f], `users/${user.uid}/perfil_${Date.now()}`); cambia({ photoURL }); await guarda(); }
        catch (e) { console.error('La foto:', e); setFoto(''); setEstado(''); toast.error('La foto no ha subido. Mira la conexión y prueba otra vez.'); }
    };
    const cambiaModo = async (m: UserMode) => {
        if (m === modo) return;
        setEstado('Guardando…');
        try { await userService.activateMode(user.uid, m, true); await refreshProfile(); setEstado('Guardado'); }
        catch { setEstado('mal'); }
    };
    const clave = async () => {
        try { await sendPasswordResetEmail(auth, user.email!); toast.success(`Te hemos mandado un enlace a ${user.email}`); }
        catch (e) { toast.error(errorDe((e as { code?: string }).code)); }
    };
    const confirma = async () => {
        try { await sendEmailVerification(user, { url: `${window.location.origin}/profile`, handleCodeInApp: false }); toast.success('Enviado. Mira también en el correo no deseado.'); }
        catch (e) { toast.error(errorDe((e as { code?: string }).code)); }
    };
    const descarga = async () => {
        if (copiando) return;
        setCopiando(true);
        try { await descargarMisDatos(user); } catch { toast.error('No se ha podido leer todo. Prueba con buena conexión.'); } finally { setCopiando(false); }
    };

    return (
        <div className="lado ajustes">
            <ParedDeFondo />
            <div className="ajustes-volver md:hidden"><Redondo onClick={volver} etiqueta="Volver"><Trazo n="atras" /></Redondo></div>
            <div className="entrada-pase"><PaseNuevo paso="datos" fondo={pase.fondo} figura={pase.figura} foto={foto || userProfile?.photoURL || user.photoURL || undefined} nombre={nombre.trim()} que={pase.que} banda={pase.banda} nota={desde ? `desde ${desde}` : ''} alPonerFoto={f => void ponFoto(f)} /></div>
            <div className="ajustes-texto">
                <button type="button" onClick={volver} className="mb-3 hidden h-11 items-center gap-2 text-[16px] font-semibold text-foreground/75 hover:text-foreground md:inline-flex"><Trazo n="atras" className="h-5 w-5" /> Volver</button>
                <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                    <Titular>Ajustes</Titular>
                    <p role="status" className={`text-[15px] md:text-[16px] ${estado === 'mal' ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>{estado === 'mal' ? <>No se ha guardado. <button type="button" onClick={() => void guarda()} className="min-h-[44px] underline underline-offset-4">Probar otra vez</button></> : estado}</p>
                </div>

                <div className="mt-5"><Filitas>
                    <Filita que="Nombre"><input value={nombre} maxLength={80} autoComplete="name" aria-invalid={corto} placeholder="Tu nombre" className={CAMPO_FILA} onChange={e => { setNombre(e.target.value); if (e.target.value.trim().length >= 2) cambia({ displayName: e.target.value.trim() }); }} /></Filita>
                    <Filita que="Ciudad"><input value={ciudad} maxLength={60} autoComplete="address-level2" placeholder="Girona" className={CAMPO_FILA} onChange={e => { setCiudad(e.target.value); cambia({ location: e.target.value.trim() }); }} /></Filita>
                    <Filita que="Qué haces" sinCampo><div role="radiogroup" aria-label="Qué haces" className="ajustes-hace">{MODOS.map(m => <button key={m.modo} type="button" role="radio" aria-checked={m.modo === modo} onClick={() => void cambiaModo(m.modo)}>{m.dice}{m.modo === modo && <Redondel />}</button>)}</div></Filita>
                </Filitas></div>
                <p className={`mt-3 max-w-[38em] text-[16px] leading-snug ${corto ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>{corto ? 'Falta tu nombre: sin él no se guarda.' : cara === 'sala' ? 'Con este nombre sales en el muro y en los mensajes.' : <>Con este nombre escribes y comentas. El que sale en el muro es el de <Link to="/panel" className="font-semibold text-foreground underline underline-offset-4">tu ficha</Link>.</>}</p>

                <h2 className="ajustes-de">Para entrar</h2>
                <Filitas>
                    <Filita que="Correo" sinCampo><div className="flex flex-wrap items-center gap-x-5 py-[6px]"><p className="min-h-[44px] py-[10px] text-[17px] leading-snug text-foreground [overflow-wrap:anywhere]">{correo.slice(0, arroba)}<wbr />{correo.slice(arroba)}</p>{!user.emailVerified && <button type="button" onClick={() => void confirma()} className={ENLACE}>Confirmarlo</button>}</div></Filita>
                    <Filita que="Contraseña" sinCampo>{con === 'clave' ? <span className="py-[6px]"><button type="button" onClick={() => void clave()} className={ENLACE}>Cambiarla</button></span> : <p className="py-4 text-[17px] leading-snug text-foreground">Entras con Google</p>}</Filita>
                </Filitas>

                <h2 className="ajustes-de">En la app</h2>
                <Filitas>
                    <Filita que="Aspecto" sinCampo><span className="justify-self-start py-[10px]"><SelectorTema isDark={isDark} claro={setLight} oscuro={setDark} /></span></Filita>
                    <AjusteMapa />
                </Filitas>

                <h2 className="ajustes-de">Lo tuyo</h2>
                <Filitas>
                    <Filita que="Tus datos" sinCampo><p className="pb-1.5 pt-4 text-[17px] leading-snug text-foreground">Tu ficha, lo colgado, canciones y fechas, en un fichero.<br /><button type="button" onClick={() => void descarga()} disabled={copiando} className={`${ENLACE} disabled:opacity-60`}>{copiando ? 'Juntándolo todo…' : 'Descargarlos'}</button></p></Filita>
                </Filitas>
                <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
                    <button type="button" onClick={() => void logout()} className={GRIS}>Cerrar sesión</button>
                    <button type="button" onClick={() => setBorrar(true)} className={`${ENLACE} !text-destructive`}>Borrar la cuenta</button>
                </div>
                <PieLegal className="mt-14" />
            </div>
            <BorrarCuenta cuenta={user} abierta={borrar} onCerrar={() => setBorrar(false)} alDescargar={() => void descarga()} />
        </div>
    );
}
