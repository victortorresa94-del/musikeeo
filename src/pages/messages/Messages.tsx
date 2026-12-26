import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { InvitaAvisos } from '../../components/avisos/InvitaAvisos';
import { ListaAvisos } from '../../components/avisos/ListaAvisos';
import { BotonHoja, Hoja } from '../../components/cancionero/Hoja';
import { Charla, type Adjunto } from '../../components/mensajes/Charla';
import { ElegirSet } from '../../components/mensajes/ElegirSet';
import { Lista, ListaEnBlanco, type FilaChat } from '../../components/mensajes/Lista';
import { SinNadie } from '../../components/mensajes/SinNadie';
import { Trato } from '../../components/mensajes/Trato';
import { Cabecera } from '../../components/layout/Cabecera';
import { CampoBuscar, FilaPastillas, Pastilla, Segmentos, Vacio } from '../../components/tarjetas/Controles';
import { AMARILLO } from '../../components/ui/estilos';
import { useAuth } from '../../context/AuthContext';
import { useAvisos } from '../../hooks/useAvisos';
import { useCancionero } from '../../hooks/useCancionero';
import { useMedia } from '../../hooks/useMedia';
import { usePantallaEntera } from '../../hooks/usePantallaEntera';
import { otroDe, useApuntado, useCharla, useChats, usePapel } from '../../hooks/useMensajes';
import { useHoy } from '../../hooks/useHoy';
import { useLeido } from '../../hooks/useLeido';
import { chatSinLeer, leerVistos, marcarChatVisto } from '../../hooks/useSinLeer';
import { useTitulo } from '../../hooks/useTitulo';
import { taparContacto } from '../../lib/fuga';
import { resumenPropuesta, taparPropuesta } from '../../lib/propuesta';
import { enCorto } from '../../lib/texto';
import { conApuntado, deAhora, huboTrato, preguntasDe, turnoDe, type Turno } from '../../lib/trato';
import { norm } from '../../components/bolos/tablon';
import { cn } from '../../lib/utils';
import { chatService } from '../../services/chatService';
import type { ChatMessage, PropuestaBolo } from '../../types';

const corto = (n: string) => enCorto(n, 14);
const FILTROS: { id: Turno | 'todos'; dice: string }[] = [{ id: 'todos', dice: 'Todos' }, { id: 'toca', dice: 'Te toca' }, { id: 'hecho', dice: 'Trato hecho' }];

/** Los mensajes: con quién hablas, lo que os vais diciendo y cómo va lo que has pedido. Al lado, los avisos */
export default function Messages() {
    const { user, userProfile } = useAuth(), uid = user?.uid ?? '', hoy = useHoy();
    const navigate = useNavigate(), location = useLocation(), [params] = useSearchParams();
    const ordenador = useMedia('(min-width: 768px)'), ancho = useMedia('(min-width: 1200px)');
    const { chats, listo, gente, conocer } = useChats(uid || undefined), { bolos, crearBolo } = useCancionero(), { queda, nuevos } = useAvisos();
    const [borradores, setBorradores] = useState<Record<string, string>>({}), [adjuntos, setAdjuntos] = useState<Record<string, Adjunto | undefined>>({});
    const [fallo, setFallo] = useState(''), [busca, setBusca] = useState(''), [solo, setSolo] = useState<Turno | 'todos'>('todos'), [trato, setTrato] = useState(false), [sets, setSets] = useState(false);
    useTitulo('Mensajes');

    // «Escribir a…» desde una ficha llega como /messages?userId=X: se crea (o se retoma) la conversación y se abre
    const aQuien = params.get('userId');
    useEffect(() => {
        if (!uid || !aQuien) return;
        if (aQuien === uid) { navigate('/messages', { replace: true }); return; }
        const texto = params.get('texto');
        chatService.createChat(uid, aQuien).then(id => {
            // Lo que venga sugerido queda escrito, sin enviarse
            if (texto) setBorradores(b => b[id] ? b : { ...b, [id]: texto });
            navigate(`/messages?chat=${id}`, { replace: true });
        }).catch(e => { console.error('No se pudo abrir la conversación:', e); toast.error('No se ha podido abrir la conversación. Prueba otra vez.'); navigate('/messages', { replace: true }); });
    }, [uid, aQuien, navigate]); // eslint-disable-line react-hooks/exhaustive-deps
    const deOtraPantalla = (location.state as { selectedChatId?: string } | null)?.selectedChatId;
    useEffect(() => { if (deOtraPantalla && !params.get('chat')) navigate(`/messages?chat=${deOtraPantalla}`, { replace: true }); }, [deOtraPantalla, params, navigate]);

    // ── La lista. En el ordenador siempre hay una abierta: al entrar, la última que se ha movido. Luego se
    //    queda la que esté aunque escriba otro: si no, cambiaría de persona mientras escribes ──
    const pedida = params.get('chat') ?? undefined, [puesta, setPuesta] = useState<string>();
    const abierta = pedida ?? (ordenador && listo ? puesta ?? chats[0]?.id : undefined), vistos = uid ? leerVistos(uid) : {};
    if (abierta && abierta !== puesta) setPuesta(abierta);
    const filas: FilaChat[] = chats.map(chat => {
        const sinLeer = chat.id !== abierta && chatSinLeer(chat, uid, vistos), otro = otroDe(chat, uid);
        return { chat, otro, quien: gente[otro], sinLeer, turno: turnoDe(chat, uid, sinLeer) };
    });
    const fila = filas.find(f => f.chat.id === abierta);
    // Recién creada aún no ha llegado en la lista: el otro sale de su id («uidA_uidB»)
    const otro = fila?.otro ?? abierta?.split('_').find(x => x !== uid) ?? '';
    useEffect(() => { conocer(otro); }, [otro, conocer]);

    // ── La abierta ──
    const dicho = useCharla(abierta), sobre = fila?.chat.sobre, papel = usePapel(sobre), apuntado = useApuntado(sobre, papel.bolo, uid, otro);
    const mensajes = useMemo(() => conApuntado(dicho.mensajes, apuntado), [dicho.mensajes, apuntado]), charlaLista = dicho.listo && apuntado !== undefined;
    const libre = !!fila?.chat.contactoLibre || huboTrato(mensajes);
    useEffect(() => { if (uid && abierta) marcarChatVisto(uid, abierta); }, [uid, abierta, mensajes.length]);
    useLeido(uid, fila?.chat, dicho.mensajes);
    const quien = gente[otro] ?? { nombre: ' ' }, el = { ...quien, corto: corto(quien.nombre) };
    const texto = abierta ? borradores[abierta] ?? '' : '', adjunto = abierta ? adjuntos[abierta] : undefined;
    const escribir = (v: string) => { if (abierta) setBorradores(b => ({ ...b, [abierta]: v })); };
    const adjuntar = (a?: Adjunto) => { if (abierta) setAdjuntos(x => ({ ...x, [abierta]: a })); };
    const suPapel = papel.bolo?.organizerId ?? papel.anuncio?.userId;
    const ahora = deAhora(mensajes, sobre), mias = ahora.filter(m => m.senderId === uid).map(m => m.text);
    // Un bolo o un anuncio son de quien los publicó; lo demás lo pide quien escribe
    const pide = sobre?.id ? suPapel && suPapel === uid : sobre?.de ? sobre.de === uid : undefined;
    const preguntas = charlaLista && ahora.length < 8 && !ahora.some(m => m.tipo === 'propuesta') ? preguntasDe(sobre, pide || (suPapel || sobre?.de ? false : undefined), userProfile?.primaryMode ?? 'musician', mias) : [];

    const enviar = async () => {
        if (!abierta || (!texto.trim() && !adjunto)) return;
        const va = texto.trim();
        escribir(''); adjuntar(undefined); setFallo('');
        try {
            if (adjunto) await chatService.sendMessage(abierta, `Te paso el set «${adjunto.nombre}»`, uid, { tipo: 'set', enlace: adjunto });
            // Hasta que se cierra un trato, teléfonos, correos y enlaces de WhatsApp van tapados
            if (va) await chatService.sendMessage(abierta, libre ? va : taparContacto(va).texto, uid);
        } catch (e) {
            console.error('Error enviando mensaje', e);
            escribir(va); setFallo('No se ha enviado. Prueba otra vez.');
        }
    };
    const proponer = async (p: PropuestaBolo) => {
        const va = libre ? p : taparPropuesta(p);
        await chatService.sendMessage(abierta!, resumenPropuesta(va), uid, { tipo: 'propuesta', propuesta: va });
        setTrato(false);
    };
    const responder = async (m: ChatMessage, si: boolean) => {
        try {
            await chatService.sendMessage(abierta!, si ? `Trato hecho. ${resumenPropuesta(m.propuesta!)}` : 'A este trato, no', uid, { tipo: 'respuesta', propuestaId: m.id, aceptada: si });
            if (si) { navigator.vibrate?.(18); chatService.liberarContacto(abierta!, m.propuesta ? m : mensajes[mensajes.length - 1]).catch(e => console.error('No se pudo marcar el chat', e)); }
        } catch (e) { console.error('Error respondiendo al trato', e); toast.error('No se ha enviado. Prueba otra vez.'); }
    };
    const cerrarTrato = useCallback(() => setTrato(false), []), cerrarSets = useCallback(() => setSets(false), []);
    // Con el trato hecho, a tus bolos: si ya está (o el bolo es tuyo y lo publicaste tú), se va a él
    const aMisBolos = (p: PropuestaBolo) => {
        const clase = cn(AMARILLO, 'w-full');
        if (p.clase === 'equipo') return sobre?.id && suPapel === uid ? <Link to={`/market/${sobre.id}`} className={clase}>Quitarlo del mercado</Link> : null;
        const titulo = p.que || `Bolo con ${el.nombre}`, ya = bolos.find(b => b.fecha === p.fecha && norm(b.titulo) === norm(titulo));
        const donde = ya ? `/mis-bolos/bolo_${ya.id}` : sobre?.clase === 'bolo' && suPapel === uid && sobre.fecha === p.fecha ? `/mis-bolos/evento_${sobre.id}` : '';
        return donde ? <Link to={donde} className={clase}>Verlo en mis bolos</Link>
            : <button type="button" className={clase} onClick={() => { crearBolo({ titulo, fecha: p.fecha, lugar: p.sitio, horario: p.hora ? [{ hora: p.hora, que: 'Concierto' }] : [] }); toast.success('Ya está en tus bolos'); }}>Añadirlo a mis bolos</button>;
    };

    const abrir = (id: string) => { setFallo(''); navigate(`/messages?chat=${id}`, { replace: !!pedida, state: { deLaLista: true } }); };
    const volver = () => { if ((location.state as { deLaLista?: boolean } | null)?.deLaLista) navigate(-1); else navigate('/messages', { replace: true }); };

    const movil = !!abierta && !ordenador;
    usePantallaEntera(movil);

    // En el ordenador, la conversación sigue abierta al lado mientras miras los avisos
    const enAvisos = !!queda && params.get('ver') === 'avisos', conChat = pedida ? `chat=${pedida}` : '';
    const pestanas = queda && <Segmentos etiqueta="Qué ver" className="mt-4 md:mx-3 md:[&>a]:flex-1 md:[&>a]:px-1" opciones={[
        { a: `/messages${conChat && `?${conChat}`}`, nombre: 'Mensajes', puesta: !enAvisos, nuevos: enAvisos ? filas.filter(f => f.sinLeer).length : 0 },
        { a: `/messages?ver=avisos${conChat && `&${conChat}`}`, nombre: 'Avisos', puesta: enAvisos, nuevos: enAvisos ? 0 : nuevos },
    ]} />;
    const sinNadie = listo && !chats.length && !abierta;
    if (sinNadie && !enAvisos) return <SinNadie pestanas={pestanas} />;

    const q = norm(busca.trim()), hayFiltros = FILTROS.filter(x => x.id === 'todos' || filas.some(f => f.turno === x.id));
    const visibles = filas.filter(f => (solo === 'todos' || f.turno === solo) && (!q || norm(`${f.quien?.nombre ?? ''} ${f.chat.sobre?.titulo ?? ''} ${f.chat.lastMessage?.text ?? ''}`).includes(q)));
    const datos = { sobre, ...papel, mensajes: ahora, yo: uid, hoy, el: el.corto, alProponer: proponer, alResponder: responder, hecho: aMisBolos };
    const charla = abierta && (
        <Charla key={abierta} otro={otro} el={el} yo={uid} hoy={hoy} mensajes={mensajes} listo={charlaLista} sobre={sobre} {...papel} texto={texto} alEscribir={escribir} adjunto={adjunto} alAdjuntar={adjuntar} alEnviar={() => void enviar()} alResponder={responder}
            preguntas={preguntas} libre={libre} conTrato={ancho} abrirTrato={() => setTrato(true)} abrirSets={() => setSets(true)} alVolver={ordenador ? undefined : volver} fallo={fallo} />
    );
    return (
        <>
            <div className="mx-auto max-w-[1520px] md:flex md:h-[calc(100dvh-var(--menu))]">
                <div className="px-4 pb-8 md:flex md:w-[320px] md:shrink-0 md:flex-col md:border-r md:border-hairline md:px-3 md:pb-0 lg:w-[372px] lg:px-4">
                    <Cabecera titulo="Mensajes" atras="/inicio" alLado={<></>} className="md:px-3 md:pb-1 md:pt-6" />
                    {pestanas}
                    {!enAvisos && chats.length > 6 && <CampoBuscar valor={busca} alBuscar={setBusca} pista="Buscar en los mensajes" className="mt-4 md:mx-3" />}
                    {!enAvisos && chats.length > 4 && hayFiltros.length > 1 && <FilaPastillas etiqueta="Cuáles" className="mt-3.5 md:px-3">{hayFiltros.map(x => <Pastilla key={x.id} puesta={solo === x.id} onClick={() => setSolo(x.id)}>{x.dice}</Pastilla>)}</FilaPastillas>}
                    <div className="mt-3 md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:pb-6">
                        {enAvisos ? <ListaAvisos queda={queda} hoy={hoy} /> : <>
                            {!listo && <ListaEnBlanco />}
                            {listo && !visibles.length && <p className="px-2 pt-6 text-[16px] text-muted-foreground md:px-3">{q ? `Nada con «${busca.trim()}».` : 'Aquí no hay nada ahora mismo.'}</p>}
                            <InvitaAvisos pregunta="¿Te avisamos cuando te escriban?" className="mb-3 mt-1" />
                            <Lista filas={visibles} abierta={ordenador ? abierta : undefined} yo={uid} hoy={hoy} alAbrir={abrir} />
                        </>}
                    </div>
                </div>
                {ordenador && (charla || <div className="flex flex-1 items-center">{sinNadie && <Vacio objeto="/images/perfil/mensajes.webp" titulo="Aún no has escrito a nadie" a="/explorar/musico" boton="Buscar músicos">Cuando escribas a alguien o pidas algo, lo sigues por aquí.</Vacio>}</div>)}
                {ancho && abierta && <aside className="w-[360px] shrink-0 overflow-y-auto border-l border-hairline px-7 py-7" aria-label="Cómo va"><Trato key={abierta} {...datos} /></aside>}
            </div>
            {movil && createPortal(<div className="fixed inset-x-0 top-[var(--vv-top,0px)] z-[70] h-[var(--vv-h,100dvh)] bg-background pt-[env(safe-area-inset-top)]">{charla}</div>, document.body)}
            {abierta && !ancho && <Hoja abierta={trato} onCerrar={cerrarTrato} titulo={`Con ${el.corto}`} izquierda={<BotonHoja onClick={cerrarTrato}>Cerrar</BotonHoja>}><div className="px-5 pb-7 pt-3"><Trato key={abierta} {...datos} enHoja /></div></Hoja>}
            <ElegirSet abierta={sets} onCerrar={cerrarSets} alElegir={a => { adjuntar(a); setSets(false); }} />
        </>
    );
}
