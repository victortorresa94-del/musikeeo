import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { faltaDe } from '../../config/faltas';
import { aDonde, diasDe, FRASE_VACIA } from '../../lib/frase';
import { duenioDe, mensajeDe } from '../../lib/oferta';
import type { Turno } from '../../lib/rodrigo';
import { mayuscula } from '../../lib/texto';
import { sobreFecha } from '../../lib/trato';
import { cn } from '../../lib/utils';
import { traer, traida } from '../../services/rodrigoService';
import { HojaPreguntar } from '../escenario/HojaPreguntar';
import { TarjetaPieza } from '../tarjetas/TarjetaPieza';
import { AMARILLO, GRIS } from '../ui/estilos';

const CUANTOS = ['', '', 'los dos', 'los tres', 'los cuatro'];

/** Lo que ha encontrado: cada cosa en su tarjeta y, debajo, por qué te la enseña */
export function Hallados({ t, uid, hoy, preguntando, alPreguntar, className }: { t: Turno; uid: string | null; hoy: Date; preguntando: boolean; alPreguntar: (si: boolean) => void; className?: string }) {
    const navigate = useNavigate(), [, otra] = useState(0), [fuera, setFuera] = useState<string[]>([]);
    // Tras recargar la página, lo encontrado se vuelve a leer: lo que ya no está, no sale
    useEffect(() => { let vivo = true; if (t.hallazgos?.some(h => traida(h.a) === undefined)) void traer(t.hallazgos, hoy).then(() => { if (vivo) otra(n => n + 1); }); return () => { vivo = false; }; }, [t.hallazgos, hoy]);
    const van = (t.hallazgos ?? []).flatMap(h => { const p = traida(h.a); return p && duenioDe(p) !== uid ? [{ p, porque: h.porque }] : []; });
    const gente = van.flatMap(({ p }) => p.tipo === 'gente' ? [p.g] : []), elegidos = gente.filter(g => !fuera.includes(g.uid)), f = t.frase ?? FRASE_VACIA, que = faltaDe(f.falta);
    if (!van.length) return null;
    const un = diasDe(f.cuando, hoy);
    return (
        <div className={className}>
            <div className="-mx-4 grid snap-x snap-mandatory scroll-px-4 auto-cols-[44%] grid-flow-col gap-3.5 overflow-x-auto px-4 pb-1 hide-scrollbar md:mx-0 md:auto-cols-[calc((100%-60px)/4)] md:scroll-px-0 md:gap-5 md:px-0 [&>*]:min-w-0 [&>*]:snap-start">
                {van.map(({ p, porque }, i) => (
                    <div key={p.clave}>
                        <TarjetaPieza p={p} uid={uid} prioridad={i < 3} elegida={p.tipo === 'gente' ? !fuera.includes(p.g.uid) : undefined} alElegir={g => setFuera(x => x.includes(g.uid) ? x.filter(u => u !== g.uid) : [...x, g.uid])} />
                        {porque && <p className="mt-2 rounded-[14px] bg-fill px-3 py-2 text-[15px] leading-snug text-foreground">{porque}</p>}
                    </div>
                ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2.5">
                {gente.length > 0 && (
                    <button type="button" disabled={!elegidos.length} onClick={() => alPreguntar(true)} className={cn(elegidos.length ? AMARILLO : GRIS, 'h-12 px-6 text-[16px]')}>
                        {!elegidos.length ? 'Marca a quién' : elegidos.length === 1 ? `Preguntar a ${elegidos[0].nombre.length > 18 ? elegidos[0].nombre.split(' ')[0] : elegidos[0].nombre}` : `Preguntar a ${CUANTOS[elegidos.length] ?? 'todos'}`}
                    </button>
                )}
                {f.falta && <Link to={aDonde({ ...f, q: '' })} className={cn(GRIS, 'h-12 px-6 text-[16px]')}>Ver más</Link>}
            </div>
            <HojaPreguntar gente={preguntando ? elegidos : null} texto={mensajeDe(f, hoy)} sobre={sobreFecha({ titulo: mayuscula((que?.nombre ?? 'Un bolo').replace(/^(un|una) /, '')), fecha: un.length === 1 ? un[0] : undefined, sitio: f.donde })}
                onCerrar={() => alPreguntar(false)} alPreguntar={() => { alPreguntar(false); navigate('/messages'); }} />
        </div>
    );
}
