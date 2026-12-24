import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Bookmark, MoreHorizontal, Share } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';
import { cuandoEs, diasHasta, type Cita } from '../../lib/portada';
import { useDesplegable } from '../../hooks/useDesplegable';
import { useGuardados } from '../../hooks/useGuardados';
import type { Event, UserMode } from '../../types';
import { OBJETO_3D } from '../../config/objetos3d';
import ReportButton from '../legal/ReportButton';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { Avatar } from '../ui/Avatar';
import { FilaBolo } from '../bolos/FilaBolo';
import { mesCorto } from '../bolos/tablon';
import { DatosBolo, SeccionesBolo } from './FichaBolo';
import { EscenaBolo } from './EscenaBolo';
import { fichaDe } from './ficha';
import { HojaPostularme } from './HojaPostularme';
import { Postulaciones } from './Postulaciones';
import { useBolo } from './useBolo';

const MODO: Record<UserMode, string> = { musician: 'Músico o banda', organizer: 'Organiza bolos', provider: 'Técnico de sonido' };

/** «desde octubre de 2026» a partir de la fecha de alta (ISO, o un Timestamp de Firestore) */
function desdeCuando(v: unknown): string {
    const aFecha = (v as { toDate?: () => Date } | null)?.toDate;
    const d = typeof v === 'string' || typeof v === 'number' ? new Date(v) : typeof aFecha === 'function' ? aFecha.call(v) : null;
    return !d || isNaN(d.getTime()) ? '' : `desde ${mesCorto(d)} de ${d.getFullYear()}`;
}

const Redondo = ({ children, onClick, etiqueta, activo }: { children: ReactNode; onClick: () => void; etiqueta: string; activo?: boolean }) => (
    <button type="button" onClick={onClick} aria-label={etiqueta} aria-pressed={activo}
        className="pulsable h-11 w-11 rounded-full bg-sheet text-foreground shadow-e2 flex items-center justify-center">{children}</button>
);

/** Un bolo entero: en su página (móvil) o en la columna de la derecha del tablón (ordenador) */
export function BoloAbierto({ id, inicial, panel, eseDia, onCambio }: {
    id: string;
    inicial?: Event;
    panel?: boolean;
    eseDia?: Cita;          // lo que ya tienes ese día en el Cancionero
    onCambio?: () => void;  // se ha cubierto o borrado: la lista se vuelve a leer
}) {
    const navigate = useNavigate();
    const { search } = useLocation();
    const [params, setParams] = useSearchParams();
    const b = useBolo(id, inicial, onCambio);
    const { ids, alternar } = useGuardados('bolo');
    const { abierto: conMenu, cerrar: cerrarMenu, alternar: abrirMenu, caja } = useDesplegable();
    const [hoja, setHoja] = useState(false);
    const [borrando, setBorrando] = useState(false);
    const H = panel ? 'h2' : 'h1';
    const nivel = panel ? 'h3' : 'h2';

    // Si se entró por un enlace (sin historial), «volver» lleva a los bolos y no fuera de la app
    const volver = () => {
        const i = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (i > 0) navigate(-1); else navigate('/eventos');
    };

    const { bolo } = b;
    if (bolo === undefined) return <Esperando panel={panel} />;
    if (bolo === null) {
        return (
            <div className="max-w-md mx-auto px-6 py-20 text-center">
                <img src={OBJETO_3D.guitarra} alt="" className="mx-auto h-28 w-28 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.16)]" />
                <H className="mt-4 text-[22px] font-bold text-foreground">Este bolo ya no está</H>
                <p className="mt-1.5 text-[15px] text-muted-foreground">Puede que lo hayan borrado o que el enlace esté mal.</p>
                <button type="button" onClick={() => navigate('/eventos')} className="pulsable mt-6 h-[52px] px-6 rounded-[14px] bg-primary text-primary-foreground text-[17px] font-semibold">Ver los bolos</button>
            </div>
        );
    }

    const hoy = new Date();
    const ficha = fichaDe(bolo, hoy);
    const pasado = !!bolo.date && diasHasta(hoy, bolo.date) < 0;
    const cerrado = pasado ? 'Este bolo ya pasó' : bolo.cubierto ? 'Ya está cubierto' : ficha.plazo?.cerrado ? 'Plazo cerrado' : '';
    const guardado = ids.has(id);
    const quien = bolo.organizerName || b.organizador?.displayName || 'Quien organiza';
    const lineaOrganizador = [
        b.publicados ? `Ha publicado ${b.publicados} ${b.publicados === 1 ? 'bolo' : 'bolos'}` : b.organizador ? MODO[b.organizador.primaryMode] : '',
        b.organizador?.createdAt && `en Musikeeo ${desdeCuando(b.organizador.createdAt)}`,
    ].filter(Boolean).join(' · ') || 'Organiza este bolo';
    const otros = b.deOrganizador.filter(x => x.id !== id && !x.cubierto && x.date && diasHasta(hoy, x.date) >= 0)
        .sort((x, y) => x.date.localeCompare(y.date)).slice(0, 3);

    // Vuelve del login con ?postularme=1: la hoja se abre sola
    const hojaAbierta = hoja || (params.get('postularme') === '1' && b.conSesion && !b.mio && !b.estado && !cerrado);
    const cerrarHoja = () => {
        setHoja(false);
        if (params.has('postularme')) setParams(p => { p.delete('postularme'); return p; }, { replace: true });
    };
    const pedirPostularme = () => {
        if (!b.conSesion) navigate('/login', { state: { from: `/eventos/${id}?postularme=1` } });
        else setHoja(true);
    };
    const guardar = () => toast(alternar(id) ? 'Guardado. Lo tienes en Bolos, en «Míos»' : 'Ya no está guardado');
    const compartir = async () => {
        const url = `${window.location.origin}/eventos/${id}`;
        try {
            if (navigator.share) await navigator.share({ title: bolo.title, url });
            else { await navigator.clipboard.writeText(url); toast.success('Enlace copiado'); }
        } catch { /* cancelado */ }
    };
    const verPostulaciones = () => document.getElementById('postulaciones')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // ── La acción: una, y dice en qué punto estás ──
    const BASE = 'h-[52px] flex-1 min-w-0 rounded-[14px] px-5 text-[17px] font-semibold flex items-center justify-center';
    const amarillo = (texto: string, onClick: () => void) => (
        <button type="button" onClick={onClick} className={cn('pulsable bg-primary text-primary-foreground', BASE)}>{texto}</button>
    );
    const quieto = (texto: string) => <p className={cn('bg-fill text-muted-foreground', BASE)}>{texto}</p>;
    const nPost = b.postulaciones?.length ?? 0;
    const accion = b.mio ? amarillo(nPost ? `Ver ${nPost === 1 ? 'la postulación' : `las ${nPost} postulaciones`}` : 'Compartir el bolo', nPost ? verPostulaciones : compartir)
        : b.estado === 'accepted' ? amarillo(`Te han aceptado. Escribir a ${quien.split(' ')[0]}`, () => b.escribirA(bolo.organizerId))
        : b.estado === 'rejected' ? quieto('Esta vez no ha sido')
        : b.estado === 'pending' ? quieto('Postulación enviada')
        : cerrado ? quieto(cerrado)
        : amarillo('Postularme', pedirPostularme);
    const segunda = b.mio ? null : b.estado === 'pending' ? (
        <button type="button" onClick={() => b.escribirA(bolo.organizerId)} className="pulsable shrink-0 h-[52px] px-5 rounded-[14px] text-[16px] font-semibold text-foreground hover:bg-fill">Escribir</button>
    ) : panel ? (
        <button type="button" onClick={guardar} aria-pressed={guardado} className="pulsable shrink-0 h-[52px] px-5 rounded-[14px] text-[16px] font-semibold text-foreground hover:bg-fill flex items-center gap-2">
            <Bookmark className="h-5 w-5" fill={guardado ? 'currentColor' : 'none'} /> {guardado ? 'Guardado' : 'Guardar'}
        </button>
    ) : null;

    const aviso = [
        ficha.urgente && !cerrado && <span key="u" className="font-semibold text-destructive">Urgente</span>,
        ficha.plazo && !pasado && !bolo.cubierto && <span key="p">{ficha.plazo.texto}</span>,
        cerrado && cerrado !== ficha.plazo?.texto && <span key="c">{cerrado}</span>,
    ].filter(Boolean);

    return (
        <article aria-label={bolo.title} className={cn(panel ? 'min-h-full flex flex-col' : 'max-w-[760px] mx-auto pb-28 md:pb-10 md:px-6 md:pt-6')}>
            <div className={cn('relative', !panel && 'md:mb-2')}>
                <EscenaBolo bolo={bolo} apagada={!!cerrado && !b.mio && b.estado !== 'accepted'}
                    className={panel ? 'h-[clamp(200px,32vh,320px)] rounded-[22px]' : 'h-[calc(300px+env(safe-area-inset-top))] rounded-b-[26px] md:h-[340px] md:rounded-[26px]'} />
                {!panel && (
                    <div className="absolute left-3 top-[calc(0.75rem+env(safe-area-inset-top))] md:top-3">
                        <Redondo onClick={volver} etiqueta="Volver"><ArrowLeft className="h-5 w-5" strokeWidth={2.2} /></Redondo>
                    </div>
                )}
                <div className={cn('absolute right-3 flex gap-2', panel ? 'top-3' : 'top-[calc(0.75rem+env(safe-area-inset-top))] md:top-3')}>
                    <Redondo onClick={compartir} etiqueta="Compartir el bolo"><Share className="h-[18px] w-[18px]" strokeWidth={2.2} /></Redondo>
                    {!panel && !b.mio && (
                        <Redondo onClick={guardar} activo={guardado} etiqueta={guardado ? 'Quitar de guardados' : 'Guardar el bolo'}><Bookmark className="h-[19px] w-[19px]" strokeWidth={2.1} fill={guardado ? 'currentColor' : 'none'} /></Redondo>
                    )}
                    {b.mio && (
                        <div ref={caja} className="relative">
                            <button type="button" onClick={abrirMenu} aria-haspopup="menu" aria-expanded={conMenu} aria-label="Más opciones"
                                className="pulsable h-11 w-11 rounded-full bg-sheet text-foreground shadow-e2 flex items-center justify-center"><MoreHorizontal className="h-5 w-5" /></button>
                            <AnimatePresence>
                                {conMenu && (
                                    <motion.div role="menu" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
                                        className="absolute right-0 top-[calc(100%+8px)] z-30 w-[244px] origin-top-right rounded-[18px] bg-sheet border border-hairline shadow-e3 p-1.5 text-[16px]">
                                        <button type="button" role="menuitem" onClick={() => { cerrarMenu(); b.cubrir(!bolo.cubierto); }} className="w-full h-12 px-3 rounded-xl text-left text-foreground hover:bg-fill">{bolo.cubierto ? 'Volver a buscar músico' : 'Ya está cubierto'}</button>
                                        <button type="button" role="menuitem" onClick={() => { cerrarMenu(); setBorrando(true); }} className="w-full h-12 px-3 rounded-xl text-left text-destructive hover:bg-fill">Borrar el bolo</button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </div>
            </div>

            <div className={cn('flex-1', panel ? 'pt-5' : 'px-4 md:px-0 pt-5')}>
                <H className="text-[26px] md:text-[30px] font-bold leading-[1.12] tracking-tight text-foreground text-balance break-words">{bolo.title}</H>
                {aviso.length > 0 && <p className="mt-2 text-[15px] text-muted-foreground">{aviso.map((x, i) => <span key={i}>{i > 0 && ' · '}{x}</span>)}</p>}
                <div className="mt-3"><DatosBolo datos={ficha.datos} panel={panel} /></div>

                {eseDia && !pasado && (
                    <Link to={eseDia.a} className="mt-3 flex items-center gap-3 rounded-2xl bg-pastel-melocoton px-4 py-3 text-[15px] leading-snug text-foreground">
                        <span className="min-w-0"><b className="font-semibold">{cuandoEs(hoy, eseDia.fecha)} ya tocas.</b> {eseDia.titulo}{eseDia.hora && `, a las ${eseDia.hora}`}</span>
                    </Link>
                )}

                <div className="mt-6 space-y-8">
                    {b.mio && <Postulaciones lista={b.postulaciones} nivel={nivel} cubierto={bolo.cubierto} onEscribir={b.escribirA} onResponder={b.responder} onCubrir={() => b.cubrir(true)} />}

                    <SeccionesBolo secciones={ficha.secciones.slice(0, 1)} sitio={null} nivel={nivel} />

                    <div className="flex items-center gap-3">
                        <Link to={bolo.organizerId ? `/profile/${bolo.organizerId}` : '#'} className="group min-w-0 flex-1 flex items-center gap-3">
                            <Avatar src={b.organizador?.photoURL} name={quien} className="h-[52px] w-[52px] shrink-0 text-[19px]" />
                            <span className="min-w-0">
                                <span className="block truncate text-[17px] font-semibold text-foreground group-hover:underline underline-offset-2">{quien}</span>
                                <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{lineaOrganizador}</span>
                            </span>
                        </Link>
                        {!b.mio && <button type="button" onClick={() => b.escribirA(bolo.organizerId)} className="pulsable shrink-0 h-10 px-4 rounded-full bg-fill text-foreground text-[15px] font-semibold">Escribir</button>}
                    </div>

                    <SeccionesBolo secciones={ficha.secciones.slice(1)} sitio={ficha.sitio} nivel={nivel} />

                    {otros.length > 0 && (
                        <section aria-label={`Más bolos de ${quien}`}>
                            {panel ? <h3 className="text-[18px] font-bold text-foreground">Más de {quien}</h3> : <h2 className="text-[18px] font-bold text-foreground">Más de {quien}</h2>}
                            <ul className="mt-1">{otros.map(x => <li key={x.id} className="border-b border-hairline last:border-0"><FilaBolo bolo={x} a={{ pathname: `/eventos/${x.id}`, search }} replace={panel} /></li>)}</ul>
                        </section>
                    )}
                    {!b.mio && <div className="pb-4"><ReportButton targetType="event" targetId={bolo.id} variant="text" /></div>}
                </div>
            </div>

            {panel ? (
                <div className="sticky bottom-0 -mx-1 px-1 py-3 bg-background flex items-center gap-2">{accion}{segunda}</div>
            ) : createPortal(
                <div className="fixed inset-x-0 bottom-0 z-[45]">
                    <span aria-hidden className="cristal absolute inset-0 border-t border-hairline" />
                    <div className="relative mx-auto max-w-[760px] px-4 md:px-6 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] flex items-center gap-2">{accion}{segunda}</div>
                </div>,
                document.body,
            )}

            <HojaPostularme abierta={hojaAbierta} onCerrar={cerrarHoja} quien={quien} titulo={bolo.title} onEnviar={b.postularme} onEscribir={() => { cerrarHoja(); b.escribirA(bolo.organizerId); }} />
            <Hoja abierta={borrando} onCerrar={() => setBorrando(false)} titulo="Borrar el bolo" izquierda={<BotonHoja onClick={() => setBorrando(false)}>Cancelar</BotonHoja>}>
                <div className="px-5 pt-1 pb-5">
                    <p className="text-[15px] leading-relaxed text-muted-foreground">Se borra «{bolo.title}» para todos y no se puede recuperar. Si ya tienes músico, basta con marcarlo como cubierto.</p>
                    <button type="button" onClick={b.borrar} className="pulsable mt-4 h-[52px] w-full rounded-[14px] bg-destructive text-destructive-foreground text-[17px] font-semibold">Borrarlo</button>
                </div>
            </Hoja>
        </article>
    );
}

function Esperando({ panel }: { panel?: boolean }) {
    return (
        <div aria-busy="true" aria-label="Cargando el bolo" className={cn('animate-pulse', !panel && 'max-w-[760px] mx-auto md:px-6 md:pt-6')}>
            <div className={cn('bg-fill', panel ? 'h-[clamp(200px,32vh,320px)] rounded-[22px]' : 'h-[300px] rounded-b-[26px] md:h-[340px] md:rounded-[26px]')} />
            <div className={cn('pt-6', !panel && 'px-4 md:px-0')}>
                <div className="h-8 w-3/4 rounded-lg bg-fill-strong" />
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">{[0, 1, 2, 3].map(i => <div key={i} className="h-12 rounded-lg bg-fill" />)}</div>
                <div className="mt-8 h-24 rounded-lg bg-fill" />
            </div>
        </div>
    );
}
