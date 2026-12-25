import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { duracionDe, textoDuracion, tonoMostrado } from '../../lib/biblioteca';
import type { Cancion, Repertorio } from '../../types/cancionero';
import { tonoDe } from '../cancionero/utilidades';
import { Parte } from '../ficha/Marco';
import { Eleccion } from '../ui/campos';
import { ENLACE, GRIS } from '../ui/estilos';

const CABEN = 6;

/** Qué se toca: los temas con su tono y lo que dura */
export function ElSet({ sets, canciones, ponerSet }: { sets: { r: Repertorio; hora: string }[]; canciones: Cancion[]; /** A dónde se va para elegirlo */ ponerSet: string }) {
    const [cual, setCual] = useState(0), set = sets[Math.min(cual, sets.length - 1)]?.r;
    const temas = useMemo(() => {
        const porId = new Map(canciones.map(c => [c.id, c]));
        return (set?.canciones ?? []).map(id => porId.get(id)).filter((c): c is Cancion => !!c);
    }, [set, canciones]);
    if (!set) return (
        <Parte titulo="Qué tocáis">
            <p className="mt-2 text-[16px] leading-snug text-muted-foreground md:text-[17px]">Elige un repertorio y lo tienes aquí con sus tonos y lo que dura, también sin cobertura.</p>
            <Link to={ponerSet} className={`${GRIS} mt-4`}>Elegir un repertorio</Link>
        </Parte>
    );
    const { segundos, estimada } = duracionDe(temas);
    return (
        <Parte titulo="Qué tocáis" dato={temas.length ? `${temas.length} ${temas.length === 1 ? 'tema' : 'temas'} · ${estimada ? 'unos ' : ''}${textoDuracion(segundos)}` : undefined}>
            {sets.length > 1 && <div role="group" aria-label="Los sets" className="mt-3 flex flex-wrap gap-2">{sets.map((s, i) => <Eleccion key={s.r.id} puesta={i === cual} onClick={() => setCual(i)}>{s.hora || `Set ${i + 1}`}</Eleccion>)}</div>}
            {temas.length > 0 ? (
                <ol className="mt-2 divide-y divide-hairline">
                    {temas.slice(0, CABEN).map((c, i) => (
                        <li key={`${c.id}${i}`}>
                            <Link to={`/cancionero/${c.id}?repertorio=${set.id}`} className="group flex min-h-[52px] items-center gap-3 text-[17px]">
                                <span className="w-7 shrink-0 tabular-nums text-muted-foreground">{i + 1}</span>
                                <span className="min-w-0 flex-1 truncate font-medium text-foreground decoration-2 underline-offset-4 group-hover:underline">{c.titulo}</span>
                                <span className="shrink-0 font-semibold tabular-nums text-foreground/70">{tonoMostrado(c, tonoDe(c)) ?? ''}</span>
                            </Link>
                        </li>
                    ))}
                </ol>
            ) : <p className="mt-2 text-[16px] text-muted-foreground md:text-[17px]">«{set.nombre}» está vacío.</p>}
            <Link to={`/cancionero/repertorio/${set.id}`} className={`${ENLACE} mt-1`}>{temas.length > CABEN ? `Ver los ${temas.length} temas` : temas.length ? 'Abrir el repertorio' : 'Añadir canciones'}</Link>
        </Parte>
    );
}
