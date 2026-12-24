import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { faltaDe } from '../../config/faltas';
import { useAbrirVisor } from '../../hooks/useAbrirVisor';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { useReacciones } from '../../hooks/useReacciones';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { afinar, cuantosPuestos, escribirAfinado, facetasDe, leerAfinado, sePuedeAfinar, type Afinado } from '../../lib/afinar';
import { descolgar } from '../../lib/descolgar';
import { aMuro, decirCuando, deMuro, diasDe, type Frase } from '../../lib/frase';
import { ciudadesDe, componer, mensajeDe, type Hueco, type Persona, type Pieza } from '../../lib/muro';
import { recuerdaPedido } from '../../lib/pedido';
import { cn } from '../../lib/utils';
import { mayuscula } from '../../lib/texto';
import { sobreFecha } from '../../lib/trato';
import { HojaPreguntar } from '../../components/escenario/HojaPreguntar';
import { NewPostSheet } from '../../components/feed/NewPostSheet';
import { PieLegal } from '../../components/layout/PieLegal';
import { Afinar } from '../../components/muro/Afinar';
import { FraseMuro } from '../../components/muro/Frase';
import { Pared } from '../../components/muro/Pared';
import { ParedDeFondo } from '../../components/muro/ParedDeFondo';
import { Recien, type RecienColgado } from '../../components/muro/Recien';
import { PiezaEnBlanco, PiezaMuro, type Acciones } from '../../components/muro/Piezas';
import { Visor } from '../../components/muro/Visor';
import { claveDe, type Objetivo } from '../../services/interaccionService';
import { idReelArtista } from '../../services/reelsReales';
import { useMuro } from './useMuro';
import '../../muro.css';

/** Los sitios a los que más se va, en palabras. Los demás salen al tocar el papel de la frase */
const ATAJOS: [string, string][] = [['', 'Todo'], ['bolo', 'Bolos'], ['banda', 'Bandas'], ['musico', 'Músicos'], ['dj', 'DJs'], ['tecnico', 'Técnicos'], ['sala', 'Salas'], ['equipo', 'Equipo'], ['alquiler', 'Alquiler'], ['estudio', 'Estudios']];

const EN_BLANCO = (['bolo', 'gente', 'nota', 'anuncio', 'gente', 'bolo', 'gente', 'anuncio', 'nota', 'gente', 'bolo', 'gente'] as const)
    .map((tipo, i) => ({ tipo, clave: `blanco_${i}`, ...(tipo === 'gente' ? { g: {} } : {}) }) as unknown as Pieza);
const BLANCO = [{ id: 'blanco', titulo: '', piezas: EN_BLANCO }];

const objetivoDe = (p: Pieza): Objetivo | null => p.tipo === 'post' ? { tipo: 'post', refId: p.p.id, duenioId: p.p.authorId }
    : p.tipo === 'gente' && p.clave.startsWith('artista_') ? { tipo: 'artista', refId: p.clave.slice(8), duenioId: p.g.uid } : null;
const duenioDe = (p: Pieza) => p.tipo === 'bolo' || p.tipo === 'nota' ? p.e.organizerId : p.tipo === 'gente' ? p.g.uid : p.tipo === 'post' ? p.p.authorId : p.tipo === 'anuncio' ? p.l.userId : p.tipo === 'sala' ? p.s.uid : '';

/** El muro (dic-2026, sueño «El muro»): todo lo que hay, colgado de una pared, y una frase que lo
 *  ordena. Sustituye al Feed, a Explorar, al Mercado y a la lista de bolos. */
export default function Muro() {
    const { que } = useParams(), [params, setParams] = useSearchParams();
    const navigate = useNavigate(), location = useLocation(), hoy = useHoy();
    const { user, loading } = useAuth();
    const { uid, cargando, datos, senal, cuelga, descuelga } = useMuro(), { cuenta, gusta, meGusta } = useReacciones();
    const postulaciones = useMisPostulaciones();

    const f = useMemo(() => deMuro(que, params), [que, params]);
    useEffect(() => { recuerdaPedido(f); }, [f]);
    const falta = faltaDe(f.falta), deGente = falta?.tipo === 'gente';
    const ciudades = useMemo(() => ciudadesDe(datos), [datos]);
    const af = useMemo(() => leerAfinado(params), [params]), fac = useMemo(() => facetasDe(falta, datos), [falta, datos]);
    const compon = useCallback((a: Afinado) => componer(f, afinar(datos, a, falta), hoy, a.orden !== 'encaja'), [f, datos, falta, hoy]);
    const pared = useMemo(() => compon(af), [compon, af]);
    // Lo que se ha encontrado, escrito a mano encima de lo primero
    // Lo que acabas de colgar va arriba, no repetido entre lo demás
    const recien = (location.state as { recien?: RecienColgado } | null)?.recien, repe = recien && `${recien.tipo}_${recien.id}`;
    const secciones = useMemo(() => cargando ? BLANCO : pared.secciones.map((s, i) => ({ ...s, piezas: s.piezas.filter(p => p.clave !== repe), ...(i ? {} : { titulo: s.titulo && pared.resumen ? pared.resumen : s.titulo || pared.resumen }) })), [pared, cargando, repe]);
    // Lo afinado se queda mientras se busque lo mismo
    const pide = useCallback((x: Frase) => {
        const a = aMuro(x), [ruta, p] = a.split('?');
        navigate(x.falta === f.falta ? `${ruta}?${escribirAfinado(af, new URLSearchParams(p))}` : a, { replace: true });
    }, [navigate, f.falta, af]);
    const afina = useCallback((a: Afinado) => navigate(`${aMuro(f).split('?')[0]}?${escribirAfinado(a, new URLSearchParams(aMuro(f).split('?')[1]))}`, { replace: true }), [navigate, f]);
    useTitulo([falta?.varios ?? 'El muro', f.donde && `en ${f.donde}`, f.cuando && `para ${decirCuando(f.cuando, hoy)}`].filter(Boolean).join(' '));

    // ─── Elegir a varios y preguntarles a la vez ────────────────────────────
    const [elegidas, setElegidas] = useState<{ para: string; gente: Persona[] }>({ para: '', gente: [] });
    const para = `${f.falta}|${f.cuando}|${f.donde}`, van = useMemo(() => elegidas.para === para ? elegidas.gente : [], [elegidas, para]);
    const [preguntando, setPreguntando] = useState(false);
    const elegir = useCallback((g: Persona) => setElegidas(e => {
        const gente = e.para === para ? e.gente : [];
        return { para, gente: gente.some(x => x.uid === g.uid) ? gente.filter(x => x.uid !== g.uid) : [...gente, g] };
    }), [para]);

    const abre = useAbrirVisor();
    const acciones = useMemo<Acciones>(() => ({
        ver: p => {
            senal(p.clave, 'abrir');
            if (p.tipo === 'post') abre(p.p.mediaType === 'video' ? 'reel' : 'foto', p.p.id);
            if (p.tipo === 'gente') { const a = datos.artistas.find(x => `artista_${x.id}` === p.clave); if (a) abre('reel', idReelArtista(a)); }
        },
        abrir: p => senal(p.clave, p.tipo === 'gente' || p.tipo === 'post' ? 'perfil' : 'abrir'),
        gustar: (p, on) => { const o = objetivoDe(p); if (!o) return; if (uid) senal(claveDe(o), on ? 'me_gusta' : 'quitar_me_gusta'); void meGusta(o, on); },
        elegir,
        // La tira arrancada, y detrás la nota entera, hasta su ficha
        apuntarme: e => {
            const ruta = `/eventos/${e.id}?apuntarme=1`, papel = document.querySelector<HTMLElement>(`[data-clave="${CSS.escape(`bolo_${e.id}`)}"] .colgado`);
            if (papel) descolgar(papel, ruta, () => navigate(ruta)); else navigate(ruta);
        },
    }), [senal, abre, datos.artistas, uid, meGusta, elegir, navigate]);

    // ─── Colgar algo ────────────────────────────────────────────────────────
    const colgarEn = useMemo<Record<Hueco, string>>(() => {
        const p = new URLSearchParams();
        if (/^\d{4}-\d{2}-\d{2}$/.test(f.cuando)) p.set('dia', f.cuando);
        if (f.donde) p.set('donde', f.donde);
        const g = new URLSearchParams({ para: 'grupo', ...(deGente && falta ? { falta: falta.id } : {}), ...Object.fromEntries(p) });
        return { bolo: `/publicar${p.size ? `?${p}` : ''}`, grupo: `/publicar?${g}`, equipo: '/market/create' };
    }, [f, falta, deGente]);
    const pideSubir = params.get('subir') === '1';
    useEffect(() => { if (pideSubir && !loading && !user) navigate('/login', { replace: true, state: { from: '/muro?subir=1' } }); }, [pideSubir, loading, user, navigate]);

    const alVer = useCallback((clave: string) => senal(clave, 'impresion'), [senal]);
    const pieza = useCallback((p: Pieza, prisa: boolean) => cargando ? <PiezaEnBlanco p={p} /> : (
        <PiezaMuro p={p} acciones={acciones} likes={cuenta(p.clave).likes} gusta={gusta(p.clave)} prioridad={prisa} frase={f} hoy={hoy} colgarEn={colgarEn}
            mia={!!uid && duenioDe(p) === uid} estado={p.tipo === 'bolo' || p.tipo === 'nota' ? postulaciones?.get(p.e.id) : undefined}
            elegida={deGente && p.tipo === 'gente' ? van.some(x => x.uid === p.g.uid) : undefined} />
    ), [cargando, acciones, cuenta, gusta, f, hoy, colgarEn, uid, postulaciones, deGente, van]);

    return (
        <div className="lado pb-8 md:pb-10">
            <ParedDeFondo />
            <header className="pt-2 md:pt-7">
                <FraseMuro f={f} hoy={hoy} ciudades={ciudades} onCambio={pide} />
                <div className="mt-4 flex items-center gap-3 md:mt-6">
                <nav aria-label="Qué hay en el muro" className="-ml-4 flex min-w-0 flex-1 gap-6 overflow-x-auto pl-4 hide-scrollbar md:-ml-0 md:gap-8 md:pl-0">
                    {ATAJOS.map(([id, nombre]) => {
                        const aqui = f.falta === id;
                        return (
                            <Link key={id} to={aMuro({ ...f, falta: id, q: '' })} replace aria-current={aqui ? 'page' : undefined}
                                className={cn('relative flex h-11 shrink-0 items-center text-[17px] font-semibold transition-colors md:text-[18px]', aqui ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                                {nombre}{aqui && <span aria-hidden className="absolute inset-x-0 bottom-1 h-[4px] rounded-full bg-primary" />}
                            </Link>
                        );
                    })}
                </nav>
                {!cargando && (sePuedeAfinar(fac) || cuantosPuestos(af) > 0) && <Afinar fac={fac} a={af} contar={a => compon(a).cuantos} onCambio={afina} />}
                </div>
            </header>
            <p className="sr-only" role="status">{cargando ? 'Mirando qué hay colgado' : pared.resumen}</p>
            {recien && <div className="pt-9 md:pt-14"><Recien {...recien} hoy={hoy} /></div>}
            <div className={recien ? 'pt-14 md:pt-24' : 'pt-7 md:pt-10'}><Pared secciones={secciones} pieza={pieza} visita={location.key} alVer={cargando ? undefined : alVer} /></div>
            {!cargando && <PieLegal className="mt-16 md:mt-24" />}

            {van.length > 0 && !preguntando && (
                <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--pie)+4px)] z-40 flex justify-center px-4 md:bottom-7">
                    <button type="button" onClick={() => setPreguntando(true)} className="pulsable pointer-events-auto flex h-[60px] items-center gap-3 rounded-full bg-primary pl-3 pr-7 text-[18px] font-semibold text-primary-foreground shadow-e3">
                        <span className="flex -space-x-3">{van.slice(0, 3).map(g => <img key={g.uid} src={g.foto || g.dibujo} alt="" className="h-10 w-10 rounded-full bg-background object-cover object-top ring-2 ring-primary" />)}</span>
                        {van.length === 1 ? `Preguntar a ${van[0].nombre.split(' ')[0]}` : `Preguntar a los ${van.length}`}
                    </button>
                </div>
            )}
            <HojaPreguntar gente={preguntando ? van : null} texto={mensajeDe(f, hoy)} sobre={sobreFecha({ titulo: mayuscula((faltaDe(f.falta)?.nombre ?? 'Un bolo').replace(/^(un|una) /, '')), fecha: diasDe(f.cuando, hoy).length === 1 ? diasDe(f.cuando, hoy)[0] : undefined, sitio: f.donde })} onCerrar={() => setPreguntando(false)} alPreguntar={() => { setPreguntando(false); setElegidas({ para: '', gente: [] }); navigate('/messages'); }} />

            <NewPostSheet open={pideSubir && !!user} onClose={() => setParams(p => { const n = new URLSearchParams(p); n.delete('subir'); return n; }, { replace: true })} onPosted={cuelga} />
            <Visor posts={datos.posts} artistas={datos.artistas} senal={senal} alQuitar={descuelga} />
        </div>
    );
}
