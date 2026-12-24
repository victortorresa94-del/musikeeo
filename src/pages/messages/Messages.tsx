import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { Hoja } from '../../components/cancionero/Hoja';
import { Charla, type Adjunto } from '../../components/mensajes/Charla';
import { ElegirSet } from '../../components/mensajes/ElegirSet';
import { Lista, type FilaChat } from '../../components/mensajes/Lista';
import { Papelito } from '../../components/mensajes/Papelito';
import { SinNadie } from '../../components/mensajes/SinNadie';
import { Trato } from '../../components/mensajes/Trato';
import { ParedDeFondo } from '../../components/muro/ParedDeFondo';
import { AMARILLO } from '../../components/ruta/piezas';
import { useAuth } from '../../context/AuthContext';
import { useCancionero } from '../../hooks/useCancionero';
import { useMedia } from '../../hooks/useMedia';
import { otroDe, useCharla, useChats, usePapel } from '../../hooks/useMensajes';
import { useHoy } from '../../hooks/useRuta';
import { chatSinLeer, leerVistos, marcarChatVisto } from '../../hooks/useSinLeer';
import { useTitulo } from '../../hooks/useTitulo';
import { taparContacto } from '../../lib/fuga';
import { resumenPropuesta, taparPropuesta } from '../../lib/propuesta';
import { huboTrato, preguntasDe, turnoDe, type Turno } from '../../lib/trato';
import { norm } from '../../components/bolos/tablon';
import { chatService } from '../../services/chatService';
import type { ChatMessage, PropuestaBolo } from '../../types';
import '../../mensajes.css';

const corto = (n: string) => n.length > 14 ? n.split(' ')[0] : n;

/** Los mensajes: a quién le toca, lo que os vais diciendo y el trato, por escrito */
export default function Messages() {
    const { user, userProfile } = useAuth(), uid = user?.uid ?? '', hoy = useHoy();
    const navigate = useNavigate(), location = useLocation(), [params] = useSearchParams();
    const ordenador = useMedia('(min-width: 768px)'), ancho = useMedia('(min-width: 1200px)');
    const { chats, listo, gente, conocer } = useChats(uid || undefined), { bolos, crearBolo } = useCancionero();
    const [borradores, setBorradores] = useState<Record<string, string>>({}), [adjuntos, setAdjuntos] = useState<Record<string, Adjunto | undefined>>({});
    const [fallo, setFallo] = useState(''), [busca, setBusca] = useState(''), [trato, setTrato] = useState(false), [sets, setSets] = useState(false);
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

    // ── La lista, por a quién le toca. En el ordenador siempre hay una abierta: la primera ──
    const pedida = params.get('chat') ?? undefined;
    const [fija, setFija] = useState<{ id: string; turno: Turno }>(), vistos = uid ? leerVistos(uid) : {};
    const filas: FilaChat[] = chats.map(chat => {
        const sinLeer = chatSinLeer(chat, uid, vistos), otro = otroDe(chat, uid), suya = chat.lastMessage?.senderId !== uid;
        // La que se está leyendo no se mueve de sitio hasta que contestas
        return { chat, otro, quien: gente[otro], sinLeer: sinLeer && chat.id !== fija?.id, turno: chat.id === fija?.id && suya ? fija.turno : turnoDe(chat, uid, sinLeer) };
    });
    const orden: Turno[] = ['toca', 'hablando', 'hecho'], primera = [...filas].sort((a, b) => orden.indexOf(a.turno) - orden.indexOf(b.turno))[0]?.chat.id;
    const abierta = pedida ?? (ordenador && listo ? fija?.id ?? primera : undefined), fila = filas.find(f => f.chat.id === abierta);
    if (fija?.id !== abierta && (!abierta || listo)) setFija(abierta ? { id: abierta, turno: fila?.turno ?? 'hablando' } : undefined);
    // Recién creada aún no ha llegado en la lista: el otro sale de su id («uidA_uidB»)
    const otro = fila?.otro ?? abierta?.split('_').find(x => x !== uid) ?? '';
    useEffect(() => { conocer(otro); }, [otro, conocer]);

    // ── La abierta ──
    const { mensajes, listo: charlaLista } = useCharla(abierta), sobre = fila?.chat.sobre, papel = usePapel(sobre);
    const libre = !!fila?.chat.contactoLibre || huboTrato(mensajes);
    useEffect(() => { if (uid && abierta) marcarChatVisto(uid, abierta); }, [uid, abierta, mensajes.length]);
    const quien = gente[otro] ?? { nombre: ' ' }, el = { ...quien, corto: corto(quien.nombre) };
    const texto = abierta ? borradores[abierta] ?? '' : '', adjunto = abierta ? adjuntos[abierta] : undefined;
    const escribir = (v: string) => { if (abierta) setBorradores(b => ({ ...b, [abierta]: v })); };
    const adjuntar = (a?: Adjunto) => { if (abierta) setAdjuntos(x => ({ ...x, [abierta]: a })); };
    const suPapel = papel.bolo?.organizerId ?? papel.anuncio?.userId;
    const mias = useMemo(() => mensajes.filter(m => m.senderId === uid).map(m => m.text), [mensajes, uid]);
    const preguntas = charlaLista && mensajes.length < 8 && !libre && !mensajes.some(m => m.tipo === 'propuesta') ? preguntasDe(sobre, sobre?.id ? (suPapel ? suPapel === uid : undefined) : undefined, userProfile?.primaryMode ?? 'musician', mias) : [];

    const enviar = async () => {
        if (!abierta || (!texto.trim() && !adjunto)) return;
        const dicho = texto.trim();
        escribir(''); adjuntar(undefined); setFallo('');
        try {
            if (adjunto) await chatService.sendMessage(abierta, `Te paso el set «${adjunto.nombre}»`, uid, { tipo: 'set', enlace: adjunto });
            // Hasta que se cierra un trato, teléfonos, correos y enlaces de WhatsApp van tapados
            if (dicho) await chatService.sendMessage(abierta, libre ? dicho : taparContacto(dicho).texto, uid);
        } catch (e) {
            console.error('Error enviando mensaje', e);
            escribir(dicho); setFallo('No se ha enviado. Prueba otra vez.');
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
            if (si) { navigator.vibrate?.(18); chatService.liberarContacto(abierta!).catch(e => console.error('No se pudo marcar el chat', e)); }
        } catch (e) { console.error('Error respondiendo al trato', e); toast.error('No se ha enviado. Prueba otra vez.'); }
    };
    const cerrarTrato = useCallback(() => setTrato(false), []), cerrarSets = useCallback(() => setSets(false), []);
    // Con el trato hecho, a la ruta: si ya está (o el bolo es tuyo y lo colgaste tú), se va a él
    const alaRuta = (p: PropuestaBolo) => {
        if (p.clase === 'equipo') return sobre?.id && suPapel === uid ? <Link to={`/market/${sobre.id}`} className={AMARILLO}>Descolgarlo del muro</Link> : null;
        const titulo = p.que || `Bolo con ${el.nombre}`, ya = bolos.find(b => b.fecha === p.fecha && norm(b.titulo) === norm(titulo));
        const donde = ya ? `/ruta?d=bolo_${ya.id}` : sobre?.clase === 'bolo' && suPapel === uid && sobre.fecha === p.fecha ? `/ruta?d=evento_${sobre.id}` : '';
        return donde ? <Link to={donde} className={AMARILLO}>Verlo en tu ruta</Link>
            : <button type="button" className={AMARILLO} onClick={() => { crearBolo({ titulo, fecha: p.fecha, lugar: p.sitio, horario: p.hora ? [{ hora: p.hora, que: 'Concierto' }] : [] }); toast.success('Ya está en tu ruta'); }}>Ponerlo en mi ruta</button>;
    };

    const abrir = (id: string) => { setFallo(''); navigate(`/messages?chat=${id}`, { replace: !!pedida, state: { deLaLista: true } }); };
    const volver = () => { if ((location.state as { deLaLista?: boolean } | null)?.deLaLista) navigate(-1); else navigate('/messages', { replace: true }); };

    // En el móvil la conversación ocupa toda la pantalla: lo de detrás no se mueve y sigue al teclado de iOS
    const movil = !!abierta && !ordenador;
    useEffect(() => {
        if (!movil) return;
        const raiz = document.documentElement, antes = document.body.style.overflow, vv = window.visualViewport;
        document.body.style.overflow = 'hidden';
        const mide = () => { if (vv) { raiz.style.setProperty('--vv-h', `${vv.height}px`); raiz.style.setProperty('--vv-top', `${vv.offsetTop}px`); } };
        mide();
        vv?.addEventListener('resize', mide); vv?.addEventListener('scroll', mide);
        return () => {
            document.body.style.overflow = antes;
            vv?.removeEventListener('resize', mide); vv?.removeEventListener('scroll', mide);
            raiz.style.removeProperty('--vv-h'); raiz.style.removeProperty('--vv-top');
        };
    }, [movil]);

    if (listo && !chats.length && !abierta) return <><ParedDeFondo /><SinNadie /></>;

    const q = norm(busca.trim()), visibles = q ? filas.filter(f => norm(`${f.quien?.nombre ?? ''} ${f.chat.sobre?.titulo ?? ''} ${f.chat.lastMessage?.text ?? ''}`).includes(q)) : filas;
    const datos = { sobre, mensajes, yo: uid, hoy, nombres: { yo: corto(userProfile?.displayName || 'Tú'), el: el.corto }, alProponer: proponer, alResponder: responder, hecho: alaRuta };
    const charla = abierta && (
        <Charla key={abierta} otro={otro} el={el} yo={uid} hoy={hoy} mensajes={mensajes} listo={charlaLista} sobre={sobre} papel={papel} texto={texto} alEscribir={escribir} adjunto={adjunto} alAdjuntar={adjuntar} alEnviar={() => void enviar()}
            preguntas={preguntas} libre={libre} conTrato={ancho} abrirTrato={() => setTrato(true)} abrirSets={() => setSets(true)} alVolver={ordenador ? undefined : volver} fallo={fallo} />
    );
    return (
        <>
            <ParedDeFondo />
            <div className="lado mensajes">
                <div className="mensajes-lista">
                    <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.035em] text-foreground md:text-[38px]">Mensajes</h1>
                    {chats.length > 6 && (
                        <label className="relative mt-4 block">
                            <Search aria-hidden className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
                            <input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Nombre, bolo…" aria-label="Buscar en los mensajes" className="h-11 w-full rounded-full bg-fill-strong pl-10 pr-4 text-[16px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/20" />
                        </label>
                    )}
                    {!listo && <div aria-label="Cargando" className="mt-7 grid gap-5">{[0, 1, 2].map(i => <div key={i} className="en-blanco flex items-center gap-4"><span className="h-[66px] w-14 bg-fill-strong" /><span className="flex-1"><span className="block h-4 w-1/2 rounded bg-fill-strong" /><span className="mt-2.5 block h-4 w-4/5 rounded bg-fill" /></span></div>)}</div>}
                    {q && !visibles.length && <p className="mt-8 text-[17px] text-muted-foreground">Nada con «{busca.trim()}».</p>}
                    <Lista filas={visibles} abierta={ordenador ? abierta : undefined} yo={uid} hoy={hoy} alAbrir={abrir} />
                </div>
                {ordenador && charla}
                {ancho && abierta && (
                    <aside className="mensajes-lista !overflow-y-auto" aria-label="Lo que estáis cerrando">
                        <div className="px-2 pt-2"><Trato key={abierta} {...datos} /></div>
                        {sobre && <div className="mt-12 flex justify-center pb-4"><Papelito sobre={sobre} {...papel} className="w-[56%]" /></div>}
                    </aside>
                )}
            </div>
            {movil && createPortal(<div className="charla-movil pt-[env(safe-area-inset-top)]"><div aria-hidden className="pared" /><div className="lado h-full">{charla}</div></div>, document.body)}
            {abierta && !ancho && <Hoja abierta={trato} onCerrar={cerrarTrato} titulo={`Con ${el.corto}`}><div className="px-4 pb-6 pt-1"><Trato key={abierta} {...datos} enHoja /></div></Hoja>}
            <ElegirSet abierta={sets} onCerrar={cerrarSets} alElegir={a => { adjuntar(a); setSets(false); }} />
        </>
    );
}
