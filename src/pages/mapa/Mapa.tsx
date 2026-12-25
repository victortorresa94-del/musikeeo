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
import { Papelito, Vecino } from '../../components/mapa/Vecino';
import { ParedDeFondo } from '../../components/muro/ParedDeFondo';
import { AMARILLO, ENLACE, NEGRO } from '../../components/ruta/piezas';

// Quién tienes cerca (/mapa): músicos, técnicos, salas y tiendas de tu zona, clavados en un mapa de
// carretera. Cada uno sale en su celda (~1 km), nunca en su calle. Si se te rompe algo antes de salir,
// «Ahora mismo» y preguntas de una vez a todos los que están por ahí.

const FRESCO_MS = 60_000;       // lo ya pedido de una zona vale un minuto
const A_LA_VEZ = 6;             // a cuántos se pregunta de golpe: los más cercanos
const CERCA = 13;

type Cual = FiltroPapel | 'ahora';
const CUALES: [Cual, string, string][] = [['todos', 'Todos', 'nadie'], ['ahora', 'Ahora mismo', 'nadie ahora mismo'], ['musico', 'Músicos', 'ningún músico'], ['tecnico', 'Técnicos', 'ningún técnico'], ['sala', 'Salas', 'ninguna sala'], ['tienda', 'Tiendas', 'ninguna tienda']];
const dentro = (c: Caja, p: Posicion) => p.lat >= c.sur && p.lat <= c.norte && p.lng >= c.oeste && p.lng <= c.este;
const CHICO = '!h-11 !px-6 !text-[16px]';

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
    // En el móvil, el papel que se queda en medio es el elegido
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
        ? <Papelito titulo="No se ha podido mirar quién hay" hace={<button type="button" onClick={() => vista && pide(prefijosParaVista(vista.caja, 8))} className={cn(NEGRO, CHICO)}>Probar otra vez</button>}>Puede que no haya cobertura.</Papelito>
        : vacio ? (
            <Papelito titulo={`Aquí no sale ${CUALES.find(c => c[0] === cual)![2]}`} hace={<>
                {punto || mioCargando ? <Link to="/publicar?para=grupo" className={cn(AMARILLO, CHICO)}>Colgar lo que me falta</Link> : <button type="button" onClick={() => setAparecer(true)} className={cn(AMARILLO, CHICO)}>Ponerme en el mapa</button>}
                {lejos && <button type="button" onClick={() => mando.current?.ve(posicionEnMapa(lejos.p), 11)} className={`${ENLACE} shrink-0 !text-current`}>Ir a verlo</button>}
            </>}>
                {lejos ? <>El más cercano está {textoDistancia(lejos.km)}{lejos.p.zona && `, en ${barrioDe(lejos.p.zona)}`}. </> : null}
                {punto ? 'Cuelga en el muro lo que te falta y que te encuentren ellos.' : 'Ponte tú y te encontrarán a ti. Sales en tu barrio, nunca en tu calle.'}
            </Papelito>
        ) : cual === 'ahora' && lista.length > 1
            ? <Papelito titulo="¿Te falta algo ya?" hace={<button type="button" onClick={() => setPreguntando(true)} className={cn(AMARILLO, CHICO)}>Preguntar a los {cerca.length}</button>}>Una correa, un cable, quien lleve el sonido. A cada uno le llega por separado.</Papelito>
            : invita
                ? <Papelito titulo="Tú todavía no sales" hace={<button type="button" onClick={() => setAparecer(true)} className={cn(NEGRO, CHICO)}>Ponerme en el mapa</button>}>Ponte y que te encuentren. Sales en tu barrio, nunca en tu calle.</Papelito>
                : null;

    return (
        <div className="lado !p-0 lg:!px-10">
            <ParedDeFondo />
            <div className="mapa-pagina">
                <header className="mapa-dice">
                    <h1 className="text-[28px] font-bold leading-[1.1] tracking-[-0.03em] text-foreground lg:text-[clamp(30px,2.8vw,42px)]">Quién tienes cerca</h1>
                    <p role="status" className="sr-only mt-2 text-[17px] leading-snug text-muted-foreground lg:not-sr-only">{lista.length ? `${hay} a la vista.` : mirado ? 'Nadie a la vista.' : 'Mirando quién hay.'}</p>
                    {punto && !eligiendo && (
                        <p className="flex items-center gap-x-5 text-[15px] text-foreground lg:mt-1 lg:text-[17px]">
                            <span className="min-w-0 truncate">{aquiAhora && punto.caduca ? `Estás aquí hasta las ${horaCorta(punto.caduca)}` : `Tú sales en ${barrioDe(punto.zona) || 'tu zona'}`}</span>
                            {aquiAhora ? <button type="button" onClick={meVoy} disabled={mio.guardando} className={`${ENLACE} shrink-0`}>Ya me voy</button> : <button type="button" onClick={() => setAparecer(true)} className={`${ENLACE} shrink-0`}>Cambiar</button>}
                        </p>
                    )}
                </header>

                <div className="mapa-lado">
                    <nav aria-label="A quién buscas" className="flex shrink-0 gap-6 overflow-x-auto px-4 hide-scrollbar md:px-7 lg:gap-8 lg:px-1">
                        {CUALES.map(([id, nombre]) => (
                            <button key={id} type="button" onClick={() => { setCual(id); setElegido(null); tira.current?.scrollTo({ left: 0 }); }} aria-pressed={cual === id}
                                className={cn('relative flex h-11 shrink-0 items-center text-[17px] font-semibold transition-colors', cual === id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                                {nombre}{cual === id && <span aria-hidden className="absolute inset-x-0 bottom-1 h-[4px] rounded-full bg-primary" />}
                            </button>
                        ))}
                    </nav>
                <div className={cn('mapa-hoja', eligiendo && 'es-eligiendo')}>
                    <Lamina ref={mando} inicio={inicio} zoom={CERCA} gente={puestos} uid={uid} elegido={elegido?.uid} yo={yo} alParar={alParar} alElegir={enElMapa} />
                    <img src="/images/muro/chincheta.webp" width={84} height={99} alt="" className="mapa-pin left-3 lg:left-2" /><img src="/images/muro/chincheta.webp" width={84} height={99} alt="" className="mapa-pin right-3 lg:right-2" />
                    <p className="mapa-datos">Datos del mapa: Instituto Geográfico Nacional y Natural Earth</p>
                    <div className="absolute right-3 top-6 z-[4] flex flex-col gap-2.5 lg:right-7 lg:top-7">
                        <button type="button" onClick={() => void dondeEstoy()} aria-label="Dónde estoy" title="Dónde estoy" className="pulsable flex h-11 w-11 items-center justify-center rounded-full bg-sheet text-foreground shadow-e2"><LocateFixed className="h-[21px] w-[21px]" /></button>
                        <button type="button" onClick={() => mando.current?.acerca()} aria-label="Acercar" className="pulsable hidden h-11 w-11 items-center justify-center rounded-full bg-sheet text-foreground shadow-e2 md:flex"><Plus className="h-[21px] w-[21px]" /></button>
                        <button type="button" onClick={() => mando.current?.aleja()} aria-label="Alejar" className="pulsable hidden h-11 w-11 items-center justify-center rounded-full bg-sheet text-foreground shadow-e2 md:flex"><Minus className="h-[21px] w-[21px]" /></button>
                    </div>

                    {eligiendo && <>
                        <img src="/images/muro/chincheta.webp" width={84} height={99} alt="" className="mapa-aqui h-auto w-[46px]" />
                        <div className="mapa-elige">
                            <p className="text-[19px] font-bold leading-tight tracking-[-0.015em]">Mueve el mapa hasta tu barrio</p>
                            <p className="mt-1.5 text-[16px] leading-snug text-[#4F483D]">{zonaCentro ? <>Vas a salir en <b className="font-semibold text-[#14110D]">{zonaCentro}</b>, nunca en tu calle.</> : 'Vas a salir en esta zona, nunca en tu calle.'}</p>
                            {!punto && <CasillaMayor puesta={mayor} alPoner={setMayor} />}
                            <div className="mt-4 flex items-center gap-5">
                                <button type="button" onClick={() => void aqui()} disabled={mio.guardando || (!punto && !mayor)} className={cn(AMARILLO, 'disabled:opacity-45')}>{mio.guardando ? 'Guardando' : 'Salir aquí'}</button>
                                <button type="button" onClick={() => setEligiendo(false)} className={`${ENLACE} !text-current`}>Dejarlo</button>
                            </div>
                        </div>
                    </>}
                </div>
                </div>

                {!eligiendo && (
                    <section aria-label="La gente" className="mapa-gente">
                        <ul ref={tira} onScroll={ordenador ? undefined : alPasar} className="vecinos">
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
