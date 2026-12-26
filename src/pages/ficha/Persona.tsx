import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { InvitaAvisos } from '../../components/avisos/InvitaAvisos';
import { ciudadCorta, precioBolo } from '../../components/bolos/tablon';
import { HojaPreguntar } from '../../components/escenario/HojaPreguntar';
import { Carta } from '../../components/ficha/Carta';
import { FONDOS_CARTA, objetoDePlato } from '../../components/ficha/carta';
import { Dias } from '../../components/ficha/Dias';
import { Fotos } from '../../components/ficha/Fotos';
import { ConNombre, Filas, Marco, MarcoEnBlanco, Nombre, Parte, Precio, Redondo } from '../../components/ficha/Marco';
import { Videos } from '../../components/ficha/Videos';
import { Visor } from '../../components/feed/Visor';
import ReportButton from '../../components/legal/ReportButton';
import { PieLegal } from '../../components/layout/PieLegal';
import { Vacio } from '../../components/tarjetas/Controles';
import { TarjetaPieza } from '../../components/tarjetas/TarjetaPieza';
import { TarjetaAnuncio, TarjetaBolo, TarjetaGente, TarjetaSala, TarjetaSeBusca } from '../../components/tarjetas/Tarjetas';
import { Tira } from '../../components/tarjetas/Tira';
import { AMARILLO, ENLACE, ENTRADA, GRIS } from '../../components/ui/estilos';
import { aPublicar, faltaDe } from '../../config/faltas';
import { useAuth } from '../../context/AuthContext';
import { useAbrirVisor } from '../../hooks/useAbrirVisor';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { traerReacciones, useReacciones } from '../../hooks/useReacciones';
import { useHoy } from '../../hooks/useHoy';
import { useTitulo } from '../../hooks/useTitulo';
import { leerAgenda } from '../../lib/agenda';
import { diasHasta } from '../../lib/dias';
import { AVISO_EJEMPLO } from '../../lib/ejemplo';
import { diasDe } from '../../lib/frase';
import { elDiaDe, hojasPara } from '../../lib/hojas';
import { dePost, esNota, gentePara, OFERTA_VACIA, type DatosOferta } from '../../lib/oferta';
import { pasar } from '../../lib/pasar';
import { loPedido } from '../../lib/pedido';
import { comoSePide, esSala, fichaDe, mensajeA } from '../../lib/persona';
import { minuscula } from '../../lib/texto';
import { sobreFecha } from '../../lib/trato';
import { cn } from '../../lib/utils';
import { visto } from '../../lib/vistos';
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

/** Quién hay detrás de la dirección. `undefined`: aún no se sabe */
interface Quien { artista?: Artist | null; proveedor?: ProviderConFoto | null; perfil?: PublicUserProfile | null }
const yaVisto = (slug?: string, id?: string): Quien | undefined => {
    const artista = visto('artista', slug ?? id), proveedor = artista ? undefined : visto('tecnico', id), s = artista || proveedor ? undefined : visto('sala', id);
    return artista || proveedor || s ? { artista, proveedor, perfil: s ? { ...s, primaryMode: 'organizer' } : undefined } : undefined;
};
const enlaceSpotify = (uri: string) => uri.startsWith('spotify:') ? `https://open.spotify.com/${uri.split(':').slice(1).join('/')}` : uri;

export default function FichaPersona() {
    const { slug, id } = useParams(), { user } = useAuth(), [params] = useSearchParams();
    // Tu perfil es otra pantalla; aquí solo se entra a ver cómo te ven
    if (id && id === user?.uid && params.get('vista') !== 'publica') return <Navigate to="/profile" replace />;
    return <LaFicha key={slug ?? id} slug={slug} id={id} />;
}

/** La ficha de una banda, un técnico, una sala o quien sea. Como la de un restaurante: sus fotos, su
 *  carta, se elige, se dice para cuándo y se pide */
function LaFicha({ slug, id }: { slug?: string; id?: string }) {
    const hoy = useHoy(), ruta = slug ? `/artist/${slug}` : `/profile/${id}`;
    const [params, setParams] = useSearchParams();
    const { user, userProfile, loading } = useAuth(), uid = user?.uid;
    const [quien, setQuien] = useState<Quien | null | undefined>(() => yaVisto(slug, id));        // null = no hay nadie
    const f = useMemo(() => quien ? fichaDe(quien) : null, [quien]), de = f?.uid, mia = !!uid && uid === de;
    const [suyo, setSuyo] = useState<{ de?: string } & Pick<DatosOferta, 'bolos' | 'posts' | 'anuncios'>>(OFERTA_VACIA), [todos, setTodos] = useState<DatosOferta>(OFERTA_VACIA);
    const [plato, setPlato] = useState(() => params.get('plato') ?? ''), [enviado, setEnviado] = useState(false), [toda, setToda] = useState(false);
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

    // Lo que ha publicado y los que se le parecen
    const falta = faltaDe(f?.falta), aArtistas = quien?.artista?.id;
    useEffect(() => {
        if (!de) return;
        let vivo = true;
        const nada = () => [];
        void Promise.all([eventService.getEventsByOrganizer(de).catch(nada), postService.byAuthor(de).catch(nada), anuncioService.deUsuario(de).catch(nada)]).then(([bolos, posts, anuncios]) => {
            if (vivo) setSuyo({ de, bolos: bolos.filter(b => !b.cubierto && (b.sinDia || diasHasta(new Date(), b.date.slice(0, 10)) >= 0)).sort((a, b) => a.date.localeCompare(b.date)), posts, anuncios });
        });
        return () => { vivo = false; };
    }, [de]);
    useEffect(() => { if (de && !loading) void traerReacciones(uid ?? null, [...suyo.posts.map(p => `post_${p.id}`), ...(aArtistas ? [`artista_${aArtistas}`] : [])]); }, [de, uid, loading, suyo.posts, aArtistas]);
    useEffect(() => {
        if (!f?.falta) return;
        let vivo = true;
        const nada = () => [], sala = f.falta === 'sala';
        void Promise.all([sala ? [] : explorarService.artistas().catch(nada), sala ? [] : explorarService.tecnicos().catch(nada), sala ? explorarService.salas().catch(nada) : []]).then(([artistas, tecnicos, salas]) => { if (vivo) setTodos({ ...OFERTA_VACIA, artistas, tecnicos, salas }); });
        return () => { vivo = false; };
    }, [f?.falta]);
    const parecidos = useMemo(() => {
        if (!f || !falta) return { gente: [], salas: [] };
        const primero = <T extends { ciudad: string }>(xs: T[]) => [...xs.filter(x => x.ciudad === f.ciudad), ...xs.filter(x => x.ciudad !== f.ciudad)].slice(0, 10);
        if (falta.tipo === 'sala') return { gente: [], salas: primero(todos.salas.filter(s => esSala(s) && s.uid !== de && s.uid !== uid).map(s => ({ s, ciudad: ciudadCorta(s.location) }))).map(x => x.s) };
        return { gente: primero(gentePara(falta, todos, f.ciudad).filter(g => g.uid !== de && g.uid !== uid)), salas: [] };
    }, [f, falta, todos, de, uid]);

    // ── El día: el que se buscaba, si era uno; a mano, tus fechas y los días que tiene libres ──
    const pedidos = useMemo(() => diasDe(loPedido().cuando, hoy), [hoy]);
    const [dia, setDia] = useState(() => params.get('dia') ?? (pedidos.length === 1 ? pedidos[0] : ''));
    // Dónde es: lo que se buscaba o lo que ya dice tu agenda ese día, hasta que se escriba otra cosa
    const [donde, setDonde] = useState<string | null>(() => params.get('donde') ?? (loPedido().donde || null));
    const agenda = useMemo(() => leerAgenda(uid), [uid]);
    const hojas = useMemo(() => hojasPara({ hoy, pedidos: pedidos.slice(0, 3), citas: agenda.citas, estados: f?.estados, max: 7 }), [hoy, pedidos, agenda, f?.estados]);
    const { cuenta, gusta, meGusta } = useReacciones(), postulaciones = useMisPostulaciones(), abre = useAbrirVisor();

    if (quien === undefined) return <MarcoEnBlanco vuelve="/explorar/banda" />;
    if (!f || (!f.publica && !mia)) return (
        <div className="lado pt-16 md:pt-10"><Vacio objeto="/images/figuras/micro.webp" titulo={f ? 'Esta ficha está en privado' : 'Aquí no hay nadie'} a="/explorar/banda" boton="Ver quién hay">{f ? 'Solo la ve su dueño hasta que la publique.' : 'Puede que haya borrado su cuenta o que el enlace esté mal.'}</Vacio></div>
    );

    // De una ficha de ejemplo no se pide nada: se mira, y se publica lo que se busca
    const muestra = f.ejemplo && !mia, sePide = !mia && !enviado && !muestra;
    const conDia = f.clase === 'musico' || f.clase === 'tecnico', clip = quien?.artista?.clipUrl;
    const corazon: Objetivo | null = quien?.artista ? { tipo: 'artista', refId: quien.artista.id, duenioId: f.uid } : null, claveCorazon = corazon ? claveDe(corazon) : '', puesto = !!corazon && gusta(claveCorazon), cuantos = cuenta(claveCorazon).likes;
    const elPlato = f.carta.find(p => p.id === plato), cita = dia ? agenda.citas.find(c => c.fecha === dia && c.tipo !== 'tarea') : undefined, sitio = conDia ? donde ?? cita?.lugar ?? '' : '';
    const compartir = () => void pasar({ titulo: f.nombre, texto: f.frase, ruta }), alCorazon = () => { if (corazon) void meGusta(corazon, !puesto); };
    // Se pide desde la propia ficha o al llegar con `?pedir=1` (el Feed). Qué y cuándo van en la dirección: si hay que entrar, al volver siguen puestos
    const abierta = (params.has('preguntar') || params.has('pedir')) && sePide;
    const pedir = () => setParams({ pedir: '1', ...(dia ? { dia } : {}), ...(plato ? { plato } : {}) }, { replace: true, preventScrollReset: true });
    const alDia = (d: string) => { setDia(d); if (abierta) setParams({ pedir: '1', ...(d ? { dia: d } : {}), ...(plato ? { plato } : {}) }, { replace: true, preventScrollReset: true }); };
    const cierra = () => setParams({}, { replace: true, preventScrollReset: true });
    const cifra = elPlato?.precio ?? null, texto = !conDia ? comoSePide(f) : cifra ? `Pedir · ${precioBolo(cifra)}` : 'Pedir';
    const accion = (clase = '') => mia ? <Link to={f.clase === 'musico' ? '/panel/perfil' : f.clase === 'tecnico' || f.clase === 'tienda' ? '/panel/perfil-tecnico' : '/panel/perfil-organizador'} className={cn(AMARILLO, clase)}>Editar mi ficha</Link>
        : enviado ? <Link to={`/messages?chat=${idDeChat(uid!, f.uid)}`} className={cn(GRIS, clase)}>Ver cómo va</Link>
            : muestra ? <Link to={aPublicar(f.falta, { donde: f.ciudad })} className={cn(AMARILLO, clase)}>Publicar lo que buscas</Link>
                : f.clase === 'persona' ? <Link to={`/messages?userId=${f.uid}`} className={cn(AMARILLO, clase)}>Escribir a {f.trato}</Link>
                    : <button type="button" onClick={pedir} className={cn(AMARILLO, clase)}>{texto}</button>;
    const alPlato = (pid: string) => setPlato(p => p === pid ? '' : pid);
    const videos = suyo.posts.filter(p => p.mediaType === 'video'), fotos = suyo.posts.filter(p => p.mediaType !== 'video'), larga = f.bio.length > 420;
    const bolos = suyo.bolos.filter(e => !esNota(e)), notas = suyo.bolos.filter(esNota), cerca = parecidos.gente.filter(g => g.ciudad === f.ciudad).length >= 3;

    const precio = f.precio ? <Precio antes={f.carta.length === 1 && !quien?.artista?.priceFrom ? undefined : 'desde'} cifra={precioBolo(f.precio)} /> : null;
    const elegido = elPlato && (
        <p className="mt-4 flex items-center gap-3 rounded-[18px] bg-fill p-2.5 pr-4">
            <span className={cn('relative h-12 w-12 shrink-0 overflow-hidden rounded-[13px]', FONDOS_CARTA[f.carta.indexOf(elPlato) % FONDOS_CARTA.length])}><img src={objetoDePlato(elPlato.nombre, f.dibujo)} alt="" className="absolute inset-0 m-auto h-[84%] w-[84%] object-contain" /></span>
            <span className="min-w-0 flex-1 truncate text-[16px] font-semibold text-foreground">{elPlato.nombre}</span><span className="shrink-0 text-[16px] font-bold text-foreground">{elPlato.precio ? precioBolo(elPlato.precio) : 'A hablar'}</span>
        </p>
    );

    return (
        <Marco vuelve={falta?.tipo === 'sala' ? '/explorar/sala' : `/explorar/${falta?.id ?? 'banda'}`}
            fotos={<Fotos fotos={f.fotos} figura={f.dibujo} clave={quien?.artista ? `artista_${quien.artista.id}` : f.uid} de={f.nombre} cara={conDia} video={clip ? { src: clip, poster: f.poster || f.fotos[0], alVer: () => abre('reel', idReelArtista(quien!.artista!)) } : undefined} />}
            arriba={<><Redondo n="enviar" onClick={compartir} etiqueta="Compartir" />{corazon && !mia && <Redondo n="corazon" onClick={alCorazon} puesto={puesto} etiqueta={`Me gusta ${f.nombre}`} />}</>}
            cabeza={<>
                <Nombre>{f.nombre}</Nombre>
                <p className="mt-2 text-[17px] leading-[1.4] text-foreground/80">{f.frase}</p>
                {(f.resenas || f.revisada) && <p className="mt-2 text-[16px] font-semibold text-foreground">{[f.resenas, f.revisada && 'Ficha verificada'].filter(Boolean).join(' · ')}</p>}
                <div role="status">
                    {mia ? <p className="mt-4 rounded-[16px] bg-pastel-cielo px-4 py-3 text-[16px] font-semibold leading-snug text-foreground">{f.publica ? 'Así te ve la gente.' : 'Está en privado: solo la ves tú.'}</p>
                        : muestra ? <p className="mt-4 rounded-[16px] bg-fill px-4 py-3 text-[16px] font-semibold leading-snug text-foreground">{AVISO_EJEMPLO}</p>
                            : enviado && <p className="mt-4 rounded-[16px] bg-pastel-menta px-4 py-3 text-[16px] font-semibold leading-snug text-foreground">Pedido enviado. {f.trato} te {f.varios ? 'contestan' : 'contesta'} en Mensajes.</p>}
                </div>
                {enviado && <InvitaAvisos pregunta={`¿Te avisamos cuando ${f.varios ? 'contesten' : 'conteste'}?`} className="mt-3" />}
            </>}
            lado={<>
                {precio && <div className="mt-6">{precio}</div>}
                {elegido}
                {conDia && sePide && <div className="mt-6"><p className="mb-3 text-[16px] font-bold text-foreground">¿Para cuándo?</p><Dias titulo="¿Para cuándo?" reja hojas={hojas} elegida={dia} hoy={hoy} alElegir={alDia} /></div>}
                {accion('mt-6 w-full')}
                <div className="mt-3 flex gap-2.5">{corazon && !mia && <ConNombre n="corazon" puesto={puesto} onClick={alCorazon}>{cuantos > 0 ? cuantos : 'Me gusta'}</ConNombre>}<ConNombre n="enviar" onClick={compartir}>Compartir</ConNombre></div>
                {conDia && sePide && <p className="mt-4 text-center text-[14px] leading-snug text-muted-foreground">Pedir es gratis y no te compromete a nada.</p>}
            </>}
            barra={<>
                {sePide && (elPlato ? <span className="min-w-0"><span className="block truncate text-[15px] font-semibold text-foreground">{elPlato.nombre}</span><span className="block truncate text-[14px] text-muted-foreground">{dia ? elDiaDe(dia, true) : 'Elige el día al pedir'}</span></span> : precio && <span className="shrink-0">{precio}</span>)}
                {accion(cn('shrink-0', !(sePide && (elPlato || precio)) && 'w-full'))}
            </>}
            abajo={<>
                {bolos.length > 0 && <Tira className="mt-12 md:mt-16" titulo={mia ? 'Tus bolos abiertos' : 'Sus bolos abiertos'} ancho="ancha">{bolos.map(e => <TarjetaBolo key={e.id} e={e} mio={mia} estado={postulaciones.get(e.id)} />)}</Tira>}
                {notas.length > 0 && <Tira className="mt-12 md:mt-16" titulo="Se busca">{notas.map(e => <TarjetaSeBusca key={e.id} e={e} mio={mia} estado={postulaciones.get(e.id)} />)}</Tira>}
                {suyo.anuncios.length > 0 && <Tira className="mt-12 md:mt-16" titulo={mia ? 'Lo que vendes o alquilas' : 'Vende o alquila'}>{suyo.anuncios.map(l => <TarjetaAnuncio key={l.id} l={l} mio={mia} />)}</Tira>}
                {!mia && parecidos.gente.length > 0 && <Tira className="mt-12 md:mt-16" titulo={`Más ${minuscula(falta!.varios)}${cerca ? ` en ${f.ciudad}` : ''}`} a={`/explorar/${falta!.id}`}>{parecidos.gente.map(g => <TarjetaGente key={g.clave} g={g} />)}</Tira>}
                {!mia && parecidos.salas.length > 0 && <Tira className="mt-12 md:mt-16" titulo="Más sitios donde tocar" a="/explorar/sala">{parecidos.salas.map(s => <TarjetaSala key={s.uid} s={s} />)}</Tira>}
                <PieLegal className="mt-12 md:mt-16" />
            </>}>
            {f.carta.length > 0 && <Parte titulo={f.varios ? 'Lo que ofrecen' : 'Lo que ofrece'}><Carta platos={f.carta} elegido={plato} dibujo={f.dibujo} alElegir={sePide ? p => alPlato(p.id) : undefined} /></Parte>}
            {videos.length + fotos.length > 0 && <Tira className="mt-9 md:mt-11" titulo={videos.length ? fotos.length ? 'Vídeos y fotos' : 'Vídeos' : 'Fotos'}>{[...videos, ...fotos].map(p => <TarjetaPieza key={p.id} p={dePost(p)} uid={uid} />)}</Tira>}
            {f.bio && (
                <Parte titulo={mia ? 'Sobre ti' : f.varios ? 'Sobre ellos' : `Sobre ${f.trato}`}>
                    <p className={cn('mt-3 max-w-[62ch] whitespace-pre-line break-words text-[17px] leading-[1.55] text-foreground/90', larga && !toda && 'line-clamp-6')}>{f.bio}</p>
                    {larga && <button type="button" onClick={() => setToda(x => !x)} className={ENLACE}>{toda ? 'Ver menos' : 'Leer más'}</button>}
                </Parte>
            )}
            {f.filas.length > 0 && <Parte titulo="Lo que hay que saber"><Filas filas={f.filas} className="mt-2" /></Parte>}
            {f.videos.length > 0 && <Parte titulo="En directo"><Videos videos={f.videos} de={f.nombre} foto={f.fotos[0]} /></Parte>}
            {f.spotify && <p className="mt-6"><a href={enlaceSpotify(f.spotify)} target="_blank" rel="noopener noreferrer" className={ENLACE}>Escuchar en Spotify</a></p>}
            {!mia && <p className="mt-7 text-[15px] text-muted-foreground"><ReportButton targetType="user" targetId={f.uid} variant="text" /></p>}

            <Visor posts={suyo.posts} artistas={quien?.artista ? [quien.artista] : []} alQuitar={p => setSuyo(s => ({ ...s, posts: s.posts.filter(x => x.id !== p.id) }))} />
            <HojaPreguntar gente={abierta ? [{ uid: f.uid, nombre: f.nombre, foto: f.fotos[0] }] : null} titulo={conDia ? 'Tu pedido' : 'Escribir'} lleva={{ donde: donde ?? '' }}
                arriba={conDia ? <>{elegido}<p className="mb-2 mt-5 text-[16px] font-bold text-foreground">¿Para cuándo?</p><Dias titulo="¿Para cuándo?" hojas={hojas} elegida={dia} hoy={hoy} alElegir={alDia} />
                    <label className="mt-5 block"><span className="mb-2 block text-[16px] font-bold text-foreground">¿Dónde es?</span><input value={sitio} onChange={e => setDonde(e.target.value.slice(0, 120))} placeholder="Sala o pueblo" enterKeyHint="done" className={ENTRADA} /></label></> : undefined}
                sobre={sobreFecha({ titulo: elPlato?.nombre ?? cita?.titulo ?? (f.clase === 'tecnico' ? 'Técnico' : 'Un bolo'), fecha: conDia ? dia : undefined, sitio: sitio.trim() || undefined, precio: elPlato?.precio ?? undefined })}
                texto={mensajeA(f, { fecha: conDia ? dia : undefined, plato: elPlato, para: conDia ? cita?.titulo : undefined, donde: sitio, organizo: userProfile?.primaryMode === 'organizer' })}
                onCerrar={cierra} alPreguntar={() => { cierra(); setEnviado(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
        </Marco>
    );
}
