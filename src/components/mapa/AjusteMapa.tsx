import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { horaCorta } from '../../lib/mapa';
import { useMiPuntoMapa } from '../../hooks/useMiPuntoMapa';
import { Interruptor } from '../ui/campos';
import { ENLACE } from '../ui/estilos';
import { FilaCon } from '../ui/filitas';
import { HojaAparecer, TEXTO_PRIVACIDAD } from './HojaAparecer';

/** «En el mapa» en los ajustes: el mismo interruptor que en el mapa. Encenderlo abre la hoja (zona,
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
        <div>
            <FilaCon nombre="Salir en el mapa" nota={<><span data-testid="estado-ajuste-mapa" className="block">{mio.cargando ? 'Mirando…' : estado}</span><span className="mt-1 block">{TEXTO_PRIVACIDAD} Solo para mayores de 18 años.</span></>}>
                <Interruptor puesto={encendido} etiqueta="Salir en el mapa" ocupado={mio.cargando || mio.guardando} onClick={() => void cambiar()} />
            </FilaCon>
            {encendido && <p className="flex flex-wrap gap-x-6 px-4 pb-2 md:px-5"><Link to="/mapa" className={ENLACE}>Ver el mapa</Link><button type="button" onClick={() => setHoja(true)} className={ENLACE}>Cambiar la zona</button></p>}
            <HojaAparecer abierta={hoja} onCerrar={() => setHoja(false)} mio={mio} onElegirEnMapa={() => navigate('/mapa?elegir=zona')} />
        </div>
    );
}
