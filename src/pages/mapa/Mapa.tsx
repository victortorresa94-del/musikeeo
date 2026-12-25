import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { useOrdenador } from '../../hooks/useMedia';
import { useMiPuntoMapa } from '../../hooks/useMiPuntoMapa';
import { useTitulo } from '../../hooks/useTitulo';
import { codificar, prefijosParaVista, type Caja } from '../../lib/geohash';
import {
    CENTRO_POR_DEFECTO, barrioDe, centroDeCiudad, contar, distanciaKm, figuraDe, filtrar, horaCorta, posicionEnMapa,
    textoDistancia, textoRecuento, visible, zonaDe, type FiltroPapel, type PuntoMapa,
} from '../../lib/mapa';
import { pedirUbicacion, ubicacionYaPermitida, type Posicion } from '../../lib/ubicacion';
import { mapaLocal, mapaService } from '../../services/mapaService';
import { HojaPreguntar } from '../../components/escenario/HojaPreguntar';
import { CasillaMayor, HojaAparecer } from '../../components/mapa/HojaAparecer';
import { Lamina, type Mando, type Vista } from '../../components/mapa/Lamina';
import { Aviso, Vecino } from '../../components/mapa/Vecino';
import { Atras } from '../../components/layout/Cabecera';
import { FilaPastillas, Pastilla } from '../../components/tarjetas/Controles';
import { AMARILLO, FOCO, GRIS, NEGRO, TITULO } from '../../components/ui/estilos';

// Quién tienes cerca (/mapa): músicos, técnicos, salas y tiendas de tu zona, en el mapa. Cada uno sale en
// su celda (~1 km), nunca en su calle. Si se te rompe algo antes de salir, «Ahora mismo» y preguntas de
// una vez a todos los que están por ahí.

const FRESCO_MS = 60_000;       // lo ya pedido de una zona vale un minuto
const A_LA_VEZ = 6;             // a cuántos se pregunta de golpe: los más cercanos
const CERCA = 13;

type Cual = FiltroPapel | 'ahora';
const CUALES: [Cual, string, string][] = [['todos', 'Todos', 'nadie'], ['ahora', 'Ahora mismo', 'nadie ahora mismo'], ['musico', 'Músicos', 'ningún músico'], ['tecnico', 'Técnicos', 'ningún técnico'], ['sala', 'Salas', 'ninguna sala'], ['tienda', 'Tiendas', 'ninguna tienda']];
const DE_DONDE = 'Mapa: Instituto Geográfico Nacional y Natural Earth', DATOS = 'pointer-events-none text-[10.5px] leading-tight text-foreground/60';
const dentro = (c: Caja, p: Posicion) => p.lat >= c.sur && p.lat <= c.norte && p.lng >= c.oeste && p.lng <= c.este;
const CHICO = '!h-11 !px-5 !text-[15px]', REDONDO = cn('pulsable flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-sheet text-foreground shadow-e2', FOCO);

export default function Mapa() {
    const { userProfile } = useAuth(), mio = useMiPuntoMapa(), uid = mio.uid;
    const [params, setParams] = useSearchParams(), navigate = useNavigate(), ordenador = useOrdenador();
    const mando = useRef<Mando>(null), tira = useRef<HTMLUListElement>(null), pedido = useRef(new Map<string, number>()), todoPedido = useRef(false);
    useTitulo('Quién tienes cerca');

    const [vista, setVista] = useState<Vista | null>(null);
    /** Lo que se veía la última vez que la persona movió el mapa: de ahí sale la lista, que así no baila al elegir */
    const [marco, setMarco] = useState<Caja | null>(null);
    const [cache, setCache] = useState<Map<string, PuntoMapa>>(() => new Map());
    const [enVuelo, setEnVuelo] = useState(0), [mirado, setMirado] = useState(false), [fallo, setFallo] = useState(false);
    const [cual, setCual] = useState<Cual>('todos');
    const [elegido, setElegido] = useState<{ uid: string; desde: 'mapa' | 'lista' } | null>(null);
    const [aparecer, setAparecer] = useState(false), [preguntando, setPreguntando] = useState(false);
    // «En otro sitio» desde los ajustes llega como /mapa?elegir=zona
    const [eligiendo, setEligiendo] = useState(() => params.get('elegir') === 'zona');
    const [mayor, setMayor] = useState(() => !!uid && mapaLocal.mayorDeEdad(uid));
    const [yo, setYo] = useState<Posicion | null>(null); // solo en esta pantalla, nunca se envía
    const [reloj, setReloj] = useState(() => Date.now());

    // ─── Quién hay: se pide lo que se ve, cada vez que el mapa se para ───────
    const pide = useCallback((prefijos: string[]) => {
        const ahora = Date.now(), fresco = (p: string) => [...pedido.current].some(([k, t]) => p.startsWith(k) && ahora - t < FRESCO_MS), faltan = prefijos.filter(p => !fresco(p));
        if (!faltan.length) return;
        faltan.forEach(p => pedido.current.set(p, ahora)); // que dos movimientos seguidos no pidan lo mismo
        setEnVuelo(n => n + 1);
        Promise.all(faltan.map(p => mapaService.enZona(p))).then(listas => {
            setCache(prev => {
                const m = new Map(prev);
                // Quien ya no está en esas zonas (se quitó o se movió) sale de la lista
                for (const [k, p] of m) if (faltan.some(f => p.geohash.startsWith(f))) m.delete(k);
                for (const lista of listas) for (const p of lista) m.set(p.uid, p);
                return m;
            });
            setFallo(false);
        }).catch(() => {
            faltan.forEach(p => pedido.current.delete(p));
            setFallo(true);
        }).finally(() => { setEnVuelo(n => n - 1); setMirado(true); });
    }, []);
    const alParar = useCallback((v: Vista) => {
        setVista(v);
        if (v.aMano) setMarco(v.caja);
        pide(prefijosParaVista(v.caja, 8));
    }, [pide]);

    // Si ya diste permiso, el mapa se abre donde estás; si no, se pide al tocar «Dónde estoy»
    useEffect(() => {
        let vivo = true;
        ubicacionYaPermitida().then(si => si ? pedirUbicacion({ espera: 8000, vieja: 300000 }) : null).then(p => {
            if (!vivo || !p) return;
            setYo(p);
            mando.current?.ve(p, CERCA);
        }).catch(() => { /* la ciudad del perfil, o Barcelona */ });
        const t = setInterval(() => setReloj(Date.now()), 30_000); // los «ahora» caducan mientras miras
        return () => { vivo = false; clearInterval(t); };
    }, []);
    const dondeEstoy = async () => {
        try { const p = await pedirUbicacion({ vieja: 30000 }); setYo(p); mando.current?.ve(p, CERCA); }
        catch (e) { toast.error(e instanceof Error ? e.message : 'No hemos podido saber dónde estás.'); }
    };

    // ─── La lista ───────────────────────────────────────────────────────────
    const { punto, cargando: mioCargando } = mio;
    const todos = useMemo(() => {
        const m = new Map(cache);
        if (uid && !mioCargando) { if (punto) m.set(uid, punto); else m.delete(uid); } // lo mío manda
        return [...m.values()].filter(p => visible(p, reloj));
    }, [cache, punto, mioCargando, uid, reloj]);
    const puestos = useMemo(() => cual === 'ahora' ? filtrar(todos, 'todos', true, reloj) : filtrar(todos, cual, false, reloj), [todos, cual, reloj]);
    const desde = useMemo<Posicion | null>(() => yo ?? (punto ? posicionEnMapa(punto) : null), [yo, punto]);
    const lista = useMemo(() => {
        if (!marco) return [];
        const de = desde ?? { lat: (marco.sur + marco.norte) / 2, lng: (marco.oeste + marco.este) / 2 };
        return puestos.filter(p => p.uid !== uid && dentro(marco, posicionEnMapa(p))).map(p => ({ p, km: distanciaKm(de, posicionEnMapa(p)) })).sort((a, b) => a.km - b.km).map(x => x.p);
    }, [puestos, marco, desde, uid]);
    // Sin nadie a la vista, el más cercano de todos: con poca gente, ayuda más que un «no hay»
    const vacio = !!marco && mirado && !enVuelo && !lista.length;
    useEffect(() => { if (!vacio || todoPedido.current) return; todoPedido.current = true; queueMicrotask(() => pide([''])); }, [vacio, pide]);
    const lejos = useMemo(() => {
        if (!vacio || !vista) return null;
        const de = desde ?? vista.centro;
        return puestos.filter(p => p.uid !== uid).map(p => ({ p, km: distanciaKm(de, posicionEnMapa(p)) })).sort((a, b) => a.km - b.km)[0] ?? null;
    }, [vacio, puestos, desde, vista, uid]);

    // ─── Elegir a alguien: el mapa y la lista van a la vez ───────────────────
    const enElMapa = useCallback((id: string) => {
        if (id === uid) { setAparecer(true); return; }
        setElegido({ uid: id, desde: 'mapa' });
        if (vista && !lista.some(p => p.uid === id)) setMarco(vista.caja);
    }, [uid, vista, lista]);
    const enLaLista = useCallback((p: PuntoMapa) => { setElegido({ uid: p.uid, desde: 'lista' }); mando.current?.asoma(posicionEnMapa(p)); }, []);
    useEffect(() => {
        if (elegido?.desde !== 'mapa') return;
        const e = tira.current?.querySelector<HTMLElement>(`[data-vecino="${CSS.escape(elegido.uid)}"]`), suave = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
        e?.scrollIntoView({ block: ordenador ? 'center' : 'nearest', inline: 'center', behavior: suave });
    }, [elegido, lista, ordenador]);
    // En el móvil, la tarjeta que se queda en medio es la elegida
    const pasa = useRef(0);
    const alPasar = useCallback(() => {
        window.clearTimeout(pasa.current);
        pasa.current = window.setTimeout(() => {
            const u = tira.current;
            if (!u || u.scrollWidth <= u.clientWidth) return;
            const medio = u.getBoundingClientRect().left + u.clientWidth / 2, lejosDelMedio = (e: HTMLElement) => Math.abs(e.getBoundingClientRect().left + e.offsetWidth / 2 - medio);
            const id = [...u.querySelectorAll<HTMLElement>('.vecino')].reduce((a, b) => lejosDelMedio(b) < lejosDelMedio(a) ? b : a).dataset.vecino;
            setElegido(e => id ? e?.uid === id ? e : { uid: id, desde: 'lista' } : null);
        }, 110);
    }, []);
    useEffect(() => () => window.clearTimeout(pasa.current), []);
    const elElegido = elegido && lista.find(p => p.uid === elegido.uid), primero = lista[0]?.uid;
    useEffect(() => { if (!ordenador && primero && !eligiendo) queueMicrotask(() => setElegido(e => e ?? { uid: primero, desde: 'lista' })); }, [ordenador, primero, eligiendo, cual]);
    useEffect(() => { if (!ordenador && elegido?.desde === 'lista' && elElegido) mando.current?.asoma(posicionEnMapa(elElegido)); }, [elegido, elElegido, ordenador]);

    // ─── Elegir dónde salgo, moviendo el mapa ────────────────────────────────
    useEffect(() => { if (params.has('elegir')) setParams(p => { const n = new URLSearchParams(p); n.delete('elegir'); return n; }, { replace: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const empiezaAElegir = useCallback(() => {
        setElegido(null);
        setEligiendo(true);
        setMayor(!!uid && mapaLocal.mayorDeEdad(uid));
        if (vista && vista.zoom < 12) mando.current?.ve(vista.centro, CERCA);
    }, [uid, vista]);
    const aqui = async () => {
        if (!vista || !uid || (!punto && !mayor)) return;
        mapaLocal.confirmarMayorDeEdad(uid);
        try {
            const p = await mio.aparecer({ modo: 'zona', geohash: codificar(vista.centro.lat, vista.centro.lng) });
            toast.success(p.zona ? `Sales en ${barrioDe(p.zona)}` : 'Ya sales en el mapa');
            setEligiendo(false);
        } catch { toast.error('No se ha podido guardar. Revisa la conexión y prueba otra vez.'); }
    };
    const veme = useCallback((p: PuntoMapa | null) => { if (p) mando.current?.ve(posicionEnMapa(p), Math.max(CERCA, vista?.zoom ?? 0)); }, [vista?.zoom]);
    const meVoy = async () => {
        try { const p = await mio.yaMeVoy(); toast.success(p ? `Vuelves a salir en ${barrioDe(p.zona)}` : 'Ya no sales en el mapa'); }
        catch { toast.error('No se ha podido guardar. Revisa la conexión.'); }
    };

    // ─── Lo que se dice ──────────────────────────────────────────────────────
    const inicio = useMemo(() => centroDeCiudad(userProfile?.location) || CENTRO_POR_DEFECTO, [userProfile?.location]);
    const aquiAhora = !!punto?.ahora && !!punto.caduca, zonaCentro = vista && eligiendo ? zonaDe(codificar(vista.centro.lat, vista.centro.lng), userProfile?.location) : '';
    const hay = textoRecuento(contar(lista)), cerca = lista.slice(0, A_LA_VEZ);
    const invita = !fallo && lista.length > 0 && !mioCargando && !punto && !(cual === 'ahora' && lista.length > 1);
    const nota = fallo && !lista.length
        ? <Aviso titulo="No se ha podido mirar quién hay" hace={<button type="button" onClick={() => vista && pide(prefijosParaVista(vista.caja, 8))} className={cn(NEGRO, CHICO)}>Probar otra vez</button>}>Puede que no haya cobertura.</Aviso>
        : vacio ? (
            <Aviso titulo={`Aquí no sale ${CUALES.find(c => c[0] === cual)![2]}`} hace={<>
                {punto || mioCargando ? <Link to="/publicar?para=grupo" className={cn(AMARILLO, CHICO)}>Publicar lo que me falta</Link> : <button type="button" onClick={() => setAparecer(true)} className={cn(AMARILLO, CHICO)}>Ponerme en el mapa</button>}
                {lejos && <button type="button" onClick={() => mando.current?.ve(posicionEnMapa(lejos.p), 11)} className={cn(GRIS, CHICO)}>Ir a verlo</button>}
            </>}>
                {lejos ? <>El más cercano está {textoDistancia(lejos.km)}{lejos.p.zona && `, en ${barrioDe(lejos.p.zona)}`}. </> : null}
                {punto ? 'Publica lo que te falta y que te encuentren ellos.' : 'Ponte tú y te encontrarán a ti. Sales en tu barrio, nunca en tu calle.'}
            </Aviso>
        ) : cual === 'ahora' && lista.length > 1
            ? <Aviso titulo="¿Te falta algo ya?" hace={<button type="button" onClick={() => setPreguntando(true)} className={cn(AMARILLO, CHICO)}>Preguntar a los {cerca.length}</button>}>Una correa, un cable, quien lleve el sonido. A cada uno le llega por separado.</Aviso>
            : invita
                ? <Aviso titulo="Tú todavía no sales" hace={<button type="button" onClick={() => setAparecer(true)} className={cn(NEGRO, CHICO)}>Ponerme en el mapa</button>}>Ponte y que te encuentren. Sales en tu barrio, nunca en tu calle.</Aviso>
                : null;
    // Cómo sales tú, y quitarte
    const tu = punto && !eligiendo && (
        <p className="pointer-events-auto flex h-10 max-w-full items-center gap-2 self-start rounded-full bg-sheet pl-4 pr-1 text-[14px] font-medium shadow-e2 lg:h-12 lg:bg-pastel-menta lg:pl-5 lg:text-[15px] lg:text-pastel-menta-ink lg:shadow-none">
            <i aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-pastel-menta-ink" />
            <span className="min-w-0 truncate">{aquiAhora && punto.caduca ? `Estás aquí hasta las ${horaCorta(punto.caduca)}` : `Tú sales en ${barrioDe(punto.zona) || 'tu zona'}`}</span>
            <button type="button" onClick={aquiAhora ? meVoy : () => setAparecer(true)} disabled={mio.guardando} className={cn('h-full shrink-0 rounded-full px-3 font-semibold underline decoration-current/30 decoration-2 underline-offset-4', FOCO)}>{aquiAhora ? 'Ya me voy' : 'Cambiar'}</button>
        </p>
    );

    return (
        <div className="lado !p-0 lg:!px-10">
            <div className="mapa-pagina max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:top-[env(safe-area-inset-top)] lg:grid lg:grid-cols-[minmax(350px,29%)_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-6 lg:[grid-template-rows:auto_1fr]">
                {/* En el móvil flota sobre el mapa; en el ordenador, encima de la lista */}
                <div className={cn('mapa-dice pointer-events-none absolute inset-x-0 top-0 z-[6] flex flex-col gap-2.5 px-4 pt-3 md:px-7 lg:pointer-events-auto lg:static lg:col-start-1 lg:row-start-1 lg:gap-4 lg:px-0 lg:pt-9', eligiendo && 'max-lg:hidden')}>
                    <header className="flex items-center gap-2.5 max-lg:pointer-events-auto">
                        <Atras className="!h-[52px] !w-[52px] bg-sheet shadow-e2 lg:hidden" />
                        <div className="min-w-0 flex-1 max-lg:flex max-lg:h-[52px] max-lg:flex-col max-lg:justify-center max-lg:rounded-full max-lg:bg-sheet max-lg:px-5 max-lg:shadow-e2">
                            <h1 className={cn(TITULO, 'max-lg:truncate max-lg:text-[16px] max-lg:font-bold max-lg:leading-[1.25] max-lg:tracking-[-0.01em]')}>Quién tienes cerca</h1>
                            <p role="status" className="text-[13px] leading-[1.3] text-muted-foreground max-lg:truncate lg:mt-1.5 lg:text-[17px]">{lista.length ? <><span className="lg:hidden">{lista.length === 1 ? '1 a la vista' : `${lista.length} a la vista`}</span><span className="max-lg:hidden">{hay}</span></> : mirado ? 'Nadie a la vista' : 'Mirando quién hay'}</p>
                        </div>
                        <button type="button" onClick={() => void dondeEstoy()} aria-label="Dónde estoy" title="Dónde estoy" className={cn(REDONDO, 'lg:hidden')}><LocateFixed className="h-[22px] w-[22px]" /></button>
                    </header>
                    <FilaPastillas etiqueta="A quién buscas" className="mapa-filtros max-lg:pointer-events-auto md:-mx-7 md:flex-nowrap md:overflow-x-auto md:px-7 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
                        {CUALES.map(([id, nombre]) => <Pastilla key={id} puesta={cual === id} onClick={() => { setCual(id); setElegido(null); tira.current?.scrollTo({ left: 0 }); }}>{nombre}</Pastilla>)}
                    </FilaPastillas>
                    {tu}
                </div>

                <div className={cn('mapa-hoja absolute inset-0 lg:sticky lg:inset-auto lg:top-[calc(var(--menu)+1.25rem)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mb-8 lg:mt-5 lg:h-[calc(100dvh-var(--menu)-2.5rem)] lg:overflow-hidden lg:rounded-[26px]', eligiendo && 'es-eligiendo')}>
                    <Lamina ref={mando} inicio={inicio} zoom={CERCA} gente={puestos} uid={uid} elegido={elegido?.uid} yo={yo} alParar={alParar} alElegir={enElMapa} />
                    <div className="absolute right-5 top-5 z-[4] hidden flex-col gap-2.5 lg:flex">
                        <button type="button" onClick={() => void dondeEstoy()} aria-label="Dónde estoy" title="Dónde estoy" className={REDONDO}><LocateFixed className="h-[22px] w-[22px]" /></button>
                        <button type="button" onClick={() => mando.current?.acerca()} aria-label="Acercar" className={REDONDO}><Plus className="h-[22px] w-[22px]" /></button>
                        <button type="button" onClick={() => mando.current?.aleja()} aria-label="Alejar" className={REDONDO}><Minus className="h-[22px] w-[22px]" /></button>
                    </div>
                    <p className={cn(DATOS, 'absolute bottom-2 right-4 z-[3] hidden lg:block')}>{DE_DONDE}</p>

                    {eligiendo && <>
                        <PinGrande className="pointer-events-none absolute left-1/2 top-1/2 z-[3] w-[50px] -translate-x-1/2 -translate-y-full" />
                        <div className="absolute inset-x-3 bottom-[calc(var(--pie)+0.75rem)] z-[6] mx-auto max-w-[470px] rounded-[24px] bg-sheet p-5 shadow-e3 lg:bottom-6">
                            <p className="text-[20px] font-bold leading-tight tracking-[-0.015em]">Mueve el mapa hasta tu barrio</p>
                            <p className="mt-1.5 text-[16px] leading-snug text-muted-foreground">{zonaCentro ? <>Vas a salir en <b className="font-semibold text-foreground">{zonaCentro}</b>, nunca en tu calle.</> : 'Vas a salir en esta zona, nunca en tu calle.'}</p>
                            {!punto && <CasillaMayor puesta={mayor} alPoner={setMayor} />}
                            <div className="mt-4 flex items-center gap-2.5">
                                <button type="button" onClick={() => void aqui()} disabled={mio.guardando || (!punto && !mayor)} className={cn(AMARILLO, 'flex-1 disabled:opacity-45')}>{mio.guardando ? 'Guardando' : 'Salir aquí'}</button>
                                <button type="button" onClick={() => setEligiendo(false)} className={GRIS}>Dejarlo</button>
                            </div>
                        </div>
                    </>}
                </div>

                {!eligiendo && (
                    <section aria-label="La gente" className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--pie)+0.25rem)] z-[5] lg:pointer-events-auto lg:static lg:col-start-1 lg:row-start-2 lg:pb-12">
                        <p className={cn(DATOS, 'px-4 lg:hidden')}>{DE_DONDE}</p>
                        <ul ref={tira} onScroll={ordenador ? undefined : alPasar} className="vecinos pointer-events-auto flex items-stretch gap-3 overflow-x-auto px-[26px] pb-4 pt-1.5 hide-scrollbar lg:-mx-2.5 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-0">
                            {(ordenador || !invita) && nota}
                            {lista.map((p, i) => <Fragment key={p.uid}>{i === Math.min(3, lista.length) && !ordenador && invita && nota}<Vecino p={p} yo={desde} elegido={elegido?.uid === p.uid} alElegir={() => { enLaLista(p); if (!ordenador) setElegido({ uid: p.uid, desde: 'mapa' }); }} /></Fragment>)}
                            {!ordenador && invita && lista.length <= 3 && nota}
                        </ul>
                    </section>
                )}
            </div>

            <HojaAparecer abierta={aparecer} onCerrar={() => setAparecer(false)} mio={mio} onElegirEnMapa={empiezaAElegir} onHecho={veme} />
            <HojaPreguntar gente={preguntando ? cerca.map(p => ({ uid: p.uid, nombre: p.nombre, foto: p.foto || figuraDe(p) })) : null} texto="" pista="Se me ha roto la correa y salgo a las diez. ¿Alguien me deja una?" onCerrar={() => setPreguntando(false)} alPreguntar={() => { setPreguntando(false); navigate('/messages'); }} />
        </div>
    );
}

/** El pin de elegir un sitio: la punta señala dónde */
const PinGrande = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 50 62" aria-hidden className={cn('drop-shadow-lg', className)}>
        <path d="M25 1.5C12 1.5 1.5 12 1.5 25c0 16.4 19 32.3 22.2 34.9a2 2 0 0 0 2.6 0C29.5 57.3 48.5 41.4 48.5 25 48.5 12 38 1.5 25 1.5Z" className="fill-foreground stroke-background" strokeWidth="3" />
        <circle cx="25" cy="24.5" r="8.5" className="fill-primary" />
    </svg>
);
