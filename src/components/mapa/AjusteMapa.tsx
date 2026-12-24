import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { horaCorta } from '../../lib/mapa';
import { useMiPuntoMapa } from '../../hooks/useMiPuntoMapa';
import { Filita } from '../colgar/Extras';
import { ENLACE } from '../ruta/piezas';
import { HojaAparecer, TEXTO_PRIVACIDAD } from './HojaAparecer';

/** «Músicos cerca» en los ajustes: el mismo interruptor que en el mapa. Encenderlo abre la hoja (zona,
 *  «Estoy aquí ahora» y los 18 años); apagarlo te quita al momento */
export function AjusteMapa() {
    const mio = useMiPuntoMapa();
    const navigate = useNavigate();
    const [hoja, setHoja] = useState(false);
    const p = mio.punto;
    const encendido = !!p;

    const cambiar = async () => {
        if (mio.cargando || mio.guardando) return;
        if (!encendido) { setHoja(true); return; }
        try { await mio.quitar(); toast.success('Ya no sales en el mapa'); }
        catch { toast.error('No se ha podido quitar. Revisa la conexión.'); }
    };

    const estado = !p ? 'No sales en el mapa.'
        : p.ahora && p.caduca ? `Estás aquí ahora, hasta las ${horaCorta(p.caduca)}.`
            : `Sales en ${p.zona || 'tu zona'} (zona aproximada).`;

    return (
        <Filita que="Músicos cerca" sinCampo>
            <div className="py-2.5">
                <div className="flex min-h-[36px] items-center gap-4">
                    <p className="min-w-0 flex-1 text-[17px] leading-snug text-foreground" data-testid="estado-ajuste-mapa">{mio.cargando ? 'Mirando…' : estado}</p>
                    <button type="button" role="switch" aria-checked={encendido} aria-label="Salir en el mapa de músicos cerca" onClick={() => void cambiar()} disabled={mio.cargando || mio.guardando} className="interruptor"><span /></button>
                </div>
                <p className="mt-1 max-w-[34em] text-[15px] leading-snug text-muted-foreground">{TEXTO_PRIVACIDAD} Solo para mayores de 18 años.</p>
                {encendido && <p className="flex flex-wrap gap-x-6"><Link to="/mapa" className={ENLACE}>Ver el mapa</Link><button type="button" onClick={() => setHoja(true)} className={ENLACE}>Cambiar la zona</button></p>}
            </div>
            <HojaAparecer abierta={hoja} onCerrar={() => setHoja(false)} mio={mio} onElegirEnMapa={() => navigate('/mapa?elegir=zona')} />
        </Filita>
    );
}
