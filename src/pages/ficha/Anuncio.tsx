import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { InvitaAvisos } from '../../components/avisos/InvitaAvisos';
import { ciudadCorta, haceCuanto } from '../../components/bolos/tablon';
import { BotonHoja, Hoja } from '../../components/cancionero/Hoja';
import { HojaPreguntar } from '../../components/escenario/HojaPreguntar';
import { Dias } from '../../components/ficha/Dias';
import { Fotos } from '../../components/ficha/Fotos';
import { ConNombre, Marco, MarcoEnBlanco, Parte, Precio, Redondo } from '../../components/ficha/Marco';
import { Quien } from '../../components/ficha/Quien';
import ReportButton from '../../components/legal/ReportButton';
import { Icono } from '../../components/layout/iconos';
import { PieLegal } from '../../components/layout/PieLegal';
import { Vacio } from '../../components/tarjetas/Controles';
import { Sello } from '../../components/tarjetas/Foto';
import { Etiqueta, TarjetaAnuncio } from '../../components/tarjetas/Tarjetas';
import { Tira } from '../../components/tarjetas/Tira';
import { AMARILLO, ENLACE, GRIS } from '../../components/ui/estilos';
import { aPublicar, faltaDe, FALTAS } from '../../config/faltas';
import { useAuth } from '../../context/AuthContext';
import { useGuardados } from '../../hooks/useGuardados';
import { useHoy } from '../../hooks/useHoy';
import { useTitulo } from '../../hooks/useTitulo';
import { leerAgenda } from '../../lib/agenda';
import { comoSale, ESTADO, figuraDeAnuncio, precioDeAnuncio, preguntaPor, yaNoEsta } from '../../lib/anuncio';
import { AVISO_EJEMPLO, esEjemplo } from '../../lib/ejemplo';
import { diasDe } from '../../lib/frase';
import { hojasPara } from '../../lib/hojas';
import { pasar } from '../../lib/pasar';
import { loPedido } from '../../lib/pedido';
import { enCorto } from '../../lib/texto';
import { sobreAnuncio } from '../../lib/trato';
import { cn } from '../../lib/utils';
import { visto } from '../../lib/vistos';
import { anuncioService } from '../../services/anuncioService';
import { idDeChat } from '../../services/chatService';
import { explorarService } from '../../services/explorarService';
import { userService, type PublicUserProfile } from '../../services/userService';
import type { Listing } from '../../types';

export default function FichaAnuncio() {
    const { id = '' } = useParams();
    return <Ficha key={id} id={id} />;
}

/** Algo que se vende o se alquila: fotos, precio, de quién es y escribirle */
function Ficha({ id }: { id: string }) {
    const navigate = useNavigate(), hoy = useHoy(), ruta = `/market/${id}`, recien = !!(useLocation().state as { recien?: boolean } | null)?.recien;
    const [params, setParams] = useSearchParams();
    const { user } = useAuth(), uid = user?.uid;
    const { ids, alternar } = useGuardados('anuncio');
    const [l, setL] = useState<Listing | null | undefined>(() => visto('anuncio', id));        // undefined = cargando; null = no está
    const [quien, setQuien] = useState<PublicUserProfile | null>(null), [suyos, setSuyos] = useState<Listing[]>([]), [todos, setTodos] = useState<Listing[]>([]);
    const [borrando, setBorrando] = useState(false), [enviado, setEnviado] = useState(false);
    useTitulo(l ? l.title : l === null ? 'Esto ya no está' : undefined);

    useEffect(() => {
        let vivo = true;
        anuncioService.leer(id).then(x => { if (vivo) setL(x); }).catch(() => { if (vivo) setL(antes => antes ?? null); });
        explorarService.anuncios().then(x => { if (vivo) setTodos(x); }).catch(() => { /* sin red: sin más cosas */ });
        return () => { vivo = false; };
    }, [id]);
    const de = l?.userId, mio = !!uid && uid === de;
    useEffect(() => {
        if (!de) return;
        let vivo = true;
        userService.getPublicProfile(de).then(p => { if (vivo) setQuien(p); }).catch(() => { /* solo su nombre */ });
        anuncioService.deUsuario(de).then(x => { if (vivo) setSuyos(x); }).catch(() => { /* sin sus otras cosas */ });
        return () => { vivo = false; };
    }, [de]);

    // ── El día, si se alquila: el que se buscaba, si era uno; y a mano, tus fechas ──
    const pedidos = useMemo(() => diasDe(loPedido().cuando, hoy), [hoy]);
    const [dia, setDia] = useState(() => params.get('dia') ?? (pedidos.length === 1 ? pedidos[0] : ''));
    const agenda = useMemo(() => leerAgenda(uid), [uid]);
    const hojas = useMemo(() => hojasPara({ hoy, pedidos: pedidos.slice(0, 3), citas: agenda.citas, max: 7 }), [hoy, pedidos, agenda]);
    const otras = useMemo(() => suyos.filter(x => x.id !== id), [suyos, id]);
    const parecidos = useMemo(() => {
        if (!l) return [];
        const familia = FALTAS.filter(f => f.mercado?.includes(l.category)).flatMap(f => f.mercado!), cerca = (x: Listing) => Number(x.category === l.category) * 4 + Number(familia.includes(x.category)) * 2 + Number(ciudadCorta(x.userLocation) === ciudadCorta(l.userLocation));
        return todos.filter(x => x.id !== id && x.userId !== l.userId && x.userId !== uid).sort((a, b) => cerca(b) - cerca(a)).slice(0, 12);
    }, [l, todos, id, uid]);

    if (l === null) return <div className="lado pt-16 md:pt-10"><Vacio objeto="/images/3d/etiqueta.webp" titulo="Esto ya no está" a="/market" boton="Ver el mercado">Puede que se haya vendido o que el enlace esté mal.</Vacio></div>;
    if (!l) return <MarcoEnBlanco vuelve="/market" />;

    const nombre = l.userName || quien?.displayName || 'quien lo tiene', corto = enCorto(nombre, 16), foto = l.userAvatar || quien?.photoURL;
    const fuera = l.available === false, guardado = ids.has(id), seAlquila = l.type !== 'venta', titulo = l.title.replace(/\s+/g, ' ').trim(), { cifra, lapso } = precioDeAnuncio(l), hace = l.createdAt ? haceCuanto(l.createdAt) : '', ciudad = ciudadCorta(l.userLocation);
    const cita = dia ? agenda.citas.find(c => c.fecha === dia && c.tipo !== 'tarea') : undefined;
    const muestra = !mio && !fuera && esEjemplo(l), sePide = !mio && !fuera && !enviado && !muestra, abierta = params.has('preguntar') && sePide;
    const compartir = () => void pasar({ titulo, texto: comoSale(l), ruta }), guardar = () => alternar(id);
    const preguntar = () => setParams({ preguntar: '1', ...(dia ? { dia } : {}) }, { replace: true, preventScrollReset: true }), cierra = () => setParams({}, { replace: true, preventScrollReset: true });
    const disponible = async (si: boolean) => {
        try { await anuncioService.ponerDisponible(id, si); setL({ ...l, available: si }); toast.success(si ? 'Vuelve a estar en el mercado' : 'Quitado del mercado'); } catch { toast.error('No se ha podido cambiar. Prueba otra vez.'); }
    };
    const borrar = async () => {
        try { await anuncioService.borrar(id); toast.success('Anuncio borrado'); navigate('/market', { replace: true }); } catch { toast.error('No se ha podido borrar. Prueba otra vez.'); }
    };
    const familia = FALTAS.find(f => f.tipo === 'equipo' && f.mercado?.includes(l.category) && f.id !== 'equipo' && f.id !== 'alquiler');
    const accion = (clase = '') => mio ? (fuera ? <button type="button" onClick={() => void disponible(true)} className={cn(AMARILLO, clase)}>Volver a publicarlo</button> : <button type="button" onClick={compartir} className={cn(AMARILLO, clase)}>Compartir</button>)
        : enviado ? <Link to={`/messages?chat=${idDeChat(uid!, l.userId)}`} className={cn(GRIS, clase)}>Ver la conversación</Link>
            : fuera ? <Link to={familia ? `/market?cat=${familia.id}` : '/market'} className={cn(GRIS, clase)}>Ver {familia ? `más ${faltaDe(familia.id)!.varios.toLowerCase()}` : 'más equipo'}</Link>
                : muestra ? <Link to={aPublicar(familia?.id ?? 'equipo', { donde: ciudad })} className={cn(AMARILLO, clase)}>Publicar lo que buscas</Link>
                    : <button type="button" onClick={preguntar} className={cn(AMARILLO, clase)}>{seAlquila ? 'Pedirlo' : `Escribir a ${corto}`}</button>;
    const duenio = !mio && <Quien a={`/profile/${l.userId}`} foto={foto} nombre={nombre} linea={otras.length ? `Tiene ${otras.length} ${otras.length === 1 ? 'anuncio' : 'anuncios'} más` : ciudad} />;

    return (
        <Marco vuelve="/market"
            fotos={<Fotos fotos={l.images || []} figura={figuraDeAnuncio(l)} clave={l.id} de={titulo} holgura="h-[70%] w-[70%]">{fuera && <Sello className="left-4 top-auto bottom-10 md:bottom-4">{yaNoEsta(l)}</Sello>}</Fotos>}
            arriba={<><Redondo n="enviar" onClick={compartir} etiqueta="Compartir" />{!mio && <Redondo n="corazon" onClick={guardar} puesto={guardado} etiqueta={guardado ? 'Quitar de guardados' : 'Guardar'} />}</>}
            cabeza={<>
                <Precio cifra={cifra} lapso={lapso && { '/día': 'al día', '/semana': 'a la semana' }[lapso]} className="text-[32px]" />
                <h1 className="mt-2 text-[20px] font-semibold leading-snug tracking-[-0.015em] text-foreground [overflow-wrap:anywhere] lg:text-[22px]">{titulo}</h1>
                <p className="mt-1.5 flex items-center gap-1 text-[15px] text-muted-foreground">{ciudad && <><Icono n="pin" className="h-4 w-4" />{ciudad}</>}{ciudad && hace && ' · '}{hace}</p>
                <p className="mt-3.5 flex flex-wrap gap-2">{l.type === 'alquiler' ? <Etiqueta>Se alquila</Etiqueta> : l.type === 'prestamo' ? <Etiqueta>Se presta</Etiqueta> : null}{ESTADO[l.condition] && <Etiqueta>{ESTADO[l.condition]}</Etiqueta>}{l.urgent && <Etiqueta className="bg-pastel-melocoton text-pastel-melocoton-ink">Urge</Etiqueta>}</p>
                <div role="status">
                    {fuera ? <p className="mt-4 rounded-[16px] bg-fill px-4 py-3 text-[16px] font-semibold leading-snug text-foreground">{mio ? 'Ya no sale en el mercado.' : `Ya está ${yaNoEsta(l).toLowerCase()}.`}</p>
                        : muestra ? <p className="mt-4 rounded-[16px] bg-fill px-4 py-3 text-[16px] font-semibold leading-snug text-foreground">{AVISO_EJEMPLO}</p>
                            : (enviado || (mio && recien)) && <p className="mt-4 rounded-[16px] bg-pastel-menta px-4 py-3 text-[16px] font-semibold leading-snug text-foreground">{enviado ? `Mensaje enviado. ${corto} te contesta en Mensajes.` : 'Publicado. Ya sale en el mercado.'}</p>}
                </div>
                {!fuera && !muestra && (enviado || (mio && recien)) && <InvitaAvisos pregunta={enviado ? '¿Te avisamos cuando conteste?' : '¿Te avisamos cuando te escriban?'} className="mt-3" />}
            </>}
            lado={<>
                {seAlquila && sePide && <div className="mt-6"><p className="mb-3 text-[16px] font-bold text-foreground">¿Para cuándo?</p><Dias titulo="¿Para cuándo lo quieres?" reja hojas={hojas} elegida={dia} hoy={hoy} alElegir={setDia} /></div>}
                {accion('mt-6 w-full')}
                <div className="mt-3 flex gap-2.5">{!mio && <ConNombre n="corazon" puesto={guardado} onClick={guardar}>{guardado ? 'Guardado' : 'Guardar'}</ConNombre>}{(!mio || fuera) && <ConNombre n="enviar" onClick={compartir}>Compartir</ConNombre>}</div>
                {duenio && <div className="mt-6">{duenio}</div>}
            </>}
            barra={accion('w-full')}
            abajo={<>
                {otras.length > 0 && <Tira className="mt-12 md:mt-16" titulo={mio ? 'Tus otros anuncios' : `Más de ${corto}`} a={mio ? undefined : `/profile/${l.userId}`}>{otras.map(x => <TarjetaAnuncio key={x.id} l={x} mio={mio} />)}</Tira>}
                {!mio && parecidos.length > 0 && <Tira className="mt-12 md:mt-16" titulo="Te puede interesar" a="/market">{parecidos.map(x => <TarjetaAnuncio key={x.id} l={x} />)}</Tira>}
                <PieLegal className="mt-12 md:mt-16" />
            </>}>
            {duenio && <div className="mt-6 lg:hidden">{duenio}</div>}
            {mio && (
                <div className="mt-5 flex flex-wrap items-center gap-x-6">
                    {!fuera && <Link to={`/market/create?editar=${id}`} className={ENLACE}>Editar</Link>}
                    {!fuera && <button type="button" onClick={() => void disponible(false)} className={ENLACE}>{l.type === 'venta' ? 'Ya se ha vendido' : l.type === 'alquiler' ? 'Ya está alquilado' : 'Ya está prestado'}</button>}
                    <button type="button" onClick={() => setBorrando(true)} className={cn(ENLACE, 'text-muted-foreground')}>Borrarlo</button>
                </div>
            )}
            {l.description?.trim() && <Parte titulo="Cómo es"><p className="mt-3 max-w-[62ch] whitespace-pre-line break-words text-[17px] leading-[1.55] text-foreground/90">{l.description.trim()}</p></Parte>}
            {!mio && <p className="mt-7 text-[15px] text-muted-foreground"><ReportButton targetType="listing" targetId={id} variant="text" /></p>}

            <HojaPreguntar gente={abierta ? [{ uid: l.userId, nombre, foto: foto ?? undefined }] : null} titulo={seAlquila ? 'Tu pedido' : 'Escribir'} sobre={sobreAnuncio(l, seAlquila && dia ? dia : undefined)} texto={preguntaPor(l, { fecha: seAlquila ? dia : undefined, para: seAlquila ? cita?.titulo : undefined })}
                arriba={seAlquila ? <><p className="mb-2 mt-5 text-[16px] font-bold text-foreground">¿Para cuándo?</p><Dias titulo="¿Para cuándo lo quieres?" hojas={hojas} elegida={dia} hoy={hoy} alElegir={setDia} /></> : undefined}
                onCerrar={cierra} alPreguntar={() => { cierra(); setEnviado(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
            <Hoja abierta={borrando} onCerrar={() => setBorrando(false)} titulo="Borrar el anuncio" izquierda={<BotonHoja onClick={() => setBorrando(false)}>Cancelar</BotonHoja>}>
                <div className="px-5 pb-5 pt-1">
                    <p className="text-[17px] leading-relaxed text-muted-foreground">Se borra «{titulo}» para todos y no se puede recuperar.</p>
                    <button type="button" onClick={() => void borrar()} className="pulsable mt-5 h-[52px] w-full rounded-full bg-destructive text-[17px] font-semibold text-destructive-foreground">Borrarlo para siempre</button>
                </div>
            </Hoja>
        </Marco>
    );
}
