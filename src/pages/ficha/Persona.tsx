import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { faltaDe } from '../../config/faltas';
import { useAbrirVisor } from '../../hooks/useAbrirVisor';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { traerReacciones, useReacciones } from '../../hooks/useReacciones';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { leerAgenda } from '../../lib/agenda';
import { cuelgaDe } from '../../lib/carteles';
import { descolgar } from '../../lib/descolgar';
import { diasDe, FRASE_VACIA } from '../../lib/frase';
import { hojasPara } from '../../lib/hojas';
import { gentePara, MURO_VACIO, piezasDe, type DatosMuro, type Pieza } from '../../lib/muro';
import { pasar } from '../../lib/pasar';
import { loPedido } from '../../lib/pedido';
import { comoSePide, esSala, fichaDe, mensajeA } from '../../lib/persona';
import { diasHasta } from '../../lib/portada';
import { visto } from '../../lib/vistos';
import { sobreFecha } from '../../lib/trato';
import { anuncioService } from '../../services/anuncioService';
import { getArtistBySlug, getArtistByUserId } from '../../services/artistService';
import { idDeChat } from '../../services/chatService';
import { eventService } from '../../services/eventService';
import { explorarService, type ProviderConFoto } from '../../services/explorarService';
import { claveDe, type Objetivo } from '../../services/interaccionService';
import { postService } from '../../services/postService';
import { getProviderByUserId } from '../../services/providerService';
import { idReelArtista } from '../../services/reelsReales';
import { userService, type PublicUserProfile } from '../../services/userService';
import type { Artist } from '../../types';
import { ciudadCorta, precioBolo } from '../../components/bolos/tablon';
import { HojaPreguntar } from '../../components/escenario/HojaPreguntar';
import { Carta } from '../../components/ficha/Carta';
import { VideoSolo } from '../../components/feed/VideoSolo';
import ReportButton from '../../components/legal/ReportButton';
import { Copias } from '../../components/muro/Copias';
import { Descolgado, Filas, MasEnLaPared, Redondo, Titular, Trazo } from '../../components/muro/Descolgado';
import { Etiqueta, Foto } from '../../components/muro/Foto';
import { Escribiendo, PapelSolo } from '../../components/muro/PapelSolo';
import { Pared } from '../../components/muro/Pared';
import { Celo, PiezaMuro, type Acciones } from '../../components/muro/Piezas';
import { Retrato } from '../../components/muro/Retrato';
import { Taco } from '../../components/muro/Taco';
import { Visor } from '../../components/muro/Visor';
import { AMARILLO, ENLACE, GRIS } from '../../components/ruta/piezas';

/** Quién hay detrás de la dirección. `undefined`: aún no se sabe */
interface Quien { artista?: Artist | null; proveedor?: ProviderConFoto | null; perfil?: PublicUserProfile | null }
const yaVisto = (slug?: string, id?: string): Quien | undefined => {
    const artista = visto('artista', slug ?? id), proveedor = artista ? undefined : visto('tecnico', id), s = artista || proveedor ? undefined : visto('sala', id);
    return artista || proveedor || s ? { artista, proveedor, perfil: s ? { ...s, primaryMode: 'organizer' } : undefined } : undefined;
};
const SITIOS = { bolo: '/publicar', grupo: '/publicar?para=grupo', equipo: '/market/create' };
const enlaceSpotify = (uri: string) => uri.startsWith('spotify:') ? `https://open.spotify.com/${uri.split(':').slice(1).join('/')}` : uri;

export default function FichaPersona() {
    const { slug, id } = useParams(), { user } = useAuth(), [params] = useSearchParams();
    // Tu perfil es otra pantalla; aquí solo se entra a ver cómo te ven
    if (id && id === user?.uid && params.get('vista') !== 'publica') return <Navigate to="/profile" replace />;
    return <LaFicha key={slug ?? id} slug={slug} id={id} />;
}

/** Alguien del muro, descolgado: qué hace, para cuándo lo quieres, a cuánto sale y lo que tiene colgado */
function LaFicha({ slug, id }: { slug?: string; id?: string }) {
    const navigate = useNavigate(), location = useLocation(), hoy = useHoy(), ruta = slug ? `/artist/${slug}` : `/profile/${id}`;
    const [params, setParams] = useSearchParams();
    const { user, userProfile, loading } = useAuth(), uid = user?.uid;
    const [quien, setQuien] = useState<Quien | null | undefined>(() => yaVisto(slug, id));        // null = no hay nadie
    const f = useMemo(() => quien ? fichaDe(quien) : null, [quien]), de = f?.uid, mia = !!uid && uid === de;
    const [suyo, setSuyo] = useState<{ de?: string } & Pick<DatosMuro, 'bolos' | 'posts' | 'anuncios'>>(MURO_VACIO), [todos, setTodos] = useState<DatosMuro>(MURO_VACIO);
    const [cual, setCual] = useState(0), [sinClip, setSinClip] = useState(false), [plato, setPlato] = useState(''), [enviado, setEnviado] = useState(false);
    const reloj = useRef(0);
    useEffect(() => () => window.clearTimeout(reloj.current), []);
    useTitulo(f ? f.nombre : quien === null ? 'Aquí no hay nadie' : undefined);

    useEffect(() => {
        let vivo = true;
        const nada = () => null;
        void (async () => {
            const artista = slug ? await getArtistBySlug(slug) : await getArtistByUserId(id!).catch(nada), cuenta = artista?.userId ?? id;
            if (!cuenta) { if (vivo) setQuien(q => q ?? null); return; }
            const [proveedor, perfil] = await Promise.all([artista ? null : getProviderByUserId(cuenta).catch(nada), userService.getPublicProfile(cuenta).catch(nada)]);
            if (vivo) setQuien(q => artista || proveedor || perfil ? { artista, proveedor: proveedor as ProviderConFoto | null, perfil } : q ?? null);
        })();
        return () => { vivo = false; };
    }, [slug, id]);

    // Lo que ha colgado y los que se le parecen
    const falta = faltaDe(f?.falta), aArtistas = quien?.artista?.id;
    useEffect(() => {
        if (!de) return;
        let vivo = true;
        const nada = () => [];
        void Promise.all([eventService.getEventsByOrganizer(de).catch(nada), postService.byAuthor(de).catch(nada), anuncioService.deUsuario(de).catch(nada)]).then(([bolos, posts, anuncios]) => {
            if (vivo) setSuyo({ de, bolos: bolos.filter(b => !b.cubierto && diasHasta(new Date(), b.date.slice(0, 10)) >= 0).sort((a, b) => a.date.localeCompare(b.date)), posts, anuncios });
        });
        return () => { vivo = false; };
    }, [de]);
    useEffect(() => { if (de && !loading) void traerReacciones(uid ?? null, [...suyo.posts.map(p => `post_${p.id}`), ...(aArtistas ? [`artista_${aArtistas}`] : [])]); }, [de, uid, loading, suyo.posts, aArtistas]);
    useEffect(() => {
        if (!f?.falta) return;
        let vivo = true;
        const nada = () => [], sala = f.falta === 'sala';
        void Promise.all([sala ? [] : explorarService.artistas().catch(nada), sala ? [] : explorarService.tecnicos().catch(nada), sala ? explorarService.salas().catch(nada) : []]).then(([artistas, tecnicos, salas]) => { if (vivo) setTodos({ ...MURO_VACIO, artistas, tecnicos, salas }); });
        return () => { vivo = false; };
    }, [f?.falta]);
    const parecidos = useMemo(() => {
        if (!f || !falta) return [];
        const gente = falta.tipo === 'sala' ? todos.salas.filter(esSala).map(s => ({ clave: `sala_${s.uid}`, uid: s.uid, nombre: s.displayName, foto: s.photoURL, dibujo: falta.objeto, a: `/profile/${s.uid}`, ciudad: ciudadCorta(s.location) })) : gentePara(falta, todos, f.ciudad);
        const otros = gente.filter(g => g.uid !== de && g.uid !== uid);
        return [...otros.filter(g => g.ciudad === f.ciudad), ...otros.filter(g => g.ciudad !== f.ciudad)].slice(0, 6);
    }, [f, falta, todos, de, uid]);

    // ── El día: el que se pidió en el muro, si era uno; a mano, tus fechas y los días que tiene libres ──
    const pedidos = useMemo(() => diasDe(loPedido().cuando, hoy), [hoy]);
    const [dia, setDia] = useState(() => params.get('dia') ?? (pedidos.length === 1 ? pedidos[0] : ''));
    const agenda = useMemo(() => leerAgenda(uid), [uid]);
    const hojas = useMemo(() => hojasPara({ hoy, pedidos: pedidos.slice(0, 3), citas: agenda.citas, estados: f?.estados, max: 6 }), [hoy, pedidos, agenda, f?.estados]);

    // ── Su pared ──
    const { cuenta, gusta, meGusta } = useReacciones(), postulaciones = useMisPostulaciones(), abre = useAbrirVisor();
    const piezas = useMemo(() => piezasDe(suyo), [suyo]);
    const secciones = useMemo(() => [{ id: 'suya', titulo: mia ? 'Lo que tienes colgado' : `La pared de ${f?.trato ?? ''}`, piezas, protagonista: piezas.length <= 5 }], [piezas, mia, f?.trato]);
    const acciones = useMemo<Acciones>(() => ({
        ver: p => { if (p.tipo === 'post') abre(p.p.mediaType === 'video' ? 'reel' : 'foto', p.p.id); },
        abrir: () => { /* su enlace ya lleva */ }, elegir: () => { /* aquí no se elige */ },
        gustar: (p, on) => { if (p.tipo === 'post') void meGusta({ tipo: 'post', refId: p.p.id, duenioId: p.p.authorId }, on); },
        apuntarme: e => {
            const a = `/eventos/${e.id}?apuntarme=1`, papel = document.querySelector<HTMLElement>(`[data-clave="${CSS.escape(`bolo_${e.id}`)}"] .colgado`);
            if (papel) descolgar(papel, a, () => navigate(a)); else navigate(a);
        },
    }), [abre, meGusta, navigate]);
    const pieza = useCallback((p: Pieza) => <PiezaMuro p={p} acciones={acciones} likes={cuenta(p.clave).likes} gusta={gusta(p.clave)} frase={FRASE_VACIA} hoy={hoy} colgarEn={SITIOS} mia={mia} estado={p.tipo === 'bolo' || p.tipo === 'nota' ? postulaciones?.get(p.e.id) : undefined} />, [acciones, cuenta, gusta, hoy, mia, postulaciones]);

    if (quien === undefined) return <Descolgado ruta={ruta} papel={<PapelSolo />} ocupado><Escribiendo /></Descolgado>;
    if (!f || (!f.publica && !mia)) return (
        <Descolgado ruta={ruta} papel={<PapelSolo texto={f ? 'Está en privado' : 'Aquí no hay nadie'} />}>
            <Titular>{f ? 'Esta ficha está en privado.' : 'Aquí no hay nadie.'}</Titular>
            <p className="mt-4 text-[19px] leading-snug text-foreground/80">{f ? 'Solo la ve su dueño hasta que la publique.' : 'Puede que haya borrado su cuenta o que el enlace esté mal.'}</p>
            <Link to="/muro/musico" className={`${AMARILLO} mt-7`}>Ver quién hay</Link>
        </Descolgado>
    );

    const clip = !sinClip && quien?.artista?.clipUrl, conDia = f.clase === 'musico' || f.clase === 'tecnico', foto = f.fotos[cual];
    const corazon: Objetivo | null = quien?.artista ? { tipo: 'artista', refId: quien.artista.id, duenioId: f.uid } : null, claveCorazon = corazon ? claveDe(corazon) : '', puesto = !!corazon && gusta(claveCorazon), cuantos = cuenta(claveCorazon).likes;
    const elPlato = f.carta.find(p => p.id === plato), cita = dia ? agenda.citas.find(c => c.fecha === dia && c.tipo !== 'tarea') : undefined;
    const compartir = () => void pasar({ titulo: f.nombre, texto: f.frase, ruta });
    const preguntar = () => setParams({ preguntar: '1', ...(dia ? { dia } : {}) }, { replace: true, preventScrollReset: true });
    const cierraPregunta = () => setParams(dia ? { dia } : {}, { replace: true, preventScrollReset: true });
    // Se rodea en la carta y, con el redondel puesto, sale la pregunta
    const pedirPlato = (pid: string) => {
        setPlato(pid);
        window.clearTimeout(reloj.current);
        reloj.current = window.setTimeout(preguntar, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520);
    };
    const accion = mia ? <Link to={f.clase === 'musico' ? '/panel/perfil' : f.clase === 'tecnico' || f.clase === 'tienda' ? '/panel/perfil-tecnico' : '/panel/perfil-organizador'} className={`${AMARILLO} max-md:flex-1`}>Retocar mi ficha</Link>
        : enviado ? <Link to={`/messages?chat=${idDeChat(uid!, f.uid)}`} className={`${GRIS} max-md:flex-1`}>Ver la conversación</Link>
            : f.clase === 'persona' ? <Link to={`/messages?userId=${f.uid}`} className={`${AMARILLO} max-md:flex-1`}>Escribir a {f.trato}</Link>
                : <button type="button" onClick={preguntar} className={`${AMARILLO} max-md:flex-1`}>{comoSePide(f, conDia ? dia : '')}</button>;
    const cerca = parecidos.filter(g => g.ciudad === f.ciudad).length >= 3;

    return (
        <Descolgado ruta={ruta}
            papel={<>
                <div className="colgado es-ficha retrato-grande" style={cuelgaDe(quien?.artista ? `artista_${quien.artista.id}` : f.uid, 1.8) as CSSProperties}>
                    <span aria-hidden className="colgado-sombra" />
                    <Foto key={foto} src={foto} dibujo={f.dibujo} nombre={f.ciudad || f.nombre} hueco={clip || conDia ? '0.88' : '1'} prioridad>
                        {clip && cual === 0 && <VideoSolo src={clip} poster={f.poster || foto} onFallo={() => setSinClip(true)} />}
                        {clip && cual === 0 && <button type="button" onClick={() => abre('reel', idReelArtista(quien!.artista!))} aria-label={`Ver el vídeo de ${f.nombre}`} />}
                    </Foto>
                    <Celo clave={f.uid} />
                    {f.precio && <Etiqueta cifra={precioBolo(f.precio)} nota={f.carta.length === 1 && !quien?.artista?.priceFrom ? undefined : 'desde'} />}
                </div>
                <Copias fotos={f.fotos} cual={cual} de={f.nombre} alElegir={setCual} />
            </>}
            arriba={<>
                <Redondo onClick={compartir} etiqueta="Compartir"><Trazo n="compartir" /></Redondo>
                {corazon && !mia && <Redondo onClick={() => void meGusta(corazon, !puesto)} activo={puesto} etiqueta={`Me gusta ${f.nombre}`}><Trazo n="corazon" lleno={puesto} /></Redondo>}
            </>}
            barra={<>{f.precio && !dia && !mia && !enviado ? <span className="shrink-0 pr-1 text-[15px] leading-tight text-muted-foreground">desde<b className="block text-[21px] font-extrabold tracking-tight text-foreground">{precioBolo(f.precio)}</b></span> : null}{accion}</>}
            abajo={<>
                {piezas.length > 0 && <div className="mt-16 md:mt-28"><Pared secciones={secciones} pieza={pieza} visita={location.key} /></div>}
                {parecidos.length > 0 && !mia && <MasEnLaPared titulo={`Más ${falta!.varios === 'DJs' ? 'DJs' : falta!.varios.toLowerCase()}${cerca ? ` en ${f.ciudad}` : ''}`}>{parecidos.map(g => <Retrato key={g.clave} clave={g.clave} nombre={g.nombre} src={g.foto} dibujo={g.dibujo} a={g.a} hueco="0.9" />)}</MasEnLaPared>}
            </>}>
            <Titular>{f.nombre}</Titular>
            <p className="mt-4 max-w-[34em] text-[19px] leading-[1.4] text-foreground text-balance md:mt-5 md:text-[21px]">{f.frase}</p>
            {(f.resenas || f.revisada) && <p className="mt-2 text-[17px] font-semibold text-foreground">{[f.resenas, f.revisada && 'Ficha verificada'].filter(Boolean).join('. ')}</p>}
            <div role="status">
                {mia ? <p className="mt-5 text-[21px] font-bold leading-snug tracking-tight text-foreground md:text-[24px]">{f.publica ? 'Así te ve la gente.' : 'Está en privado: solo la ves tú.'}</p>
                    : enviado && <p className="mt-5 text-[21px] font-bold leading-snug tracking-tight text-foreground md:text-[24px]">Preguntado. Ahora le toca a {f.trato}.</p>}
            </div>
            {conDia && !mia && !enviado && <Taco titulo={f.varios ? '¿Para cuándo los quieres?' : '¿Para cuándo?'} hojas={hojas} elegida={dia} hoy={hoy} alElegir={setDia} />}

            <div className="mt-8 hidden flex-wrap items-center gap-x-7 gap-y-3 md:flex">
                {accion}
                {corazon && !mia && <button type="button" onClick={() => void meGusta(corazon, !puesto)} aria-pressed={puesto} className="inline-flex h-11 items-center gap-2 text-[17px] font-semibold text-foreground/80 hover:text-foreground"><Trazo n="corazon" lleno={puesto} />{cuantos > 0 ? `Me gusta, ${cuantos}` : 'Me gusta'}</button>}
                <button type="button" onClick={compartir} className="inline-flex h-11 items-center gap-2 text-[17px] font-semibold text-foreground/80 hover:text-foreground"><Trazo n="compartir" />Compartir</button>
            </div>

            {f.carta.length > 0 && <Carta platos={f.carta} elegido={plato} alElegir={mia || enviado ? undefined : p => pedirPlato(p.id)} />}
            {f.bio && <p className="mt-10 max-w-[58ch] whitespace-pre-line break-words text-[18px] leading-[1.55] text-foreground md:mt-12 md:text-[19px]">{f.bio}</p>}
            <Filas filas={f.filas} className="mt-9" />
            {(f.videos.length > 0 || f.spotify) && (
                <ul className="mt-6 flex flex-wrap gap-x-7">
                    {f.videos.map(v => <li key={v.url}><a href={v.url} target="_blank" rel="noopener noreferrer" className={ENLACE}>{v.titulo}</a></li>)}
                    {f.spotify && <li><a href={enlaceSpotify(f.spotify)} target="_blank" rel="noopener noreferrer" className={ENLACE}>Escuchar en Spotify</a></li>}
                </ul>
            )}
            {!mia && <p className="mt-7 text-[15px] text-muted-foreground"><ReportButton targetType="user" targetId={f.uid} variant="text" /></p>}

            <Visor posts={suyo.posts} artistas={quien?.artista ? [quien.artista] : []} alQuitar={p => setSuyo(s => ({ ...s, posts: s.posts.filter(x => x.id !== p.id) }))} />
            <HojaPreguntar gente={params.has('preguntar') && !mia && !enviado ? [{ uid: f.uid, nombre: f.nombre, foto: f.fotos[0] }] : null}
                sobre={sobreFecha({ titulo: elPlato?.nombre ?? cita?.titulo ?? (f.clase === 'tecnico' ? 'Técnico' : 'Un bolo'), fecha: conDia ? dia : undefined, precio: elPlato?.precio ?? undefined })}
                texto={mensajeA(f, { fecha: conDia ? dia : undefined, plato: elPlato, para: conDia ? cita?.titulo : undefined, organizo: userProfile?.primaryMode === 'organizer' })}
                onCerrar={cierraPregunta} alPreguntar={() => { cierraPregunta(); setEnviado(true); }} />
        </Descolgado>
    );
}

