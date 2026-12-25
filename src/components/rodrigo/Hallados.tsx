import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { faltaDe } from '../../config/faltas';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { aMuro, diasDe, FRASE_VACIA } from '../../lib/frase';
import { duenioDe, mensajeDe, type Hueco, type Persona, type Pieza } from '../../lib/muro';
import type { Turno } from '../../lib/rodrigo';
import { mayuscula } from '../../lib/texto';
import { sobreFecha } from '../../lib/trato';
import { cn } from '../../lib/utils';
import { traer, traida } from '../../services/rodrigoService';
import { HojaPreguntar } from '../escenario/HojaPreguntar';
import { PiezaMuro, type Acciones } from '../muro/Piezas';
import { AMARILLO, ENLACE, GRIS } from '../ruta/piezas';

const COLGAR_EN: Record<Hueco, string> = { bolo: '/publicar', grupo: '/publicar?para=grupo', equipo: '/market/create' };
const CUANTOS = ['', '', 'los dos', 'los tres', 'los cuatro'];

/** Lo que ha encontrado, colgado: cada cosa como es en el muro y, debajo, por qué te la enseña */
export function Hallados({ t, uid, hoy, enTira, nuevo, preguntando, alPreguntar, className }: {
    t: Turno; uid: string | null; hoy: Date;
    /** Dentro de la conversación, en el móvil: una fila que se desliza */
    enTira?: boolean; nuevo?: boolean;
    preguntando: boolean; alPreguntar: (si: boolean) => void; className?: string;
}) {
    const navigate = useNavigate(), postulaciones = useMisPostulaciones(), [, otra] = useState(0), [fuera, setFuera] = useState<string[]>([]);
    // Tras recargar la página, lo encontrado se vuelve a leer: lo que ya no está, no sale
    useEffect(() => { let vivo = true; if (t.hallazgos?.some(h => traida(h.a) === undefined)) void traer(t.hallazgos, hoy).then(() => { if (vivo) otra(n => n + 1); }); return () => { vivo = false; }; }, [t.hallazgos, hoy]);
    const van = (t.hallazgos ?? []).flatMap(h => { const p = traida(h.a); return p && duenioDe(p) !== uid ? [{ p, porque: h.porque }] : []; });
    const gente = van.flatMap(({ p }) => p.tipo === 'gente' ? [p.g] : []), elegidos = gente.filter(g => !fuera.includes(g.uid)), f = t.frase ?? FRASE_VACIA, que = faltaDe(f.falta);
    const acciones = useMemo<Acciones>(() => {
        const ir = (p: Pieza) => { if (p.tipo === 'gente') navigate(p.g.a); };
        return { ver: ir, abrir: () => { /* el enlace ya lleva */ }, gustar: () => { /* aquí no hay corazón */ }, elegir: (g: Persona) => setFuera(x => x.includes(g.uid) ? x.filter(u => u !== g.uid) : [...x, g.uid]), apuntarme: e => navigate(`/eventos/${e.id}?apuntarme=1`) };
    }, [navigate]);
    if (!van.length) return null;
    const un = diasDe(f.cuando, hoy);
    return (
        <div className={className}>
            <div className={cn('hallados', enTira && 'es-tira')}>
                {van.map(({ p, porque }, i) => (
                    <div key={p.clave} className={cn('hallado', nuevo && 'es-nuevo')} style={{ '--orden': i, '--de': `${i % 2 ? -4 : 5}deg` } as CSSProperties}>
                        <PiezaMuro p={p} acciones={acciones} frase={f} hoy={hoy} colgarEn={COLGAR_EN} prioridad={i < 3} elegida={p.tipo === 'gente' ? !fuera.includes(p.g.uid) : undefined}
                            estado={p.tipo === 'bolo' || p.tipo === 'nota' ? postulaciones?.get(p.e.id) : undefined} />
                        {porque && <p className="porque">{porque}</p>}
                    </div>
                ))}
            </div>
            <div className={cn('flex flex-wrap items-center gap-x-7 gap-y-1', enTira ? 'mt-1' : 'mt-8')}>
                {gente.length > 0 && (
                    <button type="button" disabled={!elegidos.length} onClick={() => alPreguntar(true)} className={cn(elegidos.length ? AMARILLO : GRIS, enTira && '!h-[48px] !px-6')}>
                        {!elegidos.length ? 'Marca a quién' : elegidos.length === 1 ? `Preguntar a ${elegidos[0].nombre.length > 18 ? elegidos[0].nombre.split(' ')[0] : elegidos[0].nombre}` : `Preguntar a ${CUANTOS[elegidos.length] ?? 'todos'}`}
                    </button>
                )}
                {f.falta && <Link to={aMuro({ ...f, q: '' })} className={ENLACE}>{que?.tipo === 'gente' || que?.tipo === 'bolo' ? 'Ver más en el muro' : 'Verlo en el muro'}</Link>}
            </div>
            <HojaPreguntar gente={preguntando ? elegidos : null} texto={mensajeDe(f, hoy)} sobre={sobreFecha({ titulo: mayuscula((que?.nombre ?? 'Un bolo').replace(/^(un|una) /, '')), fecha: un.length === 1 ? un[0] : undefined, sitio: f.donde })}
                onCerrar={() => alPreguntar(false)} alPreguntar={() => { alPreguntar(false); navigate('/messages'); }} />
        </div>
    );
}
