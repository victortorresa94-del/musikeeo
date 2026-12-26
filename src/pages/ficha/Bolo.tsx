import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { InvitaAvisos } from '../../components/avisos/InvitaAvisos';
import { ciudadCorta, cuandoCorto, etiquetasDe, fechaDe, haceCuanto, horaDe, palabras, precioBolo, raiz } from '../../components/bolos/tablon';
import { BotonHoja, Hoja } from '../../components/cancionero/Hoja';
import { contestar, fichaDe, filasDe, queBusca, titularDe } from '../../components/detalle-bolo/ficha';
import { HojaApuntarme } from '../../components/detalle-bolo/HojaApuntarme';
import { Postulaciones } from '../../components/detalle-bolo/Postulaciones';
import { useBolo } from '../../components/detalle-bolo/useBolo';
import { Fotos } from '../../components/ficha/Fotos';
import { ConNombre, Filas, Marco, MarcoEnBlanco, Nombre, Parte, Precio, Redondo } from '../../components/ficha/Marco';
import { Quien } from '../../components/ficha/Quien';
import ReportButton from '../../components/legal/ReportButton';
import { Icono } from '../../components/layout/iconos';
import { PieLegal } from '../../components/layout/PieLegal';
import { escenaDe, figuraSeBusca } from '../../components/tarjetas/bolo';
import { Vacio } from '../../components/tarjetas/Controles';
import { Etiqueta, TarjetaBolo, TarjetaSeBusca } from '../../components/tarjetas/Tarjetas';
import { Tira } from '../../components/tarjetas/Tira';
import { AMARILLO, ENLACE, GRIS } from '../../components/ui/estilos';
import { faltaDe } from '../../config/faltas';
import { useAuth } from '../../context/AuthContext';
import { useGuardados } from '../../hooks/useGuardados';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { useHoy } from '../../hooks/useHoy';
import { useTitulo } from '../../hooks/useTitulo';
import { leerAgenda } from '../../lib/agenda';
import { enlacesMapa } from '../../lib/compartirBolo';
import { dia, diaLargo, diasHasta } from '../../lib/dias';
import { esEjemplo } from '../../lib/ejemplo';
import { aDonde } from '../../lib/frase';
import { esNota, rotulo } from '../../lib/oferta';
import { pasar } from '../../lib/pasar';
import { enCorto, mayuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { visto } from '../../lib/vistos';
import { eventService } from '../../services/eventService';
import type { Event } from '../../types';

const AVISO = 'mt-4 rounded-[16px] px-4 py-3 text-[16px] font-semibold leading-snug text-foreground';

export default function FichaBolo() {
    const { id = '' } = useParams();
    return <Ficha key={id} id={id} />;
}

/** Un bolo (o un «se busca»): cuándo, dónde, cuánto y apuntarse */
function Ficha({ id }: { id: string }) {
    const navigate = useNavigate(), hoy = useHoy(), ruta = `/eventos/${id}`, recien = !!(useLocation().state as { recien?: boolean } | null)?.recien;
    const [params, setParams] = useSearchParams();
    const { user } = useAuth(), b = useBolo(id, visto('bolo', id)), { bolo, mio, estado } = b;
    const { ids, alternar } = useGuardados('bolo'), postulaciones = useMisPostulaciones();
    useTitulo(bolo ? rotulo(bolo) : bolo === null ? 'Este bolo ya no está' : undefined);

    // ── Lo que ya tienes ese día, de tu Cancionero ──
    const agenda = useMemo(() => leerAgenda(user?.uid), [user?.uid]);
    const eseDia = bolo && !bolo.sinDia ? agenda.citas.find(c => c.tipo !== 'tarea' && c.fecha === bolo.date?.slice(0, 10)) : undefined;

    // ── Los otros de quien organiza y los de esas fechas ──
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
        return [...suyos.slice(0, 4), ...cerca].slice(0, 10);
    }, [bolo, b.deOrganizador, abiertos, id, hoy, user?.uid]);
    const [hoja, setHoja] = useState(false), [borrando, setBorrando] = useState(false);

    if (bolo === null) return <div className="lado pt-16 md:pt-10"><Vacio objeto="/images/3d/calendario.webp" titulo="Este bolo ya no está" a="/eventos" boton="Ver los bolos">Puede que lo hayan quitado o que el enlace esté mal.</Vacio></div>;
    if (!bolo) return <MarcoEnBlanco vuelve="/eventos" />;

    const nota = esNota(bolo), lista = nota ? '/se-busca' : '/eventos', ficha = fichaDe(bolo, hoy), quien = bolo.organizerName || b.organizador?.displayName || 'quien organiza', corto = enCorto(quien, 16);
    const pasado = !!bolo.date && diasHasta(hoy, bolo.date) < 0;
    const cerrado = pasado ? (bolo.sinDia ? 'Este anuncio ha caducado.' : 'Este bolo ya pasó.') : bolo.cubierto ? 'Ya está cubierto.' : ficha.plazo?.cerrado ? 'El plazo se ha cerrado.' : esEjemplo(bolo) ? 'Es un bolo de ejemplo.' : '';
    const guardado = ids.has(id), busca = queBusca(bolo), n = b.postulaciones?.length ?? 0, dice = contestar(bolo);
    const pide = params.has('apuntarme') || params.has('postularme');
    const hojaAbierta = hoja || (pide && b.conSesion && !mio && !estado && !cerrado);
    const cerrarHoja = () => { setHoja(false); if (pide) setParams(p => { p.delete('apuntarme'); p.delete('postularme'); return p; }, { replace: true, preventScrollReset: true }); };
    const apuntarme = () => { if (b.conSesion) setHoja(true); else navigate('/login', { state: { from: `${ruta}?apuntarme=1` } }); };
    const enviar = async (mensaje: string) => {
        const bien = await b.postularme(mensaje);
        if (bien) { cerrarHoja(); navigator.vibrate?.(18); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        return bien;
    };
    const compartir = () => void pasar({ titulo: rotulo(bolo), texto: titularDe(bolo, { hoy }), ruta }), guardar = () => alternar(id);

    // ── La acción: una, y dice en qué punto estás ──
    const escribir = (clase: string) => <button type="button" onClick={() => b.escribirA(bolo.organizerId)} className={clase}>Escribir a {corto}</button>;
    const accion = (clase = '') => mio ? <button type="button" onClick={compartir} className={cn(n ? GRIS : AMARILLO, clase)}>Compartir</button>
        : estado === 'accepted' ? escribir(cn(AMARILLO, clase)) : estado === 'pending' ? escribir(cn(GRIS, clase))
            : estado === 'rejected' || cerrado ? <Link to={lista} className={cn(GRIS, clase)}>Ver otros</Link> : <button type="button" onClick={apuntarme} className={cn(AMARILLO, clase)}>{dice.boton}</button>;
    const abierto = !mio && !estado && !cerrado;

    const f = bolo.sinDia ? null : fechaDe(bolo.date), hora = horaDe(f), cuando = f ? [diaLargo(dia(bolo.date)), hora].filter(Boolean).join(' · ') : 'Sin fecha fija';
    const ciudad = ciudadCorta(bolo.location), sitio = [bolo.detalles?.lugar, ciudad].filter(Boolean).join(', '), precio = precioBolo(bolo.price), aHablar = !bolo.price;
    const direccion = [bolo.detalles?.lugar, bolo.location].filter(Boolean).join(', '), mapa = bolo.detalles?.lugar || bolo.location?.includes(',') ? enlacesMapa(direccion) : null;
    const pideQue = bolo.pide || faltaDe(busca)?.nombre;
    // Lo que ya dice el título no se repite debajo en pastillas
    const dicho = new Set(palabras(rotulo(bolo)).map(raiz)), etiquetas = etiquetasDe(bolo, 6).filter(t => !palabras(t).map(raiz).every(w => dicho.has(w))).slice(0, 4);
    const filas = [
        ...(pideQue ? [{ etiqueta: mio ? 'Buscas' : 'Buscan', valor: mayuscula(pideQue) }] : []),
        ...(mapa ? [{ etiqueta: 'Dónde', valor: <>{direccion}<span className="flex gap-x-5"><a href={mapa.google} target="_blank" rel="noopener noreferrer" className={ENLACE}>Cómo llegar</a><a href={mapa.waze} target="_blank" rel="noopener noreferrer" className={cn(ENLACE, 'text-muted-foreground')}>Waze</a></span></> }] : []),
        ...filasDe(bolo, hoy).filter(x => !(x.etiqueta === 'Formato' && pideQue)),
    ];
    const suyo = !mio && bolo.organizerId && <Quien a={`/profile/${bolo.organizerId}`} foto={b.organizador?.photoURL} nombre={quien} linea={b.publicados && b.publicados > 1 ? `Ha publicado ${b.publicados} bolos` : nota ? 'Lo busca' : 'Lo organiza'} />;
    const porMiCuenta = aDonde({ falta: busca ?? 'banda', cuando: bolo.sinDia ? '' : bolo.date.slice(0, 10), donde: ciudad });
    const escena = nota ? figuraSeBusca(bolo) : escenaDe(bolo).replace('-m.webp', '.webp');

    return (
        <Marco vuelve={lista}
            fotos={<Fotos fotos={bolo.imageUrl ? [bolo.imageUrl] : []} figura={escena} clave={bolo.id} de={bolo.title} holgura="h-[86%] w-[86%] max-md:mt-[17%]" />}
            arriba={<><Redondo n="enviar" onClick={compartir} etiqueta="Compartir" />{!mio && <Redondo n="corazon" onClick={guardar} puesto={guardado} etiqueta={guardado ? 'Quitar de guardados' : 'Guardar'} />}</>}
            cabeza={<>
                <p className="mb-1.5 text-[16px] font-semibold text-primary-ink lg:text-[17px]">{cuando}</p>
                <Nombre>{rotulo(bolo)}</Nombre>
                {sitio && <p className="mt-2 flex items-center gap-1.5 text-[17px] leading-[1.35] text-foreground/80"><Icono n="pin" className="h-[18px] w-[18px] shrink-0" />{sitio}</p>}
                {/* En el móvil el precio va en la barra de abajo mientras te puedes apuntar; si es tuyo, o ya te has apuntado, aquí */}
                {!abierto && <p className={cn('mt-2.5 font-extrabold leading-tight tracking-[-0.03em] text-foreground lg:hidden', aHablar ? 'text-[18px]' : 'text-[24px]')}>{precio}</p>}
                <p className="mt-3.5 flex flex-wrap gap-2 empty:hidden">{etiquetas.map(t => <Etiqueta key={t}>{t}</Etiqueta>)}{ficha.urgente && <Etiqueta className="bg-pastel-melocoton text-pastel-melocoton-ink">Urge</Etiqueta>}</p>
                <div role="status">
                    {!mio && estado === 'accepted' ? <p className={cn(AVISO, 'bg-pastel-menta')}>Estás dentro. {!bolo.sinDia && <Link to={`/mis-bolos/evento_${id}`} className="underline decoration-2 underline-offset-4">Verlo en tus bolos</Link>}</p>
                        : !mio && estado === 'pending' ? <p className={cn(AVISO, 'bg-pastel-menta')}>{dice.hecho}. Ahora le toca contestar a {corto}.</p>
                            : !mio && estado === 'rejected' ? <p className={cn(AVISO, 'bg-fill')}>Esta vez no ha sido.</p>
                                : mio && recien ? <p className={cn(AVISO, 'bg-pastel-menta')}>Publicado. Quien se apunte te saldrá aquí.</p>
                                : cerrado ? <p className={cn(AVISO, 'bg-fill')}>{cerrado}</p>
                                    : !mio && eseDia ? <p className={cn(AVISO, 'bg-pastel-melocoton')}>Ese día ya tocas: <Link to={eseDia.a} className="underline decoration-2 underline-offset-4">{eseDia.titulo}{eseDia.hora && `, a las ${eseDia.hora}`}</Link></p>
                                        : null}
                </div>
                {(mio ? recien : estado === 'pending') && <InvitaAvisos pregunta={mio ? '¿Te avisamos cuando alguien se apunte?' : '¿Te avisamos cuando conteste?'} className="mt-3" />}
            </>}
            lado={<>
                <Precio cifra={precio} lapso={aHablar ? undefined : ficha.datos.find(d => d.id === 'cache')?.nota?.toLowerCase()} className={cn('mt-6', aHablar && 'text-[24px]')} />
                {accion('mt-6 w-full')}
                {!mio && <div className="mt-3 flex gap-2.5"><ConNombre n="corazon" puesto={guardado} onClick={guardar}>{guardado ? 'Guardado' : 'Guardar'}</ConNombre><ConNombre n="enviar" onClick={compartir}>Compartir</ConNombre></div>}
                {suyo && <div className="mt-6">{suyo}</div>}
                {abierto && bolo.organizerId && <p className="mt-2 text-center"><button type="button" onClick={() => b.escribirA(bolo.organizerId)} className={ENLACE}>Preguntarle algo</button></p>}
            </>}
            barra={<>
                {abierto && <span className="min-w-0 shrink-0"><span className={cn('block font-extrabold leading-tight tracking-[-0.03em] text-foreground', aHablar ? 'text-[18px]' : 'text-[24px]')}>{precio}</span><span className="block text-[14px] text-muted-foreground">{bolo.sinDia ? 'sin fecha fija' : cuandoCorto(bolo.date)}</span></span>}
                {accion(abierto ? 'min-w-0 flex-1' : 'w-full')}
            </>}
            abajo={<>
                {mas.length > 0 && <Tira className="mt-12 md:mt-16" titulo={mas.every(e => e.organizerId === bolo.organizerId) ? `Más de ${quien}` : 'Más bolos por esas fechas'} a="/eventos" ancho="ancha">{mas.map(e => esNota(e) ? <TarjetaSeBusca key={e.id} e={e} estado={postulaciones.get(e.id)} /> : <TarjetaBolo key={e.id} e={e} estado={postulaciones.get(e.id)} />)}</Tira>}
                <PieLegal className="mt-12 md:mt-16" />
            </>}>
            {mio && (
                <>
                    <p className="mt-4 flex flex-wrap items-center gap-x-6">
                        {!pasado && <Link to={`/publicar?editar=${id}`} className={ENLACE}>Editar</Link>}
                        {!pasado && <button type="button" onClick={() => b.cubrir(!bolo.cubierto)} className={ENLACE}>{bolo.cubierto ? 'Volver a buscar' : 'Ya está cubierto'}</button>}
                        <button type="button" onClick={() => setBorrando(true)} className={cn(ENLACE, 'text-muted-foreground')}>Borrarlo</button>
                    </p>
                    <div className="mt-8"><Postulaciones lista={b.postulaciones} cubierto={bolo.cubierto} onEscribir={b.escribirA} onResponder={b.responder} onCubrir={() => b.cubrir(true)} /></div>
                    {!bolo.cubierto && !pasado && <p className="mt-6"><Link to={porMiCuenta} className={GRIS}>Buscar por mi cuenta</Link></p>}
                </>
            )}
            {suyo && <div className="mt-6 lg:hidden">{suyo}{abierto && <button type="button" onClick={() => b.escribirA(bolo.organizerId)} className={cn(ENLACE, 'mt-1')}>Preguntarle algo</button>}</div>}
            {bolo.description?.trim() && <Parte titulo={nota ? 'Qué busca' : 'Cómo es'}><p className="mt-3 max-w-[62ch] whitespace-pre-line break-words text-[17px] leading-[1.55] text-foreground/90">{bolo.description.trim()}</p></Parte>}
            {filas.length > 0 && <Parte titulo="Lo que hay que saber"><Filas filas={filas} className="mt-2" /></Parte>}
            <p className="mt-7 flex flex-wrap items-center gap-x-6 text-[15px] text-muted-foreground">
                {bolo.createdAt && haceCuanto(bolo.createdAt) && <span>Publicado {/^\d/.test(haceCuanto(bolo.createdAt)) ? `el ${haceCuanto(bolo.createdAt)}` : haceCuanto(bolo.createdAt)}</span>}
                {!mio && <ReportButton targetType="event" targetId={id} variant="text" />}
            </p>

            <HojaApuntarme abierta={hojaAbierta} onCerrar={cerrarHoja} quien={quien} dice={dice} onEnviar={enviar} />
            <Hoja abierta={borrando} onCerrar={() => setBorrando(false)} titulo={nota ? 'Borrar el anuncio' : 'Borrar el bolo'} izquierda={<BotonHoja onClick={() => setBorrando(false)}>Cancelar</BotonHoja>}>
                <div className="px-5 pb-5 pt-1">
                    <p className="text-[17px] leading-relaxed text-muted-foreground">Se borra «{rotulo(bolo)}» para todos y no se puede recuperar. Si ya tienes a alguien, basta con marcarlo como cubierto.</p>
                    <button type="button" onClick={b.borrar} className="pulsable mt-5 h-[52px] w-full rounded-full bg-destructive text-[17px] font-semibold text-destructive-foreground">Borrarlo para siempre</button>
                </div>
            </Hoja>
        </Marco>
    );
}
