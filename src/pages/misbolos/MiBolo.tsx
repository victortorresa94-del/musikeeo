import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CalendarPlus, Navigation, Pencil, Share } from 'lucide-react';
import { precioBolo } from '../../components/bolos/tablon';
import { CompartirBolo } from '../../components/cancionero/CompartirGrupo';
import { useBolo } from '../../components/detalle-bolo/useBolo';
import { Filas, Marco, MarcoEnBlanco, Nombre, Parte } from '../../components/ficha/Marco';
import { Quien } from '../../components/ficha/Quien';
import { Icono } from '../../components/layout/iconos';
import { PieLegal } from '../../components/layout/PieLegal';
import { ElSet } from '../../components/misbolos/ElSet';
import { dondeEs, FONDO } from '../../components/misbolos/fecha';
import { Horario } from '../../components/misbolos/Horario';
import { PorHacer } from '../../components/misbolos/PorHacer';
import { QuienVa } from '../../components/misbolos/QuienVa';
import { Etiqueta } from '../../components/tarjetas/Tarjetas';
import { AMARILLO, ENLACE, GRIS } from '../../components/ui/estilos';
import { useCancionero } from '../../hooks/useCancionero';
import { useAhora } from '../../hooks/useHoy';
import { useMisBolos } from '../../hooks/useMisBolos';
import { useTitulo } from '../../hooks/useTitulo';
import { enlacesMapa, telefonoLimpio } from '../../lib/compartirBolo';
import { dia, diaLargo } from '../../lib/dias';
import { esElDia, momentoDe, pasoDe, setDeAhora } from '../../lib/elDia';
import { papelDe } from '../../lib/escenario';
import { faltan, horarioDe, paginaDe, setsDe, type Fecha } from '../../lib/misBolos';
import { enCorto } from '../../lib/texto';
import { cn } from '../../lib/utils';

/** Un bolo tuyo: cuándo y dónde, a qué hora es cada cosa, qué tocáis, quién va y qué queda por hacer.
 *  El día que tocas, cuánto queda, por dónde vais y quién ha llegado */
export default function MiBolo() {
    const { id = '' } = useParams(), { vienen, pasadas, hoy, listo, uid } = useMisBolos();
    // Lo de Musikeeo llega de la red: a esas fechas se les da un momento antes de decir que no están
    const [espera, setEspera] = useState(id.startsWith('evento_'));
    useEffect(() => { const t = window.setTimeout(() => setEspera(false), 6000); return () => window.clearTimeout(t); }, []);
    const f = vienen.find(x => x.id === id) ?? pasadas.find(x => x.id === id), pagina = f && paginaDe(f);
    useTitulo(f?.titulo ?? 'Mis bolos');

    if (!f) return listo && !espera ? <Navigate to="/mis-bolos" replace /> : <MarcoEnBlanco vuelve="/mis-bolos" />;
    if (pagina && !pagina.startsWith('/mis-bolos')) return <Navigate to={pagina} replace />;
    return f.evento ? <DeOtro key={id} f={f} hoy={hoy} /> : <Propio key={id} f={f} hoy={hoy} uid={uid} />;
}

const PASTILLA = 'pulsable inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-fill px-4 text-[16px] font-semibold text-foreground [&>svg]:h-[18px] [&>svg]:w-[18px] lg:text-[15px] lg:[&>svg]:hidden';

/** Lo que comparten el tuyo y el de otro: el dibujo del sitio, cuándo, dónde y a qué hora es cada cosa */
function Pagina({ f, hoy, ahora, accion, atajos, lado, sinHoras, children }: { f: Fecha; hoy: Date; ahora: Date; accion: (clase: string) => ReactNode; atajos?: ReactNode; lado?: ReactNode; /** Sin horario todavía */ sinHoras?: ReactNode; children: ReactNode }) {
    const es = esElDia(f, ahora), horario = horarioDe(f), { frase } = momentoDe(f, horario, ahora, f.clase !== 'apuntado'), sitio = dondeEs(f), direccion = f.bolo?.direccion || f.lugar;
    return (
        <Marco vuelve="/mis-bolos"
            fotos={<div className={cn('flex h-[calc(270px+env(safe-area-inset-top))] items-center justify-center max-md:pb-8 max-md:pt-[calc(3.5rem+env(safe-area-inset-top))] md:h-[340px] md:rounded-[24px] xl:h-[380px]', FONDO[f.tipo])}><img src={`/images/mundo/${f.tipo}.webp`} alt="" fetchPriority="high" decoding="async" draggable={false} className="h-full max-w-[84%] object-contain md:h-[82%]" /></div>}
            cabeza={<>
                <p className="mb-1.5 text-[16px] font-semibold text-primary-ink lg:text-[17px]">{[diaLargo(dia(f.dia)), f.hora].filter(Boolean).join(' · ')}</p>
                <Nombre>{f.titulo}</Nombre>
                {sitio && <p className="mt-2 flex items-start gap-1.5 text-[17px] leading-[1.35] text-foreground/80"><Icono n="pin" className="mt-[2px] h-[18px] w-[18px] shrink-0" />{sitio}</p>}
                <div role="status">{es ? <p className="mt-4 rounded-[18px] bg-pastel-menta px-4 py-3.5 text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-foreground">{frase}</p> : <p className="mt-3.5 flex"><Etiqueta>{faltan(f, hoy)}</Etiqueta></p>}</div>
                <div className="-mx-4 mt-5 flex gap-2.5 overflow-x-auto px-4 hide-scrollbar md:mx-0 md:flex-wrap md:px-0 lg:gap-2">
                    {direccion && <a href={enlacesMapa(direccion).google} target="_blank" rel="noopener noreferrer" className={PASTILLA}><Navigation aria-hidden strokeWidth={2.2} />Cómo llegar</a>}
                    {atajos}
                </div>
            </>}
            lado={<>{accion('mt-6 w-full')}{lado}</>} barra={accion('w-full')} abajo={<PieLegal className="mt-12 md:mt-16" />}>
            {horario.length > 0 ? <Parte titulo="Horario"><Horario horas={horario} paso={es ? pasoDe(horario, f, ahora) : undefined} />{sinHoras}</Parte> : sinHoras && <Parte titulo="Horario">{sinHoras}</Parte>}
            {children}
        </Marco>
    );
}

/** El que te has apuntado tú, o un repertorio con su fecha */
function Propio({ f, hoy, uid }: { f: Fecha; hoy: Date; uid: string | null }) {
    const navigate = useNavigate(), ahora = useAhora(), { repertorios, canciones, escenarios, crearBolo, ponerEscenario } = useCancionero(), [compartir, setCompartir] = useState(false);
    const b = f.bolo, sets = setsDe(f, repertorios), puestos = escenarios.find(e => e.id === f.id)?.puestos ?? [], falta = puestos.findIndex(p => p.estado === 'falta'), es = esElDia(f, ahora), toca = sets[setDeAhora(sets, f, ahora)]?.r;
    const editar = b && `/cancionero/bolo/${b.id}`, telefono = b?.telefono ? telefonoLimpio(b.telefono) : null, elegir = editar ?? '/cancionero?ver=repertorios';

    // Un repertorio con fecha todavía no tiene sitio ni horario: al apuntarlos pasa a ser un bolo
    const hacerBolo = () => {
        const nuevo = crearBolo({ titulo: f.titulo, fecha: f.dia, sets: [{ repertorioId: f.set!.id, ...(f.hora ? { hora: f.hora } : {}) }] });
        if (puestos.length) ponerEscenario(`bolo_${nuevo.id}`, puestos);
        navigate(`/cancionero/bolo/${nuevo.id}`);
    };
    // Lo siguiente que hay que hacer: el día que tocas, tocar; antes, buscar a quien falte o elegir qué se toca
    const accion = (clase: string) => !es && !f.pasada && falta >= 0 ? <Link to={`?puesto=${falta}`} replace preventScrollReset className={cn(AMARILLO, clase)}>Buscar {papelDe(puestos[falta].papel).quien}</Link>
        : toca?.canciones.length ? <Link to={`/cancionero/repertorio/${toca.id}/tocar`} className={cn(AMARILLO, clase)}>Tocar</Link>
            : <Link to={toca ? `/cancionero/repertorio/${toca.id}` : elegir} className={cn(AMARILLO, clase)}>{toca ? 'Añadir canciones' : 'Elegir qué tocáis'}</Link>;
    return (
        <Pagina f={f} hoy={hoy} ahora={ahora} accion={accion}
            atajos={<>
                {b && <button type="button" onClick={() => setCompartir(true)} className={PASTILLA}><Share aria-hidden strokeWidth={2.2} />Compartir</button>}
                {editar ? <Link to={editar} className={PASTILLA}><Pencil aria-hidden strokeWidth={2.2} />Editar</Link> : <button type="button" onClick={hacerBolo} className={PASTILLA}><CalendarPlus aria-hidden strokeWidth={2.2} />Poner sitio y horario</button>}
            </>}
            sinHoras={!f.hora && !horarioDe(f).length && <><p className="mt-2 text-[16px] leading-snug text-muted-foreground md:text-[17px]">La llegada, la prueba de sonido, la cena y a qué hora tocáis.</p>{editar ? <Link to={editar} className={cn(GRIS, 'mt-4')}>Poner el horario</Link> : <button type="button" onClick={hacerBolo} className={cn(GRIS, 'mt-4')}>Poner el horario</button>}</>}>
            {es && <QuienVa f={f} hoy={hoy} uid={uid} sets={sets.map(s => s.r)} esHoy />}
            <ElSet sets={sets} canciones={canciones} ponerSet={elegir} />
            {!es && <QuienVa f={f} hoy={hoy} uid={uid} sets={sets.map(s => s.r)} esHoy={false} />}
            <PorHacer f={f} />
            {b && (b.contacto || b.telefono || b.notas) && (
                <Parte titulo="Lo que hay que saber">
                    <Filas className="mt-2" filas={[
                        ...(b.contacto ? [{ etiqueta: 'Os recibe', valor: b.contacto }] : []),
                        ...(b.telefono ? [{ etiqueta: 'Teléfono', valor: <>{b.telefono}{telefono && <span className="flex gap-x-5"><a href={`tel:${telefono.tel}`} className={ENLACE}>Llamar</a><a href={telefono.whatsapp} target="_blank" rel="noopener noreferrer" className={cn(ENLACE, 'text-muted-foreground')}>WhatsApp</a></span>}</> }] : []),
                        ...(b.notas ? [{ etiqueta: 'Notas', valor: <span className="whitespace-pre-line">{b.notas}</span> }] : []),
                    ]} />
                </Parte>
            )}
            {b && <CompartirBolo abierta={compartir} onCerrar={() => setCompartir(false)} bolo={b} />}
        </Pagina>
    );
}

/** El de otra persona que te ha dicho que sí */
function DeOtro({ f, hoy }: { f: Fecha; hoy: Date }) {
    const navigate = useNavigate(), ahora = useAhora(), { crearBolo } = useCancionero(), e = f.evento!, { organizador, escribirA } = useBolo(e.id, e);
    const quien = organizador?.displayName || e.organizerName || 'Quien organiza', corto = enCorto(quien, 16);
    // Con su set, su gente y sus tareas, como cualquier otro de tus bolos
    const montarlo = () => { const b = crearBolo({ titulo: f.titulo, fecha: f.dia, lugar: f.lugar || undefined, horario: horarioDe(f), contacto: quien }); navigate(`/mis-bolos/bolo_${b.id}`, { replace: true }); };
    const suyo = <Quien a={`/profile/${e.organizerId}`} foto={organizador?.photoURL} nombre={quien} linea="Lo organiza" />;
    return (
        <Pagina f={f} hoy={hoy} ahora={ahora} accion={clase => <button type="button" onClick={() => escribirA(e.organizerId)} className={cn(AMARILLO, clase)}>Escribir a {corto}</button>} lado={<div className="mt-6">{suyo}</div>}
            atajos={<Link to={`/eventos/${e.id}`} className={PASTILLA}>Ver el anuncio</Link>}>
            <div className="mt-8 lg:hidden">{suyo}</div>
            <Parte titulo="Lo que hay que saber"><Filas className="mt-2" filas={[{ etiqueta: 'Pagan', valor: precioBolo(e.price) }, ...(f.lugar ? [{ etiqueta: 'Dónde', valor: f.lugar }] : [])]} /></Parte>
            <Parte titulo="Qué tocáis y quién va">
                <p className="mt-2 max-w-[56ch] text-[16px] leading-snug text-muted-foreground md:text-[17px]">Pon tu repertorio, di quién viene y apunta lo que quede por hacer. Lo tienes todo aquí, también sin cobertura.</p>
                <button type="button" onClick={montarlo} className={cn(GRIS, 'mt-4')}>Prepararlo</button>
            </Parte>
        </Pagina>
    );
}
