import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { faltaDe, FALTAS } from '../../config/faltas';
import { useGuardados } from '../../hooks/useGuardados';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { leerAgenda } from '../../lib/agenda';
import { comoSale, preguntaPor, yaNoEsta } from '../../lib/anuncio';
import { diasDe } from '../../lib/frase';
import { elDiaDe, hojasPara } from '../../lib/hojas';
import { loPedido } from '../../lib/pedido';
import { visto } from '../../lib/vistos';
import { anuncioService } from '../../services/anuncioService';
import { idDeChat } from '../../services/chatService';
import { explorarService } from '../../services/explorarService';
import { userService, type PublicUserProfile } from '../../services/userService';
import type { Listing } from '../../types';
import { ciudadCorta, haceCuanto } from '../../components/bolos/tablon';
import { BotonHoja, Hoja } from '../../components/cancionero/Hoja';
import { HojaPreguntar } from '../../components/escenario/HojaPreguntar';
import ReportButton from '../../components/legal/ReportButton';
import { Copias } from '../../components/muro/Copias';
import { Descolgado, MasEnLaPared, Redondo, Titular, Trazo } from '../../components/muro/Descolgado';
import { Escribiendo, PapelSolo } from '../../components/muro/PapelSolo';
import { Anuncio } from '../../components/muro/Piezas';
import { Retrato } from '../../components/muro/Retrato';
import { Taco } from '../../components/muro/Taco';
import { AMARILLO, ENLACE, GRIS } from '../../components/ruta/piezas';

export default function FichaAnuncio() {
    const { id = '' } = useParams();
    return <Ficha key={id} id={id} />;
}

/** Algo del muro, descolgado: qué es, cuánto cuesta y, si se alquila, para qué día lo quieres */
function Ficha({ id }: { id: string }) {
    const navigate = useNavigate(), hoy = useHoy(), ruta = `/market/${id}`;
    const [params, setParams] = useSearchParams();
    const { user } = useAuth(), uid = user?.uid;
    const { ids, alternar } = useGuardados('anuncio');
    const [l, setL] = useState<Listing | null | undefined>(() => visto('anuncio', id));        // undefined = cargando; null = no está
    const [quien, setQuien] = useState<PublicUserProfile | null>(null), [suyos, setSuyos] = useState<Listing[]>([]), [todos, setTodos] = useState<Listing[]>([]);
    const [cual, setCual] = useState(0), [sello, setSello] = useState(false), [borrando, setBorrando] = useState(false), [enviado, setEnviado] = useState(false);
    const reloj = useRef(0);
    useEffect(() => () => window.clearTimeout(reloj.current), []);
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

    // ── El día: el que se pidió en el muro, si era uno; y a mano, tus fechas ──
    const pedidos = useMemo(() => diasDe(loPedido().cuando, hoy), [hoy]);
    const [dia, setDia] = useState(() => params.get('dia') ?? (pedidos.length === 1 ? pedidos[0] : ''));
    const agenda = useMemo(() => leerAgenda(uid), [uid]);
    const hojas = useMemo(() => hojasPara({ hoy, pedidos: pedidos.slice(0, 3), citas: agenda.citas, max: 6 }), [hoy, pedidos, agenda]);

    // ── Lo que sigue en la pared: lo suyo y lo que se le parece ──
    const mas = useMemo(() => {
        if (!l) return [];
        const familia = FALTAS.filter(f => f.mercado?.includes(l.category)).flatMap(f => f.mercado!), cerca = (x: Listing) => Number(x.category === l.category) * 4 + Number(familia.includes(x.category)) * 2 + Number(ciudadCorta(x.userLocation) === ciudadCorta(l.userLocation));
        const otros = todos.filter(x => x.id !== id && x.userId !== l.userId && x.userId !== uid).sort((a, b) => cerca(b) - cerca(a));
        return [...suyos.filter(x => x.id !== id).slice(0, 3), ...otros].slice(0, 6);
    }, [l, suyos, todos, id, uid]);

    if (l === null) return (
        <Descolgado ruta={ruta} papel={<PapelSolo texto="Ya no está" />}>
            <Titular>Esto ya no está.</Titular>
            <p className="mt-4 text-[19px] leading-snug text-foreground/80">Puede que se haya vendido o que el enlace esté mal.</p>
            <Link to="/muro/equipo" className={`${AMARILLO} mt-7`}>Ver el equipo que hay</Link>
        </Descolgado>
    );
    if (!l) return <Descolgado ruta={ruta} papel={<PapelSolo />} ocupado><Escribiendo /></Descolgado>;

    const nombre = l.userName || quien?.displayName || 'quien lo tiene', corto = nombre.length > 16 ? nombre.split(' ')[0] : nombre, foto = l.userAvatar || quien?.photoURL;
    const fuera = l.available === false, guardado = ids.has(id), seAlquila = l.type !== 'venta', titulo = l.title.replace(/\s+/g, ' ').trim();
    const cita = dia ? agenda.citas.find(c => c.fecha === dia && c.tipo !== 'tarea') : undefined;
    const pide = params.has('preguntar') && !!uid && !mio && !fuera && !enviado;
    const compartir = async () => {
        const url = `${window.location.origin}${ruta}`;
        try { if (navigator.share) await navigator.share({ title: titulo, text: comoSale(l), url }); else { await navigator.clipboard.writeText(url); toast.success('Enlace copiado'); } } catch { /* cancelado */ }
    };
    const disponible = async (si: boolean) => {
        try {
            await anuncioService.ponerDisponible(id, si);
            setL({ ...l, available: si });
            if (!si) { setSello(true); reloj.current = window.setTimeout(() => navigator.vibrate?.(18), 220); } else toast.success('Vuelve a estar en el muro');
        } catch { toast.error('No se ha podido cambiar. Prueba otra vez.'); }
    };
    const borrar = async () => {
        try { await anuncioService.borrar(id); toast.success('Quitado del muro'); navigate('/muro/equipo', { replace: true }); } catch { toast.error('No se ha podido borrar. Prueba otra vez.'); }
    };

    const familia = FALTAS.find(f => f.tipo === 'equipo' && f.mercado?.includes(l.category) && f.id !== 'equipo' && f.id !== 'alquiler');
    const otros = <Link to={familia ? `/muro/${familia.id}` : '/muro/equipo'} className={`${GRIS} max-md:flex-1`}>Ver {familia ? `más ${faltaDe(familia.id)!.varios.toLowerCase()}` : 'más equipo'}</Link>;
    const accion = mio ? (fuera ? null : <button type="button" onClick={compartir} className={`${AMARILLO} max-md:flex-1`}>Compartir</button>)
        : enviado ? <Link to={`/messages?chat=${idDeChat(uid!, l.userId)}`} className={`${GRIS} max-md:flex-1`}>Ver la conversación</Link>
            : fuera ? otros : <button type="button" onClick={() => setParams({ preguntar: '1' }, { replace: true })} className={`${AMARILLO} max-md:flex-1`}>{seAlquila && dia ? `Preguntar por ${elDiaDe(dia, true)}` : `Preguntar a ${corto}`}</button>;
    const hojaAbierta = pide || (params.has('preguntar') && !uid);

    return (
        <Descolgado ruta={ruta}
            papel={<>
                <Anuncio l={l} mio={mio} enFicha cual={cual} sello={fuera ? yaNoEsta(l) : undefined} estampar={sello && fuera} />
                <Copias fotos={l.images || []} cual={cual} de={titulo} alElegir={setCual} />
            </>}
            arriba={<>
                <Redondo onClick={compartir} etiqueta="Compartir"><Trazo n="compartir" /></Redondo>
                {!mio && <Redondo onClick={() => { alternar(id); }} activo={guardado} etiqueta={guardado ? 'Quitar de guardados' : 'Guardar'}><Trazo n="guardar" lleno={guardado} /></Redondo>}
            </>}
            barra={accion}
            abajo={mas.length > 0 && <MasEnLaPared titulo={mas.every(x => x.userId === l.userId) ? `También de ${nombre}` : 'Más en esta pared'}>{mas.map(x => <Anuncio key={x.id} l={x} />)}</MasEnLaPared>}>
            <Titular>{titulo}</Titular>
            <p className="mt-4 text-[19px] leading-[1.4] text-foreground md:mt-5 md:text-[21px]">{comoSale(l)}</p>
            <div role="status">
                {fuera ? <p className="mt-5 text-[21px] font-bold leading-snug tracking-tight text-foreground md:text-[24px]">{mio ? 'Ya no sale en el muro.' : `Ya está ${yaNoEsta(l).toLowerCase()}.`}</p>
                    : enviado && <p className="mt-5 text-[21px] font-bold leading-snug tracking-tight text-foreground md:text-[24px]">Preguntado. Ahora le toca a {corto}.</p>}
            </div>
            {seAlquila && !mio && !fuera && !enviado && <Taco titulo="¿Para cuándo lo quieres?" hojas={hojas} elegida={dia} hoy={hoy} alElegir={setDia} />}

            <div className="mt-8 flex-wrap items-center gap-x-7 gap-y-3 max-md:contents md:flex">
                {accion && <span className="max-md:hidden">{accion}</span>}
                {!mio && <button type="button" onClick={() => { alternar(id); }} aria-pressed={guardado} className="hidden h-11 items-center gap-2 text-[17px] font-semibold text-foreground/80 hover:text-foreground md:inline-flex"><Trazo n="guardar" lleno={guardado} />{guardado ? 'Guardado' : 'Guardar'}</button>}
                {!mio && <button type="button" onClick={compartir} className="hidden h-11 items-center gap-2 text-[17px] font-semibold text-foreground/80 hover:text-foreground md:inline-flex"><Trazo n="compartir" />Compartir</button>}
                {mio && (
                    <span className="flex flex-wrap items-center gap-x-6 max-md:mt-4">
                        <button type="button" onClick={() => void disponible(fuera)} className={ENLACE}>{fuera ? 'Volver a colgarlo' : l.type === 'venta' ? 'Ya se ha vendido' : l.type === 'alquiler' ? 'Ya está alquilado' : 'Ya está prestado'}</button>
                        <button type="button" onClick={() => setBorrando(true)} className={`${ENLACE} !text-muted-foreground`}>Descolgarlo</button>
                    </span>
                )}
            </div>

            <div className="mt-9 gap-x-16 md:mt-11 xl:grid xl:grid-cols-[minmax(0,1fr)_212px]">
                <div className="min-w-0">
                    {l.description?.trim() && <p className="max-w-[58ch] whitespace-pre-line break-words text-[18px] leading-[1.55] text-foreground md:text-[19px]">{l.description.trim()}</p>}
                </div>
                {!mio && (
                    <aside aria-label="De quién es" className="flex items-center gap-6 max-xl:mt-12 xl:block">
                        <Retrato clave={`de_${l.userId}`} nombre={nombre} src={foto} dibujo="/images/figuras/guitarra.webp" a={`/profile/${l.userId}`} className="w-[148px] shrink-0 xl:w-full" />
                        <div className="min-w-0 xl:mt-7">
                            <p className="text-[17px] leading-snug text-foreground">Es de {nombre}.{suyos.length > 1 ? ` Tiene ${suyos.length - 1} ${suyos.length === 2 ? 'cosa' : 'cosas'} más en el muro.` : ''}</p>
                            <Link to={`/profile/${l.userId}`} className={ENLACE}>Ver su pared</Link>
                        </div>
                    </aside>
                )}
            </div>
            <p className="mt-9 flex flex-wrap items-center gap-x-6 text-[15px] text-muted-foreground">
                {l.createdAt && haceCuanto(l.createdAt) && <span>Colgado {/^\d/.test(haceCuanto(l.createdAt)) ? `el ${haceCuanto(l.createdAt)}` : haceCuanto(l.createdAt)}</span>}
                {!mio && <ReportButton targetType="listing" targetId={id} variant="text" />}
            </p>

            <HojaPreguntar gente={hojaAbierta ? [{ uid: l.userId, nombre, foto: foto ?? undefined }] : null} texto={preguntaPor(l, { fecha: seAlquila ? dia : undefined, para: seAlquila ? cita?.titulo : undefined })}
                onCerrar={() => setParams({}, { replace: true })} alPreguntar={() => { setParams({}, { replace: true }); setEnviado(true); }} />
            <Hoja abierta={borrando} onCerrar={() => setBorrando(false)} titulo="Descolgarlo" izquierda={<BotonHoja onClick={() => setBorrando(false)}>Cancelar</BotonHoja>}>
                <div className="px-5 pb-5 pt-1">
                    <p className="text-[17px] leading-relaxed text-muted-foreground">Se borra «{titulo}» para todos y no se puede recuperar.</p>
                    <button type="button" onClick={() => void borrar()} className="pulsable mt-5 h-[52px] w-full rounded-full bg-destructive text-[17px] font-semibold text-destructive-foreground">Descolgarlo para siempre</button>
                </div>
            </Hoja>
        </Descolgado>
    );
}
