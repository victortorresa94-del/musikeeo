import { useCallback, useEffect, useRef, useState } from 'react';
import { sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTitulo } from '../../hooks/useTitulo';
import { auth } from '../../lib/firebase';
import { subirFotos, type Foto } from '../../lib/fotos';
import { errorDe } from '../../lib/miPase';
import type { UserMode } from '../../types';
import { descargarMisDatos, entraCon } from '../../services/cuentaService';
import { userService } from '../../services/userService';
import { AjustesAvisos } from '../../components/avisos/AjustesAvisos';
import { PonerFoto } from '../../components/colgar/Extras';
import { Cabecera } from '../../components/layout/Cabecera';
import { Icono } from '../../components/layout/iconos';
import { PieLegal } from '../../components/layout/PieLegal';
import { SelectorTema } from '../../components/layout/MenuCuenta';
import { AjusteMapa } from '../../components/mapa/AjusteMapa';
import { BorrarCuenta } from '../../components/perfil/BorrarCuenta';
import { Avatar } from '../../components/ui/Avatar';
import { Bloque, Campo, Eleccion } from '../../components/ui/campos';
import { ENLACE, ENTRADA } from '../../components/ui/estilos';
import { FilaBoton, FilaCon, Filitas } from '../../components/ui/filitas';
import { cn } from '../../lib/utils';

const MODOS: { modo: UserMode; dice: string }[] = [{ modo: 'musician', dice: 'Toco' }, { modo: 'provider', dice: 'Sonido, luces o equipo' }, { modo: 'organizer', dice: 'Programo música' }];
type Guardado = '' | 'Guardando…' | 'Guardado' | 'mal';

const CORTO = 'pulsable h-10 shrink-0 rounded-full bg-background px-4 text-[15px] font-semibold text-foreground';

/** Los ajustes: tus datos, cómo entras y lo de la app. Se guardan solos */
export default function Ajustes() {
    const { user, userProfile, logout, refreshProfile } = useAuth(), { isDark, setLight, setDark } = useTheme(), uid = user?.uid;
    const modo = userProfile?.primaryMode || 'musician';
    const [nombre, setNombre] = useState(userProfile?.displayName || user?.displayName || ''), [ciudad, setCiudad] = useState(userProfile?.location ?? '');
    const [foto, setFoto] = useState(''), [estado, setEstado] = useState<Guardado>(''), [borrar, setBorrar] = useState(false), [copiando, setCopiando] = useState(false);
    useTitulo('Ajustes');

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
    const con = entraCon(user), corto = nombre.trim().length < 2, correo = user.email ?? '', cara = foto || userProfile?.photoURL || user.photoURL || undefined;
    const desde = userProfile?.createdAt ? new Date(userProfile.createdAt).getFullYear() : 0;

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
        <div className="lado pb-10 md:pb-16">
            <div className="mx-auto max-w-[620px]">
                <Cabecera titulo="Ajustes" atras="/profile" alLado={
                    <p role="status" className={cn('shrink-0 text-right text-[15px]', estado === 'mal' ? 'font-semibold text-destructive' : 'text-muted-foreground')}>{estado === 'mal' ? <button type="button" onClick={() => void guarda()} className="min-h-[44px] underline underline-offset-4">No se ha guardado. Probar otra vez</button> : estado}</p>
                } />

                <div className="mt-6 flex items-center gap-5 md:mt-8">
                    <PonerFoto alElegir={([f]) => void ponFoto(f)} className="pulsable relative shrink-0 rounded-full">
                        <span className="sr-only">{cara ? 'Cambiar la foto' : 'Poner tu foto'}</span>
                        <Avatar src={cara} name={nombre.trim() || 'Tú'} className="h-[84px] w-[84px] text-[34px]" />
                        <span aria-hidden className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-background ring-[3px] ring-background"><Icono n="mas" className="h-[18px] w-[18px]" /></span>
                    </PonerFoto>
                    <div className="min-w-0">
                        <p className="line-clamp-2 text-[21px] font-bold leading-tight tracking-[-0.02em] text-foreground [overflow-wrap:anywhere]">{nombre.trim() || 'Sin nombre'}</p>
                        <p className="mt-1 text-[15px] text-muted-foreground">{desde ? `En Musikeeo desde ${desde}` : correo}</p>
                    </div>
                </div>

                <div className="mt-7 space-y-6">
                    <Campo que="Nombre" nota={corto ? <span className="font-semibold text-destructive">Falta tu nombre: sin él no se guarda.</span> : modo === 'organizer' ? 'Con este nombre publicas y escribes.' : <>Con este nombre escribes y comentas. El de tu ficha se cambia en <Link to="/panel" className="font-semibold text-foreground underline underline-offset-4">tu perfil</Link>.</>}>
                        <input value={nombre} maxLength={80} autoComplete="name" aria-invalid={corto} placeholder="Tu nombre" className={ENTRADA} onChange={e => { setNombre(e.target.value); if (e.target.value.trim().length >= 2) cambia({ displayName: e.target.value.trim() }); }} />
                    </Campo>
                    <Campo que="Ciudad"><input value={ciudad} maxLength={60} autoComplete="address-level2" placeholder="Girona" className={ENTRADA} onChange={e => { setCiudad(e.target.value); cambia({ location: e.target.value.trim() }); }} /></Campo>
                    <Bloque que="Qué haces"><div className="flex flex-wrap gap-2">{MODOS.map(m => <Eleccion key={m.modo} puesta={m.modo === modo} onClick={() => void cambiaModo(m.modo)}>{m.dice}</Eleccion>)}</div></Bloque>
                </div>

                <Filitas titulo="Tu cuenta" className="mt-11">
                    <FilaCon nombre="Correo" nota={<span className="[overflow-wrap:anywhere]">{correo}</span>}>{!user.emailVerified && <button type="button" onClick={() => void confirma()} className={CORTO}>Confirmar</button>}</FilaCon>
                    <FilaCon nombre="Contraseña" nota={con === 'clave' ? 'Te mandamos un enlace para cambiarla' : 'Entras con Google'}>{con === 'clave' && <button type="button" onClick={() => void clave()} className={CORTO}>Cambiar</button>}</FilaCon>
                </Filitas>

                <AjustesAvisos className="mt-9" />

                <Filitas titulo="La app" className="mt-9">
                    <FilaCon nombre="Aspecto"><SelectorTema isDark={isDark} claro={setLight} oscuro={setDark} /></FilaCon>
                    <AjusteMapa />
                </Filitas>

                <Filitas titulo="Tus datos" className="mt-9">
                    <FilaBoton nombre={copiando ? 'Juntándolo todo…' : 'Descargar mis datos'} nota="Tu ficha, lo publicado, canciones y fechas" onClick={() => void descarga()} ocupado={copiando} />
                    <FilaBoton nombre="Cerrar sesión" onClick={() => void logout()} />
                </Filitas>
                <button type="button" onClick={() => setBorrar(true)} className={`${ENLACE} mt-4 !text-destructive`}>Borrar la cuenta</button>
                <PieLegal className="mt-12" />
            </div>
            <BorrarCuenta cuenta={user} abierta={borrar} onCerrar={() => setBorrar(false)} alDescargar={() => void descarga()} />
        </div>
    );
}
