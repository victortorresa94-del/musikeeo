import { Link } from 'react-router-dom';
import { esNota } from '../../lib/oferta';
import { pasar } from '../../lib/pasar';
import { visto } from '../../lib/vistos';
import { contestar, titularDe } from '../detalle-bolo/ficha';
import { AMARILLO, ENLACE } from '../ui/estilos';
import { Cartel } from './Cartel';
import { Anuncio, Nota } from './Piezas';

export interface RecienColgado { tipo: 'bolo' | 'anuncio'; id: string }

/** Lo que acabas de colgar, lo primero del muro: el papel vuela hasta aquí (lib/descolgar) y al lado
 *  pone qué pasa ahora */
export function Recien({ tipo, id, hoy }: RecienColgado & { hoy: Date }) {
    const e = tipo === 'bolo' ? visto('bolo', id) : undefined, l = tipo === 'anuncio' ? visto('anuncio', id) : undefined;
    if (!e && !l) return null;
    const ruta = e ? `/eventos/${id}` : `/market/${id}`;
    return (
        <section aria-label="Lo que acabas de colgar" className="recien">
            {e ? esNota(e) ? <Nota e={e} /> : <Cartel e={e} /> : <Anuncio l={l!} />}
            <div className="max-md:text-center">
                <h2 className="font-mano text-[40px] leading-[0.95] text-foreground md:text-[58px]">Ya está colgado.</h2>
                <p className="mt-3 max-w-[34ch] text-[18px] leading-snug text-foreground/80 text-balance md:mt-4 md:text-[20px]">{l ? 'A quien le interese te escribe por Mensajes.' : `Quien ${contestar(e!).cosa ? 'lo tenga' : 'se apunte'} te sale en tu ${e!.sinDia ? 'perfil' : 'ruta'}. Mientras tanto, pregunta tú a quien ${contestar(e!).cosa ? 'pueda dejártelo' : 'te guste'}.`}</p>
                <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2 max-md:justify-center">
                    <button type="button" onClick={() => void pasar({ titulo: e?.title ?? l!.title, texto: e ? titularDe(e, { hoy }) : undefined, ruta })} className={AMARILLO}>Pasarlo a tu gente</button>
                    <Link to={ruta} className={ENLACE}>Verlo entero</Link>
                </div>
            </div>
        </section>
    );
}
