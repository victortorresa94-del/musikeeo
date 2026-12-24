import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useOrdenador, useOrdenadorAncho } from '../../hooks/useMedia';
import { useGuardados } from '../../hooks/useGuardados';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { eventService } from '../../services/eventService';
import { cn } from '../../lib/utils';
import { diasHasta, tuSemana, type Cita } from '../../lib/portada';
import {
    ciudadDe, cuantosCon, cuantosFiltros, pasa, porGrupos, QUIENES,
    type Contexto, type FiltrosTablon, type Mios,
} from '../../lib/tablonBolos';
import { OBJETO_3D } from '../../config/objetos3d';
import type { Event } from '../../types';
import type { Bolo, Repertorio } from '../../types/cancionero';
import { CHIPS_BOLO, norm, type ChipBolo } from '../../components/bolos/tablon';
import { FilaBolo, FilaBoloEsqueleto } from '../../components/bolos/FilaBolo';
import { Filtro, FiltroPalabra, type Opcion } from '../../components/bolos/Filtro';
import { Findes } from '../../components/bolos/Findes';
import { BoloAbierto } from '../../components/detalle-bolo/BoloAbierto';

// El tablón de bolos (dic-2026). En el ordenador, la lista a la izquierda y el bolo abierto a la
// derecha; en el móvil, la lista densa y cada bolo en su página. `/eventos/:id` es la misma
// pantalla: al volver, la lista sigue donde estaba, con sus filtros.

const CACHES = [150, 300, 500, 1000];
const NOMBRE_MIOS: Record<Mios, string> = { todos: 'Todos', guardados: 'Guardados', postulados: 'Donde me he postulado', publicados: 'Los que publico yo' };
const eur = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`;

/** Lo que tienes apuntado en el Cancionero, de lo guardado en este dispositivo */
function leerAgenda(uid?: string | null): { citas: Cita[]; hay: boolean } {
    const leer = <T,>(que: string): T[] => {
        try { const v = JSON.parse(localStorage.getItem(`musikeeo-${que}-v1:${uid ?? 'invitado'}`) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
    };
    const bolos = leer<Bolo>('bolos');
    const repertorios = leer<Repertorio>('repertorios');
    return {
        citas: tuSemana({ bolos, repertorios, hoy: new Date(), dias: 400 }),
        hay: bolos.some(b => b.fecha) || repertorios.some(r => r.fecha && r.canciones?.length > 0),
    };
}

export default function Bolos() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const uid = user?.uid ?? null;
    const ordenador = useOrdenador();
    const ancho = useOrdenadorAncho();
    const [params, setParams] = useSearchParams();
    const [bolos, setBolos] = useState<Event[] | null>(null);
    const [fallo, setFallo] = useState(false);
    const [mios, setMios] = useState<Event[]>([]);
    const [pasados, setPasados] = useState<Event[] | null>(null);
    const [texto, setTexto] = useState('');
    const { ids: guardados } = useGuardados('bolo');
    const postulaciones = useMisPostulaciones();
    const agenda = useMemo(() => leerAgenda(uid), [uid]);
    const vista = params.get('vista') === 'findes' && !id ? 'findes' : 'lista';

    const cargar = useCallback(() => {
        eventService.getUpcomingConCubiertos()
            .then(l => { setFallo(false); setBolos(l); })
            .catch(e => { console.error('Error al leer los bolos:', e); setFallo(true); setBolos([]); });
    }, []);
    // También al volver de un bolo: lo que has publicado, cubierto o borrado se nota (la lectura se guarda un minuto)
    useEffect(() => { if (!id || ordenador) cargar(); }, [cargar, id, ordenador]);
    useEffect(() => {
        if (!uid) return;
        let vivo = true;
        eventService.getEventsByOrganizer(uid).then(l => { if (vivo) setMios(l); });
        return () => { vivo = false; };
    }, [uid, bolos]);

    // ── Filtros: en la dirección (se comparten y se recuerdan al volver), menos la palabra ──
    const filtros = useMemo<FiltrosTablon>(() => ({
        cuando: params.get('cuando') || 'todos',
        donde: params.get('donde') || '',
        cache: Number(params.get('cache')) || 0,
        quien: params.get('para') || 'todos',
        tipo: (CHIPS_BOLO.find(c => c.id === params.get('evento'))?.id ?? 'todos') as ChipBolo,
        mios: (params.get('mios') as Mios) in NOMBRE_MIOS ? params.get('mios') as Mios : 'todos',
        texto,
    }), [params, texto]);
    const poner = (clave: string, valor: string | number, base: string | number) =>
        setParams(p => { if (valor === base) p.delete(clave); else p.set(clave, String(valor)); return p; }, { replace: true });
    const quitar = () => { setTexto(''); setParams(p => { ['cuando', 'donde', 'cache', 'para', 'evento', 'mios'].forEach(k => p.delete(k)); return p; }, { replace: true }); };

    const hoy = useMemo(() => new Date(), []);
    const postulados = useMemo(() => new Set(postulaciones.keys()), [postulaciones]);
    const ctx = useMemo<Contexto>(() => ({ hoy, guardados, postulados, yo: uid }), [hoy, guardados, postulados, uid]);
    // Los cubiertos solo le interesan a quien los publicó, los guardó o se postuló. Los tuyos, aunque hayan pasado
    const base = useMemo(() => {
        const vivos = (bolos ?? []).filter(e => !e.cubierto || e.organizerId === uid || guardados.has(e.id) || postulados.has(e.id));
        const ya = new Set(vivos.map(e => e.id));
        return [...vivos, ...mios.filter(e => !ya.has(e.id) && e.date && diasHasta(hoy, e.date) >= 0)];
    }, [bolos, mios, uid, guardados, postulados, hoy]);
    const vistos = useMemo(() => base.filter(e => pasa(e, filtros, ctx)), [base, filtros, ctx]);
    const grupos = useMemo(() => porGrupos(hoy, vistos), [hoy, vistos]);
    const enOrden = useMemo(() => grupos.flatMap(g => g.bolos), [grupos]);
    const abiertos = base.filter(e => !e.cubierto).length;
    const nFiltros = cuantosFiltros(filtros);

    const opciones = useMemo(() => {
        const con = <K extends keyof FiltrosTablon>(k: K, v: FiltrosTablon[K]) => cuantosCon(base, filtros, ctx, k, v);
        const ciudades = new Map<string, string>();
        base.forEach(e => { const c = ciudadDe(e.location); if (c && !ciudades.has(norm(c))) ciudades.set(norm(c), c); });
        return {
            cuando: [{ id: 'todos', nombre: 'Cualquier día', cuantos: con('cuando', 'todos') }, ...porGrupos(hoy, base).map(g => ({ id: g.id, nombre: g.nombre, cuantos: con('cuando', g.id) }))] as Opcion<string>[],
            donde: [{ id: '', nombre: 'En cualquier sitio', cuantos: con('donde', '') }, ...[...ciudades.values()].map(c => ({ id: c, nombre: c, cuantos: con('donde', c) })).sort((a, b) => b.cuantos - a.cuantos)] as Opcion<string>[],
            cache: [{ id: 0, nombre: 'Cualquier caché', cuantos: con('cache', 0) }, ...CACHES.map(n => ({ id: n, nombre: `Desde ${eur(n)}`, cuantos: con('cache', n) }))] as Opcion<number>[],
            para: [{ id: 'todos', nombre: 'Para cualquiera', cuantos: con('quien', 'todos') }, ...QUIENES.map(q => ({ id: q.id as string, nombre: q.nombre, cuantos: con('quien', q.id) }))] as Opcion<string>[],
            evento: CHIPS_BOLO.map(c => ({ id: c.id as string, nombre: c.id === 'todos' ? 'Cualquier evento' : c.nombre, cuantos: con('tipo', c.id) })) as Opcion<string>[],
            mios: (Object.keys(NOMBRE_MIOS) as Mios[]).map(m => ({ id: m as string, nombre: NOMBRE_MIOS[m], corto: m === 'postulados' ? 'Postulados' : m === 'publicados' ? 'Publicados' : undefined, cuantos: con('mios', m) })) as Opcion<string>[],
        };
    }, [base, filtros, ctx, hoy]);

    // Ese día, ¿ya tocas? (de lo apuntado en el Cancionero)
    const tocas = useMemo(() => new Map(agenda.citas.filter(c => c.tipo !== 'tarea').map(c => [c.fecha, c])), [agenda]);
    const marcas = (e: Event) => ({ estado: postulaciones.get(e.id), mio: !!uid && e.organizerId === uid, guardado: guardados.has(e.id), tocas: tocas.has(e.date?.slice(0, 10)) });

    // ── En el móvil la lista se queda montada detrás del bolo: al volver, está donde la dejaste ──
    const donde = useRef(0);
    const soloBolo = !!id && !ordenador;
    useLayoutEffect(() => { window.scrollTo(0, soloBolo ? 0 : donde.current); }, [soloBolo]);

    const search = params.toString() ? `?${params}` : '';
    const enPanel = id ?? enOrden[0]?.id;
    const elegido = base.find(e => e.id === enPanel);

    // Con las flechas se pasa de un bolo a otro, y se abre a la derecha
    const flechas = (ev: KeyboardEvent<HTMLDivElement>) => {
        if (!ordenador || (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp')) return;
        const i = enOrden.findIndex(e => e.id === (ev.target as HTMLElement).dataset.fila);
        const otro = i < 0 ? undefined : enOrden[i + (ev.key === 'ArrowDown' ? 1 : -1)];
        if (!otro) return;
        ev.preventDefault();
        ev.currentTarget.querySelector<HTMLElement>(`[data-fila="${otro.id}"]`)?.focus();
        navigate({ pathname: `/eventos/${otro.id}`, search }, { replace: true });
    };

    if (soloBolo) return <BoloAbierto key={id} id={id} inicial={base.find(e => e.id === id)} eseDia={tocas.get(base.find(e => e.id === id)?.date?.slice(0, 10) ?? '')} onCambio={cargar} />;

    const conMios = !!uid || guardados.size > 0;
    const filtrosUI = (
        <>
            <Filtro nombre="Cuándo" valor={filtros.cuando} base="todos" opciones={opciones.cuando} onElegir={v => poner('cuando', v, 'todos')} />
            <Filtro nombre="Dónde" valor={filtros.donde} base="" opciones={opciones.donde} onElegir={v => poner('donde', v, '')} />
            <Filtro nombre="Caché" valor={filtros.cache} base={0} opciones={opciones.cache} onElegir={v => poner('cache', v, 0)} />
            <Filtro nombre="Para quién" valor={filtros.quien} base="todos" opciones={opciones.para} onElegir={v => poner('para', v, 'todos')} />
            <Filtro nombre="Evento" valor={filtros.tipo as string} base="todos" opciones={opciones.evento} onElegir={v => poner('evento', v, 'todos')} />
            {conMios && <Filtro nombre="Míos" valor={filtros.mios as string} base="todos" opciones={opciones.mios} onElegir={v => poner('mios', v, 'todos')} />}
            {!ancho && <FiltroPalabra valor={texto} onCambiar={setTexto} />}
            {nFiltros > 0 && <button type="button" onClick={quitar} className="shrink-0 h-11 text-[15px] font-medium text-foreground underline underline-offset-4 decoration-hairline-strong">Quitar</button>}
        </>
    );
    const interruptor = <Vistas vista={vista} onCambiar={v => { if (id) navigate(`/eventos${v === 'findes' ? '?vista=findes' : ''}`); else poner('vista', v, 'lista'); }} />;
    const titulo = <h1 className="shrink-0 text-[28px] font-bold leading-none tracking-tight text-foreground">Bolos {abiertos > 0 && <span className="ml-0.5 text-[20px] font-medium tracking-normal text-muted-foreground">{abiertos}</span>}</h1>;
    const vacio = bolos !== null && base.length === 0;

    return (
        <div>
            {ordenador ? !vacio && (
                /* Todo en una fila, que se queda bajo el menú */
                <div className="sticky top-menu z-20 bg-background border-b border-hairline">
                    <div className="mx-auto max-w-[1440px] px-8 h-[68px] flex items-center gap-7">
                        {titulo}
                        <div className="flex items-center gap-5 xl:gap-6">{filtrosUI}</div>
                        <div className="ml-auto flex items-center gap-4">
                            {ancho && <label className="relative w-[180px] 2xl:w-[220px]">
                                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-muted-foreground" />
                                <input type="search" value={texto} onChange={e => setTexto(e.target.value)} placeholder="Palabra o fecha" aria-label="Filtrar los bolos por una palabra"
                                    className="w-full h-10 rounded-full bg-fill pl-10 pr-4 text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/10" />
                            </label>}
                            {interruptor}
                        </div>
                    </div>
                </div>
            ) : (
                /* El título se va al bajar; los filtros se quedan */
                <>
                    <div className="px-4 md:px-6 pt-3 flex items-center justify-between gap-3">{titulo}{!vacio && interruptor}</div>
                    {!vacio && (
                        <div className="sticky top-[calc(var(--menu)+env(safe-area-inset-top))] z-20">
                            <span aria-hidden className="cristal absolute inset-0 border-b border-hairline" />
                            <div className="relative px-4 md:px-6 flex items-center gap-5 overflow-x-auto md:overflow-visible md:flex-wrap md:gap-y-0 hide-scrollbar">{filtrosUI}</div>
                        </div>
                    )}
                </>
            )}

            {vacio && !id ? (
                <SinBolos fallo={fallo} onOtraVez={cargar} pasados={pasados} onPasados={setPasados} />
            ) : vista === 'findes' ? (
                <Findes hoy={hoy} bolos={vistos.filter(e => !e.cubierto)} citas={agenda.citas} conAgenda={agenda.hay} search="" onLista={() => poner('vista', 'lista', 'lista')} />
            ) : (
                <div className="mx-auto max-w-[1440px] px-4 md:px-6 lg:px-8 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                    <div onKeyDown={flechas} className="min-w-0 lg:pr-8 pt-4 lg:pt-5 lg:pb-10">
                        {bolos === null ? (
                            <div className="mt-2">{[0, 1, 2, 3, 4, 5].map(i => <FilaBoloEsqueleto key={i} />)}</div>
                        ) : grupos.length === 0 ? (
                            <div className="py-14 text-center">
                                <p className="text-[18px] font-bold text-foreground">{vacio ? 'No hay más bolos abiertos' : 'Nada con estos filtros'}</p>
                                <p className="mt-1.5 text-[15px] text-muted-foreground">{vacio ? 'Cuando alguien publique uno, saldrá aquí.' : 'Prueba a quitar alguno.'}</p>
                                {!vacio && <button type="button" onClick={quitar} className="pulsable mt-4 h-11 px-5 rounded-full bg-fill text-foreground text-[15px] font-semibold">Quitar los filtros</button>}
                            </div>
                        ) : grupos.map(g => (
                            <section key={g.id} aria-label={g.nombre} className="mb-6">
                                <h2 className="text-[17px] font-bold text-foreground lg:text-[15px] lg:font-semibold lg:text-muted-foreground">{g.nombre}</h2>
                                <ul className="mt-1 border-t border-hairline lg:border-t-0">
                                    {g.bolos.map(e => (
                                        <li key={e.id} className="border-b border-hairline">
                                            <FilaBolo bolo={e} a={{ pathname: `/eventos/${e.id}`, search }} replace={ordenador && !!id} activa={ordenador && e.id === enPanel} apagada={e.cubierto} marcas={marcas(e)} onIr={() => { donde.current = window.scrollY; }} />
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ))}
                        {bolos !== null && <Pasados lista={pasados} onLista={setPasados} search={search} replace={ordenador && !!id} />}
                    </div>
                    {ordenador && (
                        <div className="border-l border-hairline pl-8">
                            <div key={enPanel} className="sticky top-[calc(var(--menu)+69px)] h-[calc(100dvh-var(--menu)-69px)] overflow-y-auto overscroll-contain hide-scrollbar pt-5">
                                {enPanel ? <BoloAbierto id={enPanel} inicial={elegido} panel eseDia={tocas.get(elegido?.date?.slice(0, 10) ?? '')} onCambio={cargar} /> : null}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

/** Lista o Findes: dos formas de mirar lo mismo */
function Vistas({ vista, onCambiar }: { vista: 'lista' | 'findes'; onCambiar: (v: 'lista' | 'findes') => void }) {
    return (
        <div role="group" aria-label="Cómo verlos" className="shrink-0 flex rounded-full bg-fill p-1">
            {(['lista', 'findes'] as const).map(v => (
                <button key={v} type="button" onClick={() => onCambiar(v)} aria-pressed={vista === v}
                    className={cn('relative h-9 px-4 rounded-full text-[15px] font-semibold', vista === v ? 'text-background' : 'text-foreground')}>
                    {vista === v && <motion.span layoutId="vista-bolos" transition={{ type: 'spring', stiffness: 450, damping: 36 }} className="absolute inset-0 rounded-full bg-foreground" />}
                    <span className="relative">{v === 'lista' ? 'Lista' : 'Findes'}</span>
                </button>
            ))}
        </div>
    );
}

/** Los que ya pasaron: no son «abiertos», pero sirven para hacerse una idea de lo que se paga */
function Pasados({ lista, onLista, search = '', replace }: { lista: Event[] | null; onLista: (l: Event[] | null) => void; search?: string; replace?: boolean }) {
    const [cargando, setCargando] = useState(false);
    const ver = () => {
        setCargando(true);
        eventService.getPastEvents().then(onLista).catch(() => onLista([])).finally(() => setCargando(false));
    };
    if (!lista) {
        return <button type="button" onClick={ver} disabled={cargando} className="h-11 text-[15px] font-medium text-muted-foreground underline underline-offset-4 decoration-hairline-strong hover:text-foreground">{cargando ? 'Buscando…' : 'Ver los que ya pasaron'}</button>;
    }
    return (
        <section aria-label="Ya pasaron" className="mt-2">
            <h2 className="text-[17px] font-bold text-foreground lg:text-[15px] lg:font-semibold lg:text-muted-foreground">Ya pasaron</h2>
            {lista.length === 0 ? <p className="mt-1.5 text-[15px] text-muted-foreground">Todavía ninguno.</p> : (
                <ul className="mt-1">{lista.map(e => <li key={e.id} className="border-b border-hairline"><FilaBolo bolo={e} a={{ pathname: `/eventos/${e.id}`, search }} replace={replace} apagada /></li>)}</ul>
            )}
        </section>
    );
}

/** Sin un solo bolo abierto: se dice, y se ofrece lo que sí se puede hacer hoy */
function SinBolos({ fallo, onOtraVez, pasados, onPasados }: { fallo: boolean; onOtraVez: () => void; pasados: Event[] | null; onPasados: (l: Event[] | null) => void }) {
    return (
        <div className="mx-auto max-w-[1080px] px-4 md:px-6 pt-4 lg:pt-12 pb-10">
            <div className="grid lg:grid-cols-2 items-center gap-6 lg:gap-14">
                <div className="relative order-first lg:order-last h-[230px] lg:h-[380px] rounded-[26px] bg-pastel-mantequilla overflow-hidden">
                    <span aria-hidden className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-b from-transparent to-black/[0.07]" />
                    <div aria-hidden className="absolute inset-x-6 top-0 bottom-[7%] flex items-end justify-center gap-[4%]">
                        <img src="/images/figuras/sala.webp" alt="" className="h-[82%] w-auto object-contain drop-shadow-[0_10px_12px_rgba(0,0,0,0.2)]" />
                        <img src={OBJETO_3D.calendario} alt="" className="h-[52%] w-auto object-contain drop-shadow-[0_10px_12px_rgba(0,0,0,0.2)]" />
                    </div>
                </div>
                <div>
                    <p className="text-[26px] lg:text-[34px] font-bold leading-[1.12] tracking-tight text-foreground text-balance">{fallo ? 'No hemos podido leer los bolos' : 'Ahora mismo no hay bolos abiertos'}</p>
                    <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground text-pretty">
                        {fallo ? 'Puede ser la conexión. Prueba otra vez en un momento.' : 'En cuanto alguien publique uno, sale aquí y en tu feed. Si eres tú quien busca músicos, publícalo: es gratis y te escriben ellos.'}
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2.5">
                        {fallo ? <button type="button" onClick={onOtraVez} className="pulsable h-[52px] px-6 rounded-[14px] bg-primary text-primary-foreground text-[17px] font-semibold">Probar otra vez</button> : (
                            <>
                                <Link to="/publicar" className="pulsable h-[52px] px-6 rounded-[14px] bg-primary text-primary-foreground text-[17px] font-semibold flex items-center">Publicar un bolo</Link>
                                <Link to="/explorar/salas" className="pulsable h-[52px] px-6 rounded-[14px] bg-fill text-foreground text-[17px] font-semibold flex items-center">Escribir a una sala</Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
            {!fallo && <div className="mt-8 lg:mt-14 max-w-[640px]"><Pasados lista={pasados} onLista={onPasados} /></div>}
        </div>
    );
}
