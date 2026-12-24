import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCancionero } from '../../hooks/useCancionero';
import { useHoy } from '../../hooks/useRuta';
import { enlaceGrupo, paquete } from '../../lib/compartir';
import { diasHasta } from '../../lib/portada';
import { fechaLarga } from '../../lib/propuesta';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { AMARILLO } from '../ruta/piezas';
import type { Adjunto } from './Charla';

/** Pasarle un set: tus repertorios, primero los que vienen. Va con los acordes y sin la letra */
export function ElegirSet({ abierta, onCerrar, alElegir }: { abierta: boolean; onCerrar: () => void; alElegir: (a: Adjunto) => void }) {
    const { repertorios, canciones } = useCancionero(), hoy = useHoy();
    const sets = useMemo(() => {
        const hay = repertorios.filter(r => r.canciones.length), falta = (f: string) => { const n = f ? diasHasta(hoy, f) : -999; return n >= 0 ? n : 1000 - n; };
        return hay.sort((a, b) => falta(a.fecha) - falta(b.fecha));
    }, [repertorios, hoy]);
    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} titulo="Pasarle un set" izquierda={<BotonHoja onClick={onCerrar}>Cancelar</BotonHoja>}>
            {sets.length ? (
                <ul className="px-2.5 pb-4">
                    {sets.map(r => (
                        <li key={r.id}>
                            <button type="button" onClick={() => alElegir({ nombre: r.nombre, temas: r.canciones.length, url: enlaceGrupo(paquete(r, canciones, false)) })} className="flex min-h-[60px] w-full items-center justify-between gap-4 rounded-[14px] px-3 py-2.5 text-left hover:bg-fill active:bg-fill">
                                <span className="min-w-0"><span className="block truncate text-[17px] font-semibold text-foreground">{r.nombre}</span><span className="block text-[15px] text-muted-foreground">{[`${r.canciones.length} ${r.canciones.length === 1 ? 'tema' : 'temas'}`, r.fecha && fechaLarga(r.fecha).replace(',', '')].filter(Boolean).join(', ')}</span></span>
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="px-6 pb-7 pt-3">
                    <p className="text-[18px] leading-snug text-foreground">Aún no tienes ningún set. Haz uno con tus canciones y se lo pasas con los acordes, en su tono.</p>
                    <Link to="/cancionero?ver=repertorios" className={`${AMARILLO} mt-5`}>Hacer un set</Link>
                </div>
            )}
        </Hoja>
    );
}
