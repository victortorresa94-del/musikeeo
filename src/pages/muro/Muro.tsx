import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { faltaDe } from '../../config/faltas';
import { useHoy } from '../../hooks/useRuta';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { useTitulo } from '../../hooks/useTitulo';
import { afinar, cuantosPuestos, escribirAfinado, facetasDe, leerAfinado, sePuedeAfinar, type Afinado } from '../../lib/afinar';
import { aMuro, decirCuando, deMuro, type Frase } from '../../lib/frase';
import { ciudadesDe, componer, mensajeDe, type Hueco, type Persona, type Pieza } from '../../lib/muro';
import { cn } from '../../lib/utils';
import { BotonHoja, Hoja } from '../../components/cancionero/Hoja';
import { HojaPreguntar } from '../../components/escenario/HojaPreguntar';
import { HojaComentarios, type DestinoComentarios } from '../../components/feed/HojaComentarios';
import { NewPostSheet } from '../../components/feed/NewPostSheet';
import { PieLegal } from '../../components/layout/PieLegal';
import { Afinar } from '../../components/muro/Afinar';
import { FotoGrande } from '../../components/muro/FotoGrande';
import { FraseMuro } from '../../components/muro/Frase';
import { Pared } from '../../components/muro/Pared';
import { PiezaEnBlanco, PiezaMuro, type Acciones } from '../../components/muro/Piezas';
import { claveDe, type Objetivo } from '../../services/interaccionService';
import { claveDeReel, idReelArtista, objetivoDeReel, reelsDe } from '../../services/reelsReales';
import type { Post } from '../../types';
import type { Reel } from '../../types/reels';
import ReelsViewer from '../reels/ReelsViewer';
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
    const { uid, cargando, datos, senal, meGusta, mueve, cuelga, quita, denuncia, cuenta, gusta } = useMuro();
    const postulaciones = useMisPostulaciones();

    const f = useMemo(() => deMuro(que, params), [que, params]);
    const falta = faltaDe(f.falta), deGente = falta?.tipo === 'gente';
    const ciudades = useMemo(() => ciudadesDe(datos), [datos]);
    const af = useMemo(() => leerAfinado(params), [params]), fac = useMemo(() => facetasDe(falta, datos), [falta, datos]);
    const compon = useCallback((a: Afinado) => componer(f, afinar(datos, a, falta), hoy, a.orden !== 'encaja'), [f, datos, falta, hoy]);
    const pared = useMemo(() => compon(af), [compon, af]);
    // Lo que se ha encontrado, escrito a mano encima de lo primero
    const secciones = useMemo(() => cargando ? BLANCO : pared.secciones.map((s, i) => i ? s : { ...s, titulo: s.titulo && pared.resumen ? pared.resumen : s.titulo || pared.resumen }), [pared, cargando]);
    // Lo afinado se queda mientras se busque lo mismo
    const pide = useCallback((x: Frase) => {
        const a = aMuro(x), [ruta, p] = a.split('?');
        navigate(x.falta === f.falta ? `${ruta}?${escribirAfinado(af, new URLSearchParams(p))}` : a, { replace: true });
    }, [navigate, f.falta, af]);
    const afina = useCallback((a: Afinado) => navigate(`${aMuro(f).split('?')[0]}?${escribirAfinado(a, new URLSearchParams(aMuro(f).split('?')[1]))}`, { replace: true }), [navigate, f]);
    useTitulo([falta?.varios ?? 'El muro', f.donde && `en ${f.donde}`, f.cuando && `para ${decirCuando(f.cuando, hoy)}`].filter(Boolean).join(' '));

    // La pared llega hasta arriba: la cabecera va sin fondo mientras no se baja
    const arriba = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const raiz = document.documentElement, e = arriba.current;
        raiz.dataset.fondo = 'pared';
        const ojo = new IntersectionObserver(([x]) => { if (x.isIntersecting) raiz.dataset.escena = 'pared'; else delete raiz.dataset.escena; });
        if (e) ojo.observe(e);
        return () => { ojo.disconnect(); delete raiz.dataset.escena; delete raiz.dataset.fondo; };
    }, []);

    // ─── Elegir a varios y preguntarles a la vez ────────────────────────────
    const [elegidas, setElegidas] = useState<{ para: string; gente: Persona[] }>({ para: '', gente: [] });
    const para = `${f.falta}|${f.cuando}|${f.donde}`, van = useMemo(() => elegidas.para === para ? elegidas.gente : [], [elegidas, para]);
    const [preguntando, setPreguntando] = useState(false);
    const elegir = useCallback((g: Persona) => setElegidas(e => {
        const gente = e.para === para ? e.gente : [];
        return { para, gente: gente.some(x => x.uid === g.uid) ? gente.filter(x => x.uid !== g.uid) : [...gente, g] };
    }), [para]);

    // ─── Ver un vídeo (?reel=) o una foto (?foto=) ──────────────────────────
    const abre = useCallback((campo: 'reel' | 'foto', id: string) => setParams(p => { const n = new URLSearchParams(p); n.set(campo, id); return n; }, { preventScrollReset: true }), [setParams]);
    const quitaParam = useCallback((campo: string) => {
        // Si se abrió desde aquí, «atrás» de verdad; si se llegó con el enlace, se quita el parámetro
        if (location.key !== 'default') navigate(-1);
        else setParams(p => { const n = new URLSearchParams(p); n.delete(campo); return n; }, { replace: true });
    }, [location.key, navigate, setParams]);
    const reel = params.get('reel'), foto = params.get('foto');
    const reels = useMemo(() => reel ? reelsDe(datos.posts, datos.artistas).map(r => { const c = cuenta(claveDeReel(r)); return { ...r, likes: c.likes, comments: c.comentarios }; }) : [], [reel, datos, cuenta]);
    const cual = reels.findIndex(r => r.id === reel), gustanReels = useMemo(() => new Set(reels.filter(r => gusta(claveDeReel(r))).map(r => r.id)), [reels, gusta]);
    const laFoto = foto ? datos.posts.find(p => p.id === foto) : undefined;
    const [comentarios, setComentarios] = useState<DestinoComentarios | null>(null);
    const cerrarComentarios = useCallback(() => setComentarios(null), []);
    const [mas, setMas] = useState<{ p: Post; seguro?: boolean } | null>(null);
    const cerrarMas = useCallback(() => setMas(null), []);
    const masDe = useCallback((r: Reel) => { const p = datos.posts.find(x => x.id === r.id); if (p) setMas({ p }); }, [datos.posts]);

    const acciones = useMemo<Acciones>(() => ({
        ver: p => {
            senal(p.clave, 'abrir');
            if (p.tipo === 'post') abre(p.p.mediaType === 'video' ? 'reel' : 'foto', p.p.id);
            if (p.tipo === 'gente') { const a = datos.artistas.find(x => `artista_${x.id}` === p.clave); if (a) abre('reel', idReelArtista(a)); }
        },
        abrir: p => senal(p.clave, p.tipo === 'gente' || p.tipo === 'post' ? 'perfil' : 'abrir'),
        gustar: (p, on) => { const o = objetivoDe(p); if (o) void meGusta(o, on); },
        elegir,
        apuntarme: e => navigate(`/eventos/${e.id}?postularme=1`),
    }), [senal, abre, datos.artistas, meGusta, elegir, navigate]);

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
            <div aria-hidden className="pared" />
            <div ref={arriba} aria-hidden className="absolute left-0 top-0 h-6 w-px" />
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
            <div className="pt-7 md:pt-10"><Pared secciones={secciones} pieza={pieza} alVer={cargando ? undefined : alVer} /></div>
            {!cargando && <PieLegal className="mt-16 md:mt-24" />}

            {van.length > 0 && !preguntando && (
                <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--pie)+4px)] z-40 flex justify-center px-4 md:bottom-7">
                    <button type="button" onClick={() => setPreguntando(true)} className="pulsable pointer-events-auto flex h-[60px] items-center gap-3 rounded-full bg-primary pl-3 pr-7 text-[18px] font-semibold text-primary-foreground shadow-e3">
                        <span className="flex -space-x-3">{van.slice(0, 3).map(g => <img key={g.uid} src={g.foto || g.dibujo} alt="" className="h-10 w-10 rounded-full bg-background object-cover object-top ring-2 ring-primary" />)}</span>
                        {van.length === 1 ? `Preguntar a ${van[0].nombre.split(' ')[0]}` : `Preguntar a los ${van.length}`}
                    </button>
                </div>
            )}
            <HojaPreguntar gente={preguntando ? van : null} texto={mensajeDe(f, hoy)} onCerrar={() => setPreguntando(false)} alPreguntar={() => { setPreguntando(false); setElegidas({ para: '', gente: [] }); navigate('/messages'); }} />

            <NewPostSheet open={pideSubir && !!user} onClose={() => setParams(p => { const n = new URLSearchParams(p); n.delete('subir'); return n; }, { replace: true })} onPosted={cuelga} />
            <FotoGrande post={laFoto} gusta={!!laFoto && gusta(`post_${laFoto.id}`)} cuenta={cuenta(`post_${foto}`)} mia={!!laFoto && laFoto.authorId === uid} onCerrar={() => quitaParam('foto')}
                onGustar={(p, on) => void meGusta({ tipo: 'post', refId: p.id, duenioId: p.authorId }, on)} onComentar={p => setComentarios({ objetivo: { tipo: 'post', refId: p.id, duenioId: p.authorId }, titulo: p.authorName })}
                onQuitar={p => { quitaParam('foto'); void quita(p); }} onDenunciar={p => void denuncia(p)} />
            <Hoja abierta={!!mas} onCerrar={cerrarMas} titulo={mas ? `Vídeo de ${mas.p.authorName}` : ''} derecha={<BotonHoja onClick={cerrarMas}>Cerrar</BotonHoja>}>
                {mas && (
                    <div className="px-4 pb-6 pt-2">
                        <button type="button" className="pulsable h-[52px] w-full rounded-[14px] bg-fill text-[17px] font-semibold text-destructive" onClick={() => {
                            if (mas.p.authorId !== uid) { void denuncia(mas.p); cerrarMas(); } else if (!mas.seguro) setMas({ ...mas, seguro: true }); else { cerrarMas(); quitaParam('reel'); void quita(mas.p); }
                        }}>{mas.p.authorId !== uid ? 'Denunciar este vídeo' : mas.seguro ? 'Sí, quitarlo para siempre' : 'Quitar este vídeo'}</button>
                    </div>
                )}
            </Hoja>
            <HojaComentarios destino={comentarios} onCerrar={cerrarComentarios} onComentado={d => { const c = claveDe(d.objetivo); mueve(c, 'comentarios', 1); senal(c, 'comentar'); }} onBorrado={d => mueve(claveDe(d.objetivo), 'comentarios', -1)} />
            {createPortal(
                <AnimatePresence>
                    {reel && cual >= 0 && (
                        <ReelsViewer key="visor" reels={reels} initialIndex={cual} onClose={() => quitaParam('reel')} likedIds={gustanReels}
                            onLike={(r: Reel, on: boolean) => void meGusta(objetivoDeReel(r), on)} onComentar={(r: Reel) => setComentarios({ objetivo: objetivoDeReel(r), titulo: r.authorName })} onMas={masDe}
                            onSenal={(r: Reel, s) => senal(claveDeReel(r), s)} />
                    )}
                </AnimatePresence>, document.body)}
        </div>
    );
}
