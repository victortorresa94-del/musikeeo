import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import type { MiPuntoMapa } from '../../hooks/useMiPuntoMapa';
import { barrioDe, horaCorta, lineaDe, type PuntoMapa } from '../../lib/mapa';
import { FalloUbicacion, pedirUbicacion } from '../../lib/ubicacion';
import { cn } from '../../lib/utils';
import { mapaLocal, mapaService, type Ficha } from '../../services/mapaService';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { Redondel } from '../muro/Redondel';
import { AMARILLO, ENLACE } from '../ruta/piezas';
import { FotoVecino } from './Vecino';
import '../../muro.css';
import './mapa.css';

export const TEXTO_PRIVACIDAD = 'Sales en una zona de medio kilómetro, nunca en tu calle, y te quitas cuando quieras.';

/** «Tengo 18 años o más», con su tic a rotulador */
export const CasillaMayor = ({ puesta, alPoner }: { puesta: boolean; alPoner: (si: boolean) => void }) => (
    <label className="acepto items-center !text-[16px] !text-current">
        <input type="checkbox" checked={puesta} onChange={e => alPoner(e.target.checked)} />
        <span aria-hidden className="casilla"><svg viewBox="0 0 36 36"><path pathLength={1} d="M7 19.500 14.500 27.500 31 6.500" /></svg></span>
        <span>Tengo 18 años o más</span>
    </label>
);

type Donde = 'ahora' | 'barrio' | 'mapa';
const DONDE: [Donde, string, string][] = [
    ['barrio', 'En mi barrio', 'Se mira dónde estás una vez y ahí te quedas.'],
    ['ahora', 'Donde estoy ahora', 'Para cuando estás de bolo. Se quita solo a las cuatro horas.'],
    ['mapa', 'En otro sitio', 'Mueves el mapa y lo eliges tú.'],
];

/** Ponerme en el mapa, o cambiar cómo salgo. Nadie sale sin pedirlo, y solo con la casilla de los 18 años */
export function HojaAparecer({ abierta, onCerrar, ...resto }: {
    abierta: boolean;
    onCerrar: () => void;
    mio: MiPuntoMapa;
    /** Elegir la zona moviendo el mapa (en el mapa, o abriendo /mapa desde los ajustes) */
    onElegirEnMapa: () => void;
    /** Después de aparecer, moverse o volver a la zona: el mapa se centra ahí */
    onHecho?: (p: PuntoMapa | null) => void;
}) {
    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} titulo={resto.mio.punto ? 'Cómo sales' : 'Ponerme en el mapa'} izquierda={<BotonHoja onClick={onCerrar}>Cancelar</BotonHoja>}>
            {abierta && <Como onCerrar={onCerrar} {...resto} />}
        </Hoja>
    );
}

function Como({ onCerrar, mio, onElegirEnMapa, onHecho }: { onCerrar: () => void; mio: MiPuntoMapa; onElegirEnMapa: () => void; onHecho?: (p: PuntoMapa | null) => void }) {
    const { user, userProfile } = useAuth(), uid = user?.uid, { punto } = mio;
    const [donde, setDonde] = useState<Donde>(punto?.ahora ? 'ahora' : 'barrio');
    const [mayor, setMayor] = useState(() => !!uid && mapaLocal.mayorDeEdad(uid));
    const [ficha, setFicha] = useState<Ficha | null>(null), [error, setError] = useState(''), [mirando, setMirando] = useState(false);
    // Cómo te van a ver
    useEffect(() => {
        if (!uid) return;
        let vivo = true;
        mapaService.fichaDePerfil(uid, userProfile, user?.photoURL).then(f => { if (vivo) setFicha(f); }).catch(() => { /* se ve lo que ya había */ });
        return () => { vivo = false; };
    }, [uid, userProfile, user?.photoURL]);
    const quien = ficha ?? punto, dice = donde === 'mapa' ? 'Elegir en el mapa' : !punto ? 'Ponerme en el mapa' : donde === 'ahora' && punto.ahora ? 'Seguir aquí cuatro horas más' : 'Salir aquí';

    const pon = async () => {
        if (!uid || mirando || (!punto && !mayor)) return;
        mapaLocal.confirmarMayorDeEdad(uid);
        setError('');
        if (donde === 'mapa') { onCerrar(); onElegirEnMapa(); return; }
        setMirando(true);
        try {
            // «Ahora» es donde estás en este momento, no hace un rato
            const { lat, lng } = await pedirUbicacion({ vieja: donde === 'ahora' ? 0 : 60000 }), p = await mio.aparecer({ modo: donde === 'ahora' ? 'ahora' : 'zona', lat, lng });
            toast.success(p.ahora && p.caduca ? `Estás aquí hasta las ${horaCorta(p.caduca)}` : p.zona ? `Sales en ${barrioDe(p.zona)}` : 'Ya sales en el mapa');
            onCerrar();
            onHecho?.(p);
        } catch (e) {
            setError(e instanceof FalloUbicacion ? e.message : 'No se ha podido guardar. Revisa la conexión y prueba otra vez.');
            setMirando(false);
        }
    };
    const quita = async () => {
        try { await mio.quitar(); toast.success('Ya no sales en el mapa'); onCerrar(); }
        catch { setError('No se ha podido quitar. Revisa la conexión y prueba otra vez.'); }
    };

    return (
        <div className="px-5 pb-6 pt-1">
            <div className="flex min-h-[92px] items-center gap-5">
                {quien && <FotoVecino p={{ uid: uid ?? '', ...quien }} />}
                <p className="min-w-0 flex-1 text-[16px] leading-snug text-muted-foreground">{quien && <><b className="block truncate text-[19px] font-bold text-foreground">{quien.nombre}</b>{lineaDe(quien)}</>}</p>
            </div>
            <div role="radiogroup" aria-label="Dónde sales" className="mt-3 grid">
                {DONDE.map(([id, titulo, nota]) => (
                    <button key={id} type="button" role="radio" aria-checked={donde === id} onClick={() => setDonde(id)} className="rounded-[12px] py-2.5 text-left">
                        <span className="relative inline-block text-[19px] font-semibold leading-snug text-foreground">{titulo}{donde === id && <Redondel className="es-de-texto" />}</span>
                        <span className="mt-0.5 block text-[15px] leading-snug text-muted-foreground">{nota}</span>
                    </button>
                ))}
            </div>
            <p className="mt-3 text-[15px] leading-snug text-muted-foreground">{TEXTO_PRIVACIDAD} Tu posición exacta no sale de tu móvil. <Link to="/privacidad#mapa" className="font-semibold text-foreground underline decoration-foreground/25 decoration-2 underline-offset-4">Cómo se guarda</Link></p>
            {!punto && <CasillaMayor puesta={mayor} alPoner={setMayor} />}
            {error && <p role="alert" className="mt-3 text-[15px] font-medium text-destructive">{error}</p>}
            <button type="button" onClick={() => void pon()} disabled={mirando || mio.guardando || (!punto && !mayor)} aria-busy={mirando} className={cn(AMARILLO, 'mt-5 w-full disabled:opacity-45')}>{mirando ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Mirando dónde estás" /> : dice}</button>
            {punto && <p className="mt-2 text-center"><button type="button" onClick={() => void quita()} disabled={mio.guardando} className={`${ENLACE} !text-destructive`}>Quitarme del mapa</button></p>}
        </div>
    );
}
