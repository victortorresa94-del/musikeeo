import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import { useCancionero } from '../../hooks/useCancionero';
import { duracionDe, textoDuracion, tonoMostrado } from '../../lib/biblioteca';
import { FORMACIONES, fraseFalta, fraseListos, papelDe, queFalta, vocesDelSet } from '../../lib/escenario';
import { diasHasta } from '../../lib/portada';
import type { Fecha } from '../../lib/ruta';
import { ordenTareas, tareaEnContexto } from '../../lib/tareas';
import type { Cancion, Puesto, Repertorio } from '../../types/cancionero';
import { CompartirBolo } from '../cancionero/CompartirGrupo';
import { tonoDe } from '../cancionero/utilidades';
import { Tarima } from '../escenario/Tarima';
import { Columna } from './PanelFecha';
import { AMARILLO, ENLACE, GRIS, HorarioYSitio, Ir } from './piezas';

/** Una fecha tuya: a qué hora, qué tocáis, quién viene y qué queda por hacer */
export function Propia({ f, hoy, titular }: { f: Fecha; hoy: Date; titular: ReactNode }) {
    const navigate = useNavigate();
    const { repertorios, canciones, escenarios, crearBolo, ponerEscenario } = useCancionero();
    const [compartir, setCompartir] = useState(false);
    const puestos = escenarios.find(e => e.id === f.id)?.puestos ?? [];
    const sets = f.set ? [{ r: f.set, hora: f.hora }] : (f.bolo?.sets ?? []).flatMap(s => { const r = repertorios.find(x => x.id === s.repertorioId); return r ? [{ r, hora: s.hora ?? '' }] : []; });
    const falta = queFalta(puestos).length > 0, esHoy = diasHasta(hoy, f.dia) === 0;

    // Un repertorio con fecha todavía no tiene sitio ni horario: al apuntarlos pasa a ser un bolo
    const hacerBolo = () => {
        if (!f.set) return;
        const b = crearBolo({ titulo: f.titulo, fecha: f.dia, sets: [{ repertorioId: f.set.id, ...(f.hora ? { hora: f.hora } : {}) }] });
        if (puestos.length) ponerEscenario(`bolo_${b.id}`, puestos);
        navigate(`/cancionero/bolo/${b.id}`);
    };
    return (
        <div className="grid gap-x-12 xl:gap-x-16 gap-y-11 md:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1.12fr_1fr]">
            <section className="min-w-0">
                {titular}
                <div className="md:mt-7"><HorarioYSitio f={f} /></div>
                <p className="mt-2 flex flex-wrap gap-x-6">
                    {f.bolo
                        ? <><Ir a={`/cancionero/bolo/${f.bolo.id}`}>{f.lugar || f.hora ? 'Cambiar' : 'Apuntar sitio y horario'}</Ir><button type="button" onClick={() => setCompartir(true)} className={ENLACE}>Pasárselo a la banda</button></>
                        : <button type="button" onClick={hacerBolo} className={ENLACE}>Apuntar sitio y horario</button>}
                </p>
            </section>
            <ElSet className="max-md:order-3" sets={sets} canciones={canciones} f={f} principal={!falta && (esHoy || puestos.length > 0)} />
            <LaGente f={f} puestos={puestos} sets={sets.map(s => s.r)} canciones={canciones} />
            <PorHacer className="max-md:order-4" f={f} />
            {f.bolo && <CompartirBolo abierta={compartir} onCerrar={() => setCompartir(false)} bolo={f.bolo} />}
        </div>
    );
}

// ─── El set ──────────────────────────────────────────────────────────────────
const CABEN = 8;
function ElSet({ sets, canciones, f, principal, className }: { sets: { r: Repertorio; hora: string }[]; canciones: Cancion[]; f: Fecha; principal: boolean; className?: string }) {
    const [cual, setCual] = useState(0);
    const set = sets[Math.min(cual, sets.length - 1)]?.r;
    const temas = useMemo(() => {
        const porId = new Map(canciones.map(c => [c.id, c]));
        return (set?.canciones ?? []).map(id => porId.get(id)).filter((c): c is Cancion => !!c);
    }, [set, canciones]);
    if (!set) {
        return (
            <Columna titulo="El set" className={className}>
                <p className="text-[17px] leading-snug text-muted-foreground">Todavía no has puesto qué tocáis.</p>
                <p className="mt-1"><Ir a={f.bolo ? `/cancionero/bolo/${f.bolo.id}` : '/cancionero?ver=repertorios'}>Elegir un repertorio</Ir></p>
            </Columna>
        );
    }
    const { segundos, estimada } = duracionDe(temas);
    return (
        <Columna titulo="El set" dato={temas.length ? `${temas.length} ${temas.length === 1 ? 'tema' : 'temas'}, ${estimada ? 'unos ' : ''}${textoDuracion(segundos)}` : undefined} className={className}>
            {sets.length > 1 && (
                <div role="tablist" aria-label="Sets de esta fecha" className="-mt-1 mb-2 flex gap-5 overflow-x-auto scrollbar-hide">
                    {sets.map((s, i) => (
                        <button key={s.r.id} type="button" role="tab" aria-selected={i === cual} onClick={() => setCual(i)}
                            className={`shrink-0 min-h-[40px] text-[16px] border-b-2 ${i === cual ? 'border-primary font-semibold text-foreground' : 'border-transparent text-muted-foreground'}`}>
                            {s.hora || `Set ${i + 1}`}
                        </button>
                    ))}
                </div>
            )}
            <ol className="text-[17px] leading-snug">
                {temas.slice(0, CABEN).map((c, i) => (
                    <li key={`${c.id}${i}`}>
                        <Link to={`/cancionero/${c.id}?repertorio=${set.id}`} className="group flex min-h-[38px] items-center gap-3">
                            <span className="w-6 shrink-0 text-muted-foreground tabular-nums">{i + 1}</span>
                            <span className="min-w-0 flex-1 truncate text-foreground group-hover:underline underline-offset-4 decoration-2 decoration-foreground/25">{c.titulo}</span>
                            <span className="shrink-0 font-semibold tabular-nums text-foreground/70">{tonoMostrado(c, tonoDe(c)) ?? ''}</span>
                        </Link>
                    </li>
                ))}
            </ol>
            {!temas.length && <p className="text-[17px] leading-snug text-muted-foreground">«{set.nombre}» está vacío.</p>}
            <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
                {temas.length > 0 && <Link to={`/cancionero/repertorio/${set.id}/tocar`} className={principal ? AMARILLO : GRIS}>Tocar</Link>}
                <Ir a={`/cancionero/repertorio/${set.id}`}>{temas.length > CABEN ? `Ver los ${temas.length}` : temas.length ? 'Abrir el set' : 'Añadir canciones'}</Ir>
            </p>
        </Columna>
    );
}

// ─── La gente ────────────────────────────────────────────────────────────────
function LaGente({ f, puestos, sets, canciones }: { f: Fecha; puestos: Puesto[]; sets: Repertorio[]; canciones: Cancion[] }) {
    const { ponerEscenario } = useCancionero();
    const a = `/ruta/${f.id}`, faltan = queFalta(puestos);
    // Las voces ya las dice el repertorio («canta: Mafe»): no se vuelven a escribir
    const montar = (papeles: Puesto['papel'][]) => {
        const ids = new Set(sets.flatMap(s => s.canciones)), voces = vocesDelSet(canciones.filter(c => ids.has(c.id)));
        const cantan = papeles.includes('voz') && voces.length > 1 ? voces.slice(1).map((): 'voz' => 'voz') : [];
        let v = 0;
        ponerEscenario(f.id, [...papeles, ...cantan].map(papel => ({ papel, estado: 'listo', ...(papel === 'voz' && voces[v] ? { nombre: voces[v++] } : {}) })));
    };
    if (!puestos.length) {
        return (
            <Columna titulo="¿Quién toca?">
                <Tarima puestos={[]} mini className="-mt-6 max-w-[380px]" />
                <p className="mt-2 text-[17px] leading-snug text-muted-foreground">Elige la formación y toca a quien te falte.</p>
                <p className="mt-1.5 flex flex-wrap gap-x-5">
                    {FORMACIONES.map(x => <button key={x.id} type="button" onClick={() => montar(x.papeles)} className={ENLACE}>{x.nombre}</button>)}
                </p>
            </Columna>
        );
    }
    const uno = faltan[0] && papelDe(faltan[0].papel);
    return (
        <Columna titulo={fraseFalta(puestos)}>
            <Link to={a} aria-label="Abrir el escenario" className="block -mt-1 max-w-[440px]"><Tarima puestos={puestos} mini /></Link>
            <p className="mt-4 text-[17px] leading-snug text-muted-foreground">{fraseListos(puestos)}</p>
            <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
                {uno && <Link to={`${a}?falta=${puestos.indexOf(faltan[0])}`} className={AMARILLO}>Buscar {uno.nombre === 'DJ' ? 'DJ' : uno.nombre.toLowerCase()}</Link>}
                <Ir a={a}>{uno ? 'Ver el escenario' : 'Cambiar a alguien'}</Ir>
            </p>
        </Columna>
    );
}

// ─── Por hacer ───────────────────────────────────────────────────────────────
function PorHacer({ f, className }: { f: Fecha; className?: string }) {
    const { tareas, canciones, repertorios, bolos, crearTarea, guardarTarea } = useCancionero();
    const [texto, setTexto] = useState('');
    const de = f.bolo ? `b:${f.bolo.id}` : `r:${f.set?.id}`;
    const suyas = useMemo(() => tareas.filter(t => tareaEnContexto(t, de, { canciones, repertorios, bolos })).sort(ordenTareas), [tareas, canciones, repertorios, bolos, de]);
    const [quedan, hechas] = [suyas.filter(t => !t.hecha), suyas.filter(t => t.hecha)];
    const apuntar = (e: FormEvent) => {
        e.preventDefault();
        if (!texto.trim()) return;
        crearTarea({ texto, ...(f.bolo ? { boloId: f.bolo.id, boloTitulo: f.bolo.titulo } : { repertorioId: f.set?.id, repertorioNombre: f.set?.nombre }) });
        setTexto('');
    };
    return (
        <Columna titulo="Por hacer" dato={hechas.length ? `${hechas.length} de ${suyas.length} hechas` : undefined} className={className}>
            <ul className="text-[17px] leading-snug">
                {[...quedan, ...hechas].slice(0, 8).map(t => (
                    <li key={t.id}>
                        <button type="button" role="checkbox" aria-checked={!!t.hecha} onClick={() => guardarTarea({ ...t, hecha: t.hecha ? undefined : new Date().toISOString() })}
                            className="group flex w-full min-h-[44px] items-start gap-3 py-2.5 text-left">
                            <span aria-hidden className={`mt-px flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 transition-colors ${t.hecha ? 'border-foreground bg-foreground text-background' : 'border-foreground/30 group-hover:border-foreground'}`}>
                                {t.hecha && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                            </span>
                            <span className={t.hecha ? 'text-muted-foreground line-through decoration-1' : 'text-foreground'}>{t.texto}</span>
                        </button>
                    </li>
                ))}
            </ul>
            <form onSubmit={apuntar} className="flex min-h-[48px] items-center gap-3">
                <Plus aria-hidden className="h-[22px] w-[22px] shrink-0 text-muted-foreground" />
                <input value={texto} onChange={e => setTexto(e.target.value)} aria-label="Nueva tarea" placeholder="Llevar cables de repuesto" enterKeyHint="done" maxLength={200}
                    className="h-11 min-w-0 flex-1 bg-transparent text-[17px] text-foreground placeholder:text-muted-foreground/80 focus:outline-none" />
                {texto.trim() && <button type="submit" className="pulsable h-10 shrink-0 rounded-full bg-foreground px-4 text-[15px] font-semibold text-background">Apuntar</button>}
            </form>
        </Columna>
    );
}
