import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useGuardados } from '../../hooks/useGuardados';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { leerAgenda } from '../../lib/agenda';
import { cuelgaDe } from '../../lib/carteles';
import { enlacesMapa } from '../../lib/compartirBolo';
import { aMuro } from '../../lib/frase';
import { esNota } from '../../lib/muro';
import { diasHasta } from '../../lib/portada';
import { visto } from '../../lib/vistos';
import { eventService } from '../../services/eventService';
import type { Event } from '../../types';
import { ciudadCorta, cuandoCorto, haceCuanto, precioBolo } from '../../components/bolos/tablon';
import { BotonHoja, Hoja } from '../../components/cancionero/Hoja';
import { fichaDe, filasDe, queBusca, resumenDe, titularDe } from '../../components/detalle-bolo/ficha';
import { HojaApuntarme } from '../../components/detalle-bolo/HojaApuntarme';
import { Postulaciones } from '../../components/detalle-bolo/Postulaciones';
import { useBolo } from '../../components/detalle-bolo/useBolo';
import ReportButton from '../../components/legal/ReportButton';
import { Cartel } from '../../components/muro/Cartel';
import { Descolgado, Filas, MasEnLaPared, Redondo, Titular, Trazo } from '../../components/muro/Descolgado';
import { Nota } from '../../components/muro/Piezas';
import { Retrato } from '../../components/muro/Retrato';
import { AMARILLO, ENLACE, GRIS } from '../../components/ruta/piezas';

export default function FichaBolo() {
    const { id = '' } = useParams();
    return <Ficha key={id} id={id} />;
}

/** Un bolo del muro, descolgado: su cartel en grande y, al lado, quién busca a quién, cuándo y cuánto */
function Ficha({ id }: { id: string }) {
    const navigate = useNavigate(), hoy = useHoy();
    const [params, setParams] = useSearchParams();
    const { user } = useAuth();
    const b = useBolo(id, visto('bolo', id));
    const { ids, alternar } = useGuardados('bolo');
    const { bolo, mio, estado } = b;
    const ruta = `/eventos/${id}`;
    useTitulo(bolo ? bolo.title : bolo === null ? 'Este bolo ya no está' : undefined);

    // ── Lo que ya tienes ese día, de tu Cancionero ──
    const agenda = useMemo(() => leerAgenda(user?.uid), [user?.uid]);
    const eseDia = bolo && !bolo.sinDia ? agenda.citas.find(c => c.tipo !== 'tarea' && c.fecha === bolo.date?.slice(0, 10)) : undefined;

    // ── Lo que sigue en la pared: los otros de quien organiza y los de esas fechas ──
    const [abiertos, setAbiertos] = useState<Event[]>([]);
    useEffect(() => {
        let vivo = true;
        eventService.getUpcomingEvents().then(l => { if (vivo) setAbiertos(l); }).catch(() => { /* sin red: sin ellos */ });
        return () => { vivo = false; };
    }, []);
    const mas = useMemo(() => {
        if (!bolo) return [];
        const vale = (e: Event) => e.id !== id && !e.cubierto && !!e.date && diasHasta(hoy, e.date) >= 0;
        const suyos = b.deOrganizador.filter(vale).sort((x, y) => x.date.localeCompare(y.date));
        const lejos = (e: Event) => Math.abs(diasHasta(new Date(`${bolo.date.slice(0, 10)}T12:00`), e.date)) + (ciudadCorta(e.location) === ciudadCorta(bolo.location) ? -5 : 0);
        const cerca = abiertos.filter(e => vale(e) && e.organizerId !== bolo.organizerId && e.organizerId !== user?.uid).sort((x, y) => lejos(x) - lejos(y));
        return [...suyos.slice(0, 3), ...cerca].slice(0, 6);
    }, [bolo, b.deOrganizador, abiertos, id, hoy, user?.uid]);

    // ── Apuntarse: la hoja se cierra y el sello cae en el cartel ──
    const [hoja, setHoja] = useState(false), [sello, setSello] = useState<'' | 'espera' | 'cae'>(''), [borrando, setBorrando] = useState(false);
    const reloj = useRef(0);
    useEffect(() => () => window.clearTimeout(reloj.current), []);

    if (bolo === null) return (
        <Descolgado ruta={ruta} papel={<PapelSolo texto="Ya no está" />}>
            <Titular>Este bolo ya no está.</Titular>
            <p className="mt-4 text-[19px] leading-snug text-foreground/80">Puede que lo hayan descolgado o que el enlace esté mal.</p>
            <Link to="/muro/bolo" className={`${AMARILLO} mt-7`}>Ver los bolos</Link>
        </Descolgado>
    );
    if (!bolo) return <Descolgado ruta={ruta} papel={<PapelSolo />} ocupado><Escribiendo /></Descolgado>;

    const ficha = fichaDe(bolo, hoy), quien = bolo.organizerName || b.organizador?.displayName || 'quien organiza', corto = quien.length > 16 ? quien.split(' ')[0] : quien;
    const pasado = !!bolo.date && diasHasta(hoy, bolo.date) < 0;
    const cerrado = pasado ? (bolo.sinDia ? 'Este anuncio ha caducado.' : 'Este bolo ya pasó.') : bolo.cubierto ? 'Ya está cubierto.' : ficha.plazo?.cerrado ? 'El plazo se ha cerrado.' : '';
    const guardado = ids.has(id), busca = queBusca(bolo), n = b.postulaciones?.length ?? 0;
    const pide = params.has('apuntarme') || params.has('postularme');
    const hojaAbierta = hoja || (pide && b.conSesion && !mio && !estado && !cerrado);
    const cerrarHoja = () => { setHoja(false); if (pide) setParams(p => { p.delete('apuntarme'); p.delete('postularme'); return p; }, { replace: true }); };
    const apuntarme = () => { if (b.conSesion) setHoja(true); else navigate('/login', { state: { from: `${ruta}?apuntarme=1` } }); };
    const enviar = async (mensaje: string) => {
        setSello('espera');
        const bien = await b.postularme(mensaje);
        if (!bien) { setSello(''); return false; }
        cerrarHoja();
        reloj.current = window.setTimeout(() => { setSello('cae'); window.setTimeout(() => navigator.vibrate?.(18), 220); }, 260);
        return true;
    };
    const compartir = async () => {
        const url = `${window.location.origin}${ruta}`;
        try {
            if (navigator.share) await navigator.share({ title: bolo.title, text: titularDe(bolo, { hoy }), url });
            else { await navigator.clipboard.writeText(url); toast.success('Enlace copiado'); }
        } catch { /* cancelado */ }
    };
    const guardar = () => { alternar(id); };
    const alMuro = aMuro({ falta: busca ?? 'banda', cuando: bolo.sinDia ? '' : bolo.date.slice(0, 10), donde: ciudadCorta(bolo.location) });
    const marca = sello === 'espera' ? undefined : estado;

    // ── La acción: una, y dice en qué punto estás ──
    const escribir = (clase: string) => <button type="button" onClick={() => b.escribirA(bolo.organizerId)} className={clase}>Escribir a {corto}</button>;
    const otros = <Link to="/muro/bolo" className={`${GRIS} max-md:flex-1`}>Ver otros bolos</Link>;
    const accion = mio ? (cerrado && !bolo.cubierto ? null : <button type="button" onClick={compartir} className={`${n ? GRIS : AMARILLO} max-md:flex-1`}>Compartir</button>)
        : marca === 'accepted' ? escribir(`${AMARILLO} max-md:flex-1`) : marca === 'pending' ? escribir(`${GRIS} max-md:flex-1`)
            : marca === 'rejected' || cerrado ? otros : <button type="button" onClick={apuntarme} className={`${AMARILLO} max-md:flex-1`}>Apuntarme</button>;
    const comoVa = mio ? '' : marca === 'accepted' ? 'Estás dentro.' : marca === 'pending' ? `Te has apuntado. Ahora le toca a ${corto}.` : marca === 'rejected' ? 'Esta vez no ha sido.' : cerrado;

    const titulo = titularDe(bolo, { mio, hoy }), resumen = resumenDe(bolo, { mio, hoy });
    const direccion = [bolo.detalles?.lugar, bolo.location].filter(Boolean).join(', '), mapa = bolo.detalles?.lugar || bolo.location?.includes(',') ? enlacesMapa(direccion) : null;
    const filas = [
        ...(mapa ? [{ etiqueta: 'Dónde', valor: <>{direccion}<span className="flex gap-x-5"><a href={mapa.google} target="_blank" rel="noopener noreferrer" className={ENLACE}>Cómo llegar</a><a href={mapa.waze} target="_blank" rel="noopener noreferrer" className={`${ENLACE} text-muted-foreground`}>Waze</a></span></> }] : []),
        ...filasDe(bolo, hoy).map(f => ({ etiqueta: f.etiqueta, valor: f.valor })),
    ];
    const nota = esNota(bolo), aviso = mio ? 'Es tuyo' : undefined;

    return (
        <Descolgado ruta={ruta}
            papel={nota
                ? <Nota e={bolo} enFicha mia={mio} estado={marca} estampar={sello === 'cae'} alApuntarme={cerrado ? undefined : apuntarme} />
                : <Cartel e={bolo} a={null} estado={marca} aviso={aviso} estampar={sello === 'cae'} className={sello === 'cae' ? 'se-hunde' : ''} />}
            arriba={<>
                <Redondo onClick={compartir} etiqueta="Compartir"><Trazo n="compartir" /></Redondo>
                {!mio && <Redondo onClick={guardar} activo={guardado} etiqueta={guardado ? 'Quitar de guardados' : 'Guardar'}><Trazo n="guardar" lleno={guardado} /></Redondo>}
            </>}
            barra={accion && <>
                {!mio && !comoVa && <p className="shrink-0 text-[14px] leading-tight text-foreground/70"><b className="block text-[18px] font-bold leading-tight tracking-tight text-foreground">{precioBolo(bolo.price)}</b>{bolo.sinDia ? 'sin fecha fija' : cuandoCorto(bolo.date)}</p>}
                {accion}
            </>}
            abajo={mas.length > 0 && (
                <MasEnLaPared titulo={mas.every(e => e.organizerId === bolo.organizerId) ? `También de ${quien}` : 'Más en esta pared'}>
                    {mas.map(e => esNota(e) ? <Nota key={e.id} e={e} /> : <Cartel key={e.id} e={e} />)}
                </MasEnLaPared>
            )}>
            <Titular>{titulo}</Titular>
            <p className="mt-4 text-[19px] leading-[1.4] text-foreground md:mt-5 md:text-[21px]">{resumen}</p>
            {!pasado && !mio && !bolo.sinDia && (eseDia
                ? <p className="mt-4 font-mano text-[25px] leading-[1.1] text-foreground md:text-[28px]">Ese día ya tocas: <Link to={eseDia.a} className="underline decoration-2 underline-offset-4">{eseDia.titulo}{eseDia.hora && `, a las ${eseDia.hora}`}</Link></p>
                : agenda.hay && <p className="mt-4 font-mano text-[25px] leading-[1.1] text-foreground md:text-[28px]">Ese día no tienes nada apuntado.</p>)}
            <div role="status">{comoVa && <p className="mt-5 text-[21px] font-bold leading-snug tracking-tight text-foreground md:text-[24px]">{comoVa}</p>}</div>

            <div className="mt-7 flex-wrap items-center gap-x-7 gap-y-3 max-md:contents md:flex">
                <span className="max-md:hidden">{accion}</span>
                {marca === 'accepted' && !bolo.sinDia && <Link to={`/ruta/evento_${id}`} className={`${ENLACE} max-md:mt-2`}>Verlo en tu ruta</Link>}
                {!mio && <button type="button" onClick={guardar} aria-pressed={guardado} className="hidden h-11 items-center gap-2 text-[17px] font-semibold text-foreground/80 hover:text-foreground md:inline-flex"><Trazo n="guardar" lleno={guardado} />{guardado ? 'Guardado' : 'Guardar'}</button>}
                {!mio && <button type="button" onClick={compartir} className="hidden h-11 items-center gap-2 text-[17px] font-semibold text-foreground/80 hover:text-foreground md:inline-flex"><Trazo n="compartir" />Compartir</button>}
                {mio && (
                    <span className="flex flex-wrap items-center gap-x-6 max-md:mt-4">
                        {!bolo.cubierto && !pasado && <Link to={alMuro} className={ENLACE}>Buscar por mi cuenta</Link>}
                        {!pasado && <button type="button" onClick={() => b.cubrir(!bolo.cubierto)} className={ENLACE}>{bolo.cubierto ? 'Volver a buscar' : 'Ya está cubierto'}</button>}
                        <button type="button" onClick={() => setBorrando(true)} className={`${ENLACE} !text-muted-foreground`}>Descolgarlo</button>
                    </span>
                )}
            </div>

            <div className="mt-9 gap-x-16 md:mt-11 xl:grid xl:grid-cols-[minmax(0,1fr)_212px]">
                <div className="min-w-0">
                    {mio && <div className="mb-10"><Postulaciones lista={b.postulaciones} cubierto={bolo.cubierto} onEscribir={b.escribirA} onResponder={b.responder} onCubrir={() => b.cubrir(true)} /></div>}
                    {bolo.description?.trim() && <p className="mb-9 max-w-[58ch] whitespace-pre-line break-words text-[18px] leading-[1.55] text-foreground md:text-[19px]">{bolo.description.trim()}</p>}
                    {bolo.imageUrl && <FotoDelSitio src={bolo.imageUrl} />}
                    <Filas filas={filas} />
                </div>
                {!mio && bolo.organizerId && (
                    <aside aria-label="Quién lo organiza" className="flex items-center gap-6 max-xl:mt-12 xl:block">
                        <Retrato clave={`org_${bolo.organizerId}`} nombre={quien} src={b.organizador?.photoURL} dibujo="/images/figuras/micro.webp" a={`/profile/${bolo.organizerId}`} className="w-[148px] shrink-0 xl:w-full" />
                        <div className="min-w-0 xl:mt-7">
                            <p className="text-[17px] leading-snug text-foreground">Lo cuelga {quien}.{b.publicados ? b.publicados === 1 ? ' Es lo primero que cuelga.' : ` Ya ha colgado ${b.publicados}.` : ''}</p>
                            {!marca && !cerrado && <button type="button" onClick={() => b.escribirA(bolo.organizerId)} className={ENLACE}>Preguntarle algo</button>}
                        </div>
                    </aside>
                )}
            </div>
            <p className="mt-9 flex flex-wrap items-center gap-x-6 text-[15px] text-muted-foreground">
                {bolo.createdAt && haceCuanto(bolo.createdAt) && <span>Colgado {/^\d/.test(haceCuanto(bolo.createdAt)) ? `el ${haceCuanto(bolo.createdAt)}` : haceCuanto(bolo.createdAt)}</span>}
                {!mio && <ReportButton targetType="event" targetId={id} variant="text" />}
            </p>

            <HojaApuntarme abierta={hojaAbierta} onCerrar={cerrarHoja} quien={quien} onEnviar={enviar} />
            <Hoja abierta={borrando} onCerrar={() => setBorrando(false)} titulo="Descolgarlo" izquierda={<BotonHoja onClick={() => setBorrando(false)}>Cancelar</BotonHoja>}>
                <div className="px-5 pb-5 pt-1">
                    <p className="text-[17px] leading-relaxed text-muted-foreground">Se borra «{bolo.title}» para todos y no se puede recuperar. Si ya tienes a alguien, basta con marcarlo como cubierto.</p>
                    <button type="button" onClick={b.borrar} className="pulsable mt-5 h-[52px] w-full rounded-full bg-destructive text-[17px] font-semibold text-destructive-foreground">Descolgarlo para siempre</button>
                </div>
            </Hoja>
        </Descolgado>
    );
}

/** La foto que ha puesto quien organiza: el sitio, casi siempre */
function FotoDelSitio({ src }: { src: string }) {
    const [rota, setRota] = useState(false);
    if (rota) return null;
    return (
        <div className="colgado es-ficha mb-12 max-w-[460px]" style={cuelgaDe(src, 1.4) as CSSProperties}>
            <span aria-hidden className="colgado-sombra" />
            <span className="papel-foto !p-[2.6cqw]" style={{ '--hueco': 1.4 } as CSSProperties}><span className="foto !cursor-default"><img src={src} alt="Foto del sitio" loading="lazy" decoding="async" onError={() => setRota(true)} /></span></span>
        </div>
    );
}

/** El papel cuando aún no se sabe qué pone, o cuando ya no está */
const PapelSolo = ({ texto = '' }: { texto?: string }) => (
    <div aria-hidden className={`colgado cartel-muro es-ficha ${texto ? '' : 'en-blanco'}`} style={{ '--giro': '-1.4deg', '--papel-color': '#F6EDDA' } as CSSProperties}>
        <span className="colgado-sombra" /><span className="cartel-papel" />
        <span className="cartel-tinta"><span className="cartel-titulo" style={{ fontSize: '31cqw' }}>{texto.split(' ').map((l, i) => <span key={i}>{l}</span>)}</span></span>
        <img src="/images/muro/celo-crema.webp" width={300} height={99} alt="" className="celo" />
    </div>
);
const Escribiendo = () => (
    <div aria-label="Cargando" className="en-blanco">
        <div className="h-[clamp(30px,3.5vw,54px)] w-[92%] rounded-lg bg-fill-strong" /><div className="mt-3 h-[clamp(30px,3.5vw,54px)] w-[58%] rounded-lg bg-fill-strong" />
        <div className="mt-7 h-6 w-[70%] rounded-md bg-fill" /><div className="mt-10 h-32 max-w-[58ch] rounded-lg bg-fill" />
    </div>
);
