import { useCallback, useEffect, useRef, useState } from 'react';
import type { User as Cuenta } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { QueHaces, RellenarPase } from '../../components/entrar/Rellenar';
import { INICIO } from '../../components/layout/destinos';
import { Titular } from '../../components/muro/Descolgado';
import { AMARILLO, ENLACE, GRIS } from '../../components/ruta/piezas';
import { useAuth } from '../../context/AuthContext';
import { ponPase, tirarPase, useMiPase } from '../../hooks/useMiPase';
import { useTitulo } from '../../hooks/useTitulo';
import { esBanda, pasoDe, rolDe } from '../../lib/miPase';
import { guardarPase } from '../../services/altaService';

const espera = (ms: number) => new Promise<void>(ok => { window.setTimeout(ok, ms); });

/** El primer día. Quien viene de rellenar su pase no hace nada: se plastifica y entra. Quien ha
 *  entrado con Google sin pase se lo hace aquí */
export default function Onboarding() {
    const { user, userProfile, refreshProfile } = useAuth(), { search, state } = useLocation(), navigate = useNavigate();
    // Si llegó desde una acción (escribir, colgar…), al acabar vuelve a ella
    const de = (state as { from?: string } | null)?.from, from = de && de !== '/onboarding' ? de : undefined;
    const x = useMiPase(), paso = pasoDe('/onboarding', search, x), [saliendo, setSaliendo] = useState(false);
    useTitulo('Tu pase');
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
    if (paso === 'rol') return <><QueHaces alElegir={rol => { ponPase(rol === x.rol ? {} : { rol, que: [], web: null }); a('datos'); }} /><p className="mt-7 md:mt-12 md:text-center">{ahoraNo}</p></>;
    return <><RellenarPase boton="Colgarme el pase" pie="Lo puedes cambiar cuando quieras." alSeguir={() => ponPase({ listo: true })} /><p className="mt-3">{ahoraNo}</p></>;
}

/** El pase se plastifica mientras se guarda */
function Guardando({ cuenta, from }: { cuenta: Cuenta; from?: string }) {
    const { refreshProfile } = useAuth(), navigate = useNavigate(), x = useMiPase();
    const [como, setComo] = useState<'va' | 'ya' | 'mal'>('va'), empezado = useRef(false), hecho = useRef(false);
    const guarda = useCallback(async () => {
        const p = useMiPase.getState(), desde = Date.now();
        try {
            const { sinFoto } = await guardarPase(cuenta, p, true);
            await espera(Math.max(0, 1500 - (Date.now() - desde)));
            setComo('ya');
            navigator.vibrate?.(18);
            await espera(1400);
            hecho.current = true;
            await refreshProfile();
            if (sinFoto) toast('Tu foto no ha subido. La puedes poner en tu perfil.');
            navigate(from ?? rolDe(p.rol)?.destino ?? INICIO, { replace: true });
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
            <Titular>No se ha podido guardar.</Titular>
            <p className="mt-3 max-w-[38ch] text-[18px] leading-snug text-foreground/80 md:text-[20px]">Mira la conexión y prueba otra vez. Lo que has puesto sigue aquí.</p>
            <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => { setComo('va'); void guarda(); }} className={AMARILLO}>Probar otra vez</button>
                <button type="button" onClick={() => ponPase({ listo: false })} className={GRIS}>Cambiar algo</button>
            </div>
        </div>
    );
    return (
        <div aria-live="polite">
            <Titular>{como === 'va' ? 'Plastificando tu pase…' : `Listo, ${esBanda(x) ? x.nombre.trim() : x.nombre.trim().split(/\s+/)[0]}.`}</Titular>
            <p className="mt-3 flex items-center gap-3 text-[18px] leading-snug text-foreground/80 md:text-[20px]">{como === 'va' ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Un segundo.</> : esBanda(x) ? 'Ya estáis dentro.' : 'Ya estás dentro.'}</p>
        </div>
    );
}
