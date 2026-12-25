import { useCallback, useEffect, useRef, useState } from 'react';
import type { User as Cuenta } from 'firebase/auth';
import { Check, Loader2 } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Presentarse, QueHaces } from '../../components/entrar/Rellenar';
import { INICIO } from '../../components/layout/destinos';
import { Avatar } from '../../components/ui/Avatar';
import { AMARILLO, ENLACE, GRIS, TITULO } from '../../components/ui/estilos';
import { useAuth } from '../../context/AuthContext';
import { ponPase, tirarPase, useMiPase } from '../../hooks/useMiPase';
import { useTitulo } from '../../hooks/useTitulo';
import { esBanda, pasoDe } from '../../lib/miPase';
import { enCorto } from '../../lib/texto';
import { guardarPase } from '../../services/altaService';

const espera = (ms: number) => new Promise<void>(ok => { window.setTimeout(ok, ms); });

/** El primer día. Quien ya se ha presentado al crear la cuenta no hace nada: se guarda y entra. Quien
 *  ha entrado con Google se presenta aquí */
export default function Onboarding() {
    const { user, userProfile, refreshProfile } = useAuth(), { search, state } = useLocation(), navigate = useNavigate();
    // Si llegó desde una acción (escribir, publicar…), al acabar vuelve a ella
    const de = (state as { from?: string } | null)?.from, from = de && de !== '/onboarding' ? de : undefined;
    const x = useMiPase(), paso = pasoDe('/onboarding', search, x), [saliendo, setSaliendo] = useState(false);
    useTitulo('Tu ficha');
    useEffect(() => { if (user?.displayName && !useMiPase.getState().nombre) ponPase({ nombre: user.displayName }); }, [user]);

    if (!user) return null;
    if (paso === 'listo') return <Guardando cuenta={user} from={from} />;
    if (userProfile?.onboardingCompleted) return <Navigate to={from ?? INICIO} replace />;

    const luego = async () => {
        setSaliendo(true);
        try { await guardarPase(user, x, false); await refreshProfile(); }
        catch (e) { console.error('El alta:', e); toast.error('No se ha podido guardar. Mira la conexión y prueba otra vez.'); setSaliendo(false); }
    };
    const ahoraNo = <button type="button" disabled={saliendo} onClick={() => void luego()} className={ENLACE}>{saliendo ? 'Entrando…' : 'Ahora no, ya lo haré'}</button>;
    const a = (p: string) => navigate({ pathname: '/onboarding', search: `?paso=${p}` }, { state });
    if (paso === 'rol') return <><QueHaces alElegir={rol => { ponPase(rol === x.rol ? {} : { rol, que: [], web: null }); a('datos'); }} /><p className="mt-6 text-center">{ahoraNo}</p></>;
    return <><Presentarse boton="Entrar en Musikeeo" alSeguir={() => ponPase({ listo: true })} /><p className="mt-3 text-center">{ahoraNo}</p></>;
}

/** Se guarda y se entra */
function Guardando({ cuenta, from }: { cuenta: Cuenta; from?: string }) {
    const { refreshProfile } = useAuth(), navigate = useNavigate(), x = useMiPase();
    const [como, setComo] = useState<'va' | 'ya' | 'mal'>('va'), empezado = useRef(false), hecho = useRef(false);
    const guarda = useCallback(async () => {
        const p = useMiPase.getState(), desde = Date.now();
        try {
            const { sinFoto } = await guardarPase(cuenta, p, true);
            await espera(Math.max(0, 700 - (Date.now() - desde)));
            setComo('ya');
            navigator.vibrate?.(18);
            await espera(900);
            hecho.current = true;
            await refreshProfile();
            if (sinFoto) toast('Tu foto no ha subido. La puedes poner en tu perfil.');
            navigate(from ?? INICIO, { replace: true });
        } catch (e) { console.error('El alta:', e); setComo('mal'); }
    }, [cuenta, from, navigate, refreshProfile]);
    useEffect(() => {
        if (empezado.current) return;
        empezado.current = true;
        queueMicrotask(() => void guarda());
    }, [guarda]);
    // El borrador se tira al irse, ya guardado: antes haría volver a la primera pantalla
    useEffect(() => () => { if (hecho.current) tirarPase(); }, []);

    if (como === 'mal') return (
        <div role="alert">
            <h1 className={TITULO}>No se ha podido guardar</h1>
            <p className="mt-2 text-[17px] leading-snug text-muted-foreground">Mira la conexión y prueba otra vez. Lo que has puesto sigue aquí.</p>
            <div className="mt-7 grid gap-3">
                <button type="button" onClick={() => { setComo('va'); void guarda(); }} className={AMARILLO}>Probar otra vez</button>
                <button type="button" onClick={() => ponPase({ listo: false })} className={GRIS}>Cambiar algo</button>
            </div>
        </div>
    );
    return (
        <div aria-live="polite" className="my-auto flex flex-col items-center py-10 text-center">
            <span className="relative">
                <Avatar src={x.foto?.url ?? cuenta.photoURL} name={x.nombre} className="h-[128px] w-[128px] text-[52px]" />
                <span aria-hidden className="absolute -bottom-1 -right-1 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-background">{como === 'va' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-6 w-6" strokeWidth={3} />}</span>
            </span>
            <h1 className={`${TITULO} mt-7`}>{como === 'va' ? 'Preparándolo todo' : `Listo, ${esBanda(x) || x.rol === 'sala' || x.rol === 'tienda' ? x.nombre.trim() : enCorto(x.nombre)}`}</h1>
            <p className="mt-2 text-[17px] leading-snug text-muted-foreground">{como === 'va' ? 'Un segundo.' : esBanda(x) ? 'Ya estáis dentro.' : 'Ya estás dentro.'}</p>
        </div>
    );
}
