import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { faltaDe } from '../../config/faltas';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { colorDe } from '../../lib/carteles';
import {
    anuncioDe, borradorDe, BORRADORES, conParametros, decirDia, deRodrigo, EN_BLANCO, ESTADOS, eventoDe, faltaDecir, guardarBorradores, leerBorradores, otroColor, tituloDe, TRATOS,
    type Borrador, type BorradorEquipo, type Borradores, type Clase, type Hueco,
} from '../../lib/colgar';
import { colgarDeNuevo } from '../../lib/descolgar';
import { subirFotos, type Foto } from '../../lib/fotos';
import { aMuro } from '../../lib/frase';
import { loPedido } from '../../lib/pedido';
import { conPuntos } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { recuerda, visto } from '../../lib/vistos';
import { anuncioService } from '../../services/anuncioService';
import { eventService } from '../../services/eventService';
import type { Event, Listing } from '../../types';
import { ciudadCorta, diaSemana, fechaDe, horaDe, mesCorto, norm, precioBolo } from '../../components/bolos/tablon';
import { CAMPO_FILA, Colores, Cuartilla, Detalles, Entre, Filita, Filitas, Fotos, PonerFoto } from '../../components/colgar/Extras';
import { CuantoPagas, CuantoPides, DondeEs, ParaQue, QueBuscas, QueCosa, QueDia, QueHaces } from '../../components/colgar/Paneles';
import { queBusca } from '../../components/detalle-bolo/ficha';
import { Cartel } from '../../components/muro/Cartel';
import { Redondo, Titular, Trazo } from '../../components/muro/Descolgado';
import { Tira } from '../../components/muro/Frase';
import { ParedDeFondo } from '../../components/muro/ParedDeFondo';
import { Anuncio, Nota } from '../../components/muro/Piezas';
import { AMARILLO, ENLACE, GRIS, NEGRO } from '../../components/ruta/piezas';
import '../../muro.css';

const CIUDADES = ['Barcelona', 'Girona', 'Tarragona', 'Madrid', 'Valencia', 'Sevilla', 'Málaga'];
const CLASES: { id: Clase; nombre: string; a: string }[] = [{ id: 'bolo', nombre: 'Un bolo', a: '/publicar' }, { id: 'grupo', nombre: 'Se busca', a: '/publicar?para=grupo' }, { id: 'equipo', nombre: 'Equipo', a: '/market/create' }];
// Las fotos elegidas viven aquí mientras se entra en la cuenta: no caben en el almacenamiento del móvil
let elegidas: { equipo: Foto[]; sitio: Foto | null } = { equipo: [], sitio: null };

/** Colgar algo en el muro: un bolo, un «se busca» o equipo. Se rellena una frase y el papel se va pintando */
export default function Colgar() {
    const { pathname, search } = useLocation(), [params] = useSearchParams();
    const clase: Clase = pathname.startsWith('/market') ? 'equipo' : params.get('para') === 'grupo' ? 'grupo' : 'bolo', editar = params.get('editar') ?? '';
    return editar ? <Retocar key={editar} id={editar} /> : <Pantalla key={pathname + search} clase={clase} />;
}

/** Algo tuyo que ya está colgado: la misma frase, con lo que pone */
function Retocar({ id }: { id: string }) {
    const { user, loading } = useAuth();
    const [e, setE] = useState<Event | null | undefined>(() => visto('bolo', id));
    useEffect(() => { let vivo = true; void eventService.getEventById(id).then(x => { if (vivo) setE(antes => x ?? antes ?? null); }); return () => { vivo = false; }; }, [id]);
    if (e === undefined || loading) return <div className="flex min-h-[60vh] items-center justify-center"><ParedDeFondo /><Loader2 className="h-7 w-7 animate-spin text-foreground/50" aria-label="Cargando" /></div>;
    if (!e || e.organizerId !== user?.uid) return <div className="lado pb-16 pt-10"><ParedDeFondo /><Titular>Esto no lo puedes retocar.</Titular><p className="mt-4 text-[19px] leading-snug text-foreground/80">{e ? 'Lo ha colgado otra persona.' : 'Puede que ya no esté en el muro.'}</p><Link to="/muro" className={`${GRIS} mt-7`}>Ir al muro</Link></div>;
    return <Pantalla clase={e.para === 'grupo' ? 'grupo' : 'bolo'} yaColgado={e} />;
}

function Pantalla({ clase, yaColgado }: { clase: Clase; yaColgado?: Event }) {
    const navigate = useNavigate(), lugar = useLocation(), [params] = useSearchParams(), hoy = useHoy();
    const { user, userProfile, profileLoading } = useAuth();
    const antes = useMemo(() => yaColgado && borradorDe(yaColgado, queBusca(yaColgado)), [yaColgado]);
    const [b, setB] = useState<Borradores>(() => {
        const g = leerBorradores(), draft = (lugar.state as { eventDraft?: Parameters<typeof deRodrigo>[0] } | null)?.eventDraft;
        if (antes) return { ...g, [clase]: antes };
        const x = draft ? { ...g, bolo: deRodrigo(draft, hoy) } : conParametros(g, clase, params, hoy);
        return x.bolo.color ? x : { ...x, bolo: { ...x.bolo, color: otroColor() } };
    });
    useEffect(() => { if (!yaColgado) guardarBorradores(b); }, [b, yaColgado]);
    const [fotos, setFotos] = useState<Foto[]>(elegidas.equipo), [sitio, setSitio] = useState<Foto | null>(yaColgado ? yaColgado.imageUrl ? { url: yaColgado.imageUrl } : null : elegidas.sitio), [cual, setCual] = useState(0);
    useEffect(() => { if (!yaColgado) elegidas = { equipo: fotos, sitio }; }, [fotos, sitio, yaColgado]);
    // El muro, a mano: al colgarlo, el papel vuela hasta allí
    useEffect(() => { void import('../muro/Muro').catch(() => { /* sin red: ya se cargará */ }); }, []);
    useTitulo(yaColgado ? 'Retocar' : 'Colgar algo');

    // ── Tu ciudad se da por dicha en lo tuyo; un bolo puede ser en cualquier sitio ──
    const mia = ciudadCorta(userProfile?.location) || '';
    const ciudades = useMemo(() => [...new Map([mia, loPedido().donde, ...CIUDADES].filter(Boolean).map(c => [norm(c), c])).values()], [mia]);
    const t = useMemo<Borradores>(() => ({ bolo: b.bolo, grupo: { ...b.grupo, donde: b.grupo.donde || mia }, equipo: { ...b.equipo, donde: b.equipo.donde || mia } }), [b, mia]);
    const x = clase === 'equipo' ? EN_BLANCO : t[clase], q = t.equipo, faltan = faltaDecir(t, clase);

    // ── La frase: al decir algo que faltaba, se abre lo siguiente ──
    const reloj = useRef(0), abre = (h: Hueco | 'trato') => document.getElementById(`hueco-${h}`)?.click();
    useEffect(() => () => window.clearTimeout(reloj.current), []);
    const pon = <B extends Borrador | BorradorEquipo>(h: Hueco | 'trato', cerrar: () => void) => (cambio: Partial<B>, listo?: boolean) => {
        const n = { ...t, [clase]: { ...t[clase], ...cambio } } as Borradores;
        if (Object.keys(cambio).length) setB(n);
        if (!listo) return;
        cerrar();
        const sigue = faltaDecir(n, clase)[0];
        if (sigue && sigue !== h) reloj.current = window.setTimeout(() => abre(sigue), 340);
    };
    const cambia = (cambio: Partial<Borrador & BorradorEquipo>) => setB({ ...t, [clase]: { ...t[clase], ...cambio } } as Borradores);

    // ── Colgarlo ──
    const [va, setVa] = useState(false), de = { uid: user?.uid ?? '', nombre: userProfile?.displayName || user?.displayName || 'Alguien de Musikeeo', foto: userProfile?.photoURL || user?.photoURL };
    const vuela = (muro: string, papel: string, recien: { tipo: 'bolo' | 'anuncio'; id: string }) => {
        elegidas = { equipo: [], sitio: null };
        colgarDeNuevo('/publicar', () => { navigate(muro, { replace: true, state: { recien } }); window.scrollTo(0, 0); }, papel);
    };
    const colgarlo = async () => {
        if (va) return;
        if (faltan.length) { abre(faltan[0]); return; }
        const vuelve = lugar.pathname + lugar.search;
        if (!user) { navigate('/login', { state: { from: vuelve } }); return; }
        if (!profileLoading && !userProfile?.onboardingCompleted) { navigate('/onboarding', { state: { from: vuelve } }); return; }
        setVa(true);
        try {
            if (clase === 'equipo') {
                const nuevo = anuncioDe(q, de, await subirFotos(fotos, `listings/${user.uid}/${Date.now()}`));
                const id = await anuncioService.crear(nuevo);
                recuerda('anuncio', [{ ...nuevo, id } as Listing], l => [l.id]);
                guardarBorradores({ ...t, equipo: { ...BORRADORES.equipo, donde: q.donde } });
                vuela('/muro', `/market/${id}`, { tipo: 'anuncio', id });
                return;
            }
            const [foto] = sitio ? await subirFotos([sitio], `events/${user.uid}/${Date.now()}`) : [];
            const nuevo = { ...eventoDe(x, clase, de, hoy), ...(foto ? { imageUrl: foto } : {}) };
            if (yaColgado) {
                // Si se busca lo mismo, sus etiquetas se quedan (pueden venir de otro sitio)
                if (x.pide === antes?.pide) nuevo.tags = [...(yaColgado.tags || []).filter(t => norm(t) !== 'negociable'), ...(x.negociable && x.precio ? ['Negociable'] : [])];
                await eventService.cambiar(yaColgado, nuevo);
                toast.success('Cambiado');
                navigate(`/eventos/${yaColgado.id}`, { replace: true });
                return;
            }
            const id = await eventService.createEvent(nuevo);
            recuerda('bolo', [{ ...nuevo, id, createdAt: new Date().toISOString() }], e => [e.id]);
            guardarBorradores({ ...t, [clase]: { ...BORRADORES[clase], ...(clase === 'bolo' ? { color: otroColor(x.color) } : {}) } });
            const quien = faltaDe(x.falta);
            vuela(aMuro({ falta: quien?.id ?? 'bolo', cuando: x.sinDia ? '' : x.dia, donde: ciudadCorta(x.donde) }), `/eventos/${id}`, { tipo: 'bolo', id });
        } catch (error) {
            console.error('No se ha podido colgar:', error);
            toast.error('No se ha podido colgar. Está todo guardado: prueba otra vez.');
            setVa(false);
        }
    };

    // ── El papel ──
    const papel = clase === 'equipo'
        ? <Anuncio l={{ ...anuncioDe(q, de, fotos.map(f => f.url)), id: 'boceto', title: q.cosa || '¿Qué es?' } as Listing} cual={cual}
            boceto={q.trato === 'prestamo' ? { cifra: 'Gratis', nota: 'se presta' } : { cifra: q.precio === null ? '? €' : precioBolo(q.precio), nota: q.trato === 'alquiler' && q.precio !== 0 ? { dia: 'al día', semana: 'la semana', total: 'en total' }[q.unidad] : undefined }} />
        : <PapelBolo b={x} clase={clase} e={{ ...eventoDe(x, clase, de, hoy), id: yaColgado?.id ?? 'boceto' }} faltan={faltan} />;
    const dicho = clase === 'equipo' ? faltan.length === 0 : !!x.pide;
    const boton = (clases: string) => (
        <button type="button" onClick={() => void colgarlo()} aria-busy={va} className={cn(faltan.length ? GRIS : AMARILLO, 'min-w-[172px] transition-colors duration-300', clases)}>
            {va ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Colgándolo" /> : yaColgado ? 'Guardar los cambios' : 'Colgarlo'}
        </button>
    );
    const volver = () => { if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) navigate(-1); else navigate('/muro'); };

    return (
        <article className="lado pb-[calc(8rem+env(safe-area-inset-bottom))] md:pb-24">
            <ParedDeFondo />
            <div className="sticky top-[calc(env(safe-area-inset-top)+10px)] z-20 flex h-11 items-center gap-4 md:static md:mt-6 md:h-auto">
                <span className="md:hidden"><Redondo onClick={volver} etiqueta="Volver"><Trazo n="atras" /></Redondo></span>
                {yaColgado ? <button type="button" onClick={volver} className="hidden h-11 items-center gap-2 text-[16px] font-semibold text-foreground/75 hover:text-foreground md:inline-flex"><Trazo n="atras" className="h-5 w-5" /> Volver</button> : (
                    <nav aria-label="Qué vas a colgar" className="flex gap-5 rounded-full max-md:bg-sheet max-md:px-5 max-md:shadow-e2 md:gap-8">
                        {CLASES.map(c => (
                            <Link key={c.id} to={c.a} replace aria-current={c.id === clase ? 'page' : undefined}
                                className={cn('relative flex h-11 shrink-0 items-center text-[17px] font-semibold transition-colors md:text-[19px]', c.id === clase ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                                {c.nombre}{c.id === clase && <span aria-hidden className="absolute inset-x-0 bottom-1 h-[4px] rounded-full bg-primary" />}
                            </Link>
                        ))}
                    </nav>
                )}
            </div>

            <div className="colgar-dos">
                <div className="colgar-frase">
                    {clase === 'equipo' ? <FraseEquipo q={q} ciudades={ciudades} faltan={faltan} pon={pon} /> : <FraseBolo clase={clase} x={x} hoy={hoy} ciudades={ciudades} faltan={faltan} pon={pon} />}
                    <div className="mt-8 hidden items-center gap-6 md:flex">
                        {boton('')}
                        <p className="max-w-[34ch] text-[16px] leading-snug text-muted-foreground">{user ? 'Lo ve todo el que pase por el muro. Se puede retocar o descolgar cuando quieras.' : 'Al colgarlo te pediremos entrar. Lo que has puesto no se pierde.'}</p>
                    </div>
                </div>

                <div className="colgar-papel">
                    <div data-papel="/publicar">{papel}</div>
                    {clase === 'equipo' && fotos.length === 0 && <PonerFoto varias alElegir={fs => { setFotos(fs.slice(0, 3)); setCual(0); }} className={`${NEGRO} mx-auto mt-6 !flex w-max`}>Poner fotos</PonerFoto>}
                    {clase === 'equipo' && <Fotos fotos={fotos} cual={cual} alElegir={setCual} alCambiar={setFotos} />}
                    {clase === 'bolo' && <div className="mt-6"><Colores puesto={colorDe({ id: yaColgado?.id ?? 'boceto', ...eventoDe(x, clase, de, hoy) })} alElegir={color => cambia({ color })} /></div>}
                </div>

                <div className={cn('colgar-mas transition-opacity duration-500', !dicho && 'opacity-45')}>
                    {clase === 'equipo' ? <MasDelEquipo q={q} cambia={cambia} /> : <MasDelBolo clase={clase} x={x} hoy={hoy} sitio={sitio} ponSitio={setSitio} cambia={cambia} />}
                </div>
            </div>

            {createPortal(
                <div className="fixed inset-x-0 bottom-0 z-[45] md:hidden">
                    <span aria-hidden className="cristal absolute inset-0 border-t border-hairline" />
                    <div className="relative flex px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">{boton('flex-1')}</div>
                </div>, document.body)}
        </article>
    );
}

type Pon = <B extends Borrador | BorradorEquipo>(h: Hueco | 'trato', cerrar: () => void) => (cambio: Partial<B>, listo?: boolean) => void;

/** Cada trozo de la frase, con la palabra que lo une: no se separan al partir el renglón */
const Trozo = ({ une, children }: { une?: string; children: ReactNode }) => <span className="frase-trozo">{une && <span>{une}</span>}{children}</span>;

function FraseBolo({ clase, x, hoy, ciudades, faltan, pon }: { clase: 'bolo' | 'grupo'; x: Borrador; hoy: Date; ciudades: string[]; faltan: Hueco[]; pon: Pon }) {
    const grupo = clase === 'grupo', varios = /s$/.test(x.pide.split(' ')[0]) && !/^(un|una|unos|unas) /.test(x.pide);
    const dia = decirDia(x, hoy), hueco = (h: Hueco) => ({ id: `hueco-${h}`, vacia: faltan.includes(h), ahora: faltan[0] === h, encaja: true });
    const precio = x.precio === null ? '¿cuánto?' : x.precio === 0 ? 'lo que hablemos' : `${conPuntos(x.precio)} €${x.negociable ? ', negociable' : ''}`;
    const donde = <Trozo une="en"><Tira {...hueco('donde')} que="Dónde" texto={x.donde || '¿dónde?'} forma={0} giro={-0.7} ancho="min(380px, 86vw)">{cerrar => <DondeEs donde={x.donde} ciudades={ciudades} pone={pon('donde', cerrar)} />}</Tira></Trozo>;
    const cuando = x.motivo !== 'esta noche' && <Trozo><Tira {...hueco('cuando')} que="Qué día" texto={dia === 'cuando sea' && !grupo ? 'sin fecha todavía' : dia || '¿qué día?'} forma={2} giro={0.6} ancho="min(470px, 86vw)">{cerrar => <QueDia clase={clase} b={x} hoy={hoy} pone={pon('cuando', cerrar)} />}</Tira></Trozo>;
    return (
        <h1 className="frase-colgar">
            <Trozo une={grupo ? varios ? 'Me faltan' : 'Me falta' : 'Busco'}><Tira {...hueco('que')} que={grupo ? 'Qué te falta' : 'A quién buscas'} texto={x.pide || (grupo ? '¿qué?' : '¿a quién?')} forma={0} giro={-1.1} ancho="min(720px, 86vw)">{cerrar => <QueBuscas clase={clase} b={x} hoy={hoy} ciudades={ciudades} pone={pon('que', cerrar)} />}</Tira></Trozo>
            <Trozo une="para"><Tira {...hueco('motivo')} que="Para qué" texto={x.motivo || '¿qué?'} forma={1} giro={0.9} ancho="min(440px, 86vw)">{cerrar => <ParaQue clase={clase} b={x} hoy={hoy} pone={pon('motivo', cerrar)} />}</Tira></Trozo>
            {grupo && x.sinDia ? <>{donde}{cuando}</> : <>{cuando}{donde}</>}
            <Trozo une="y pago"><Tira {...hueco('cuanto')} que="Cuánto pagas" texto={precio} forma={1} giro={-0.9} ancho="min(400px, 86vw)">{cerrar => <CuantoPagas b={x} pone={pon('cuanto', cerrar)} />}</Tira></Trozo>
        </h1>
    );
}

function FraseEquipo({ q, ciudades, faltan, pon }: { q: BorradorEquipo; ciudades: string[]; faltan: Hueco[]; pon: Pon }) {
    const hueco = (h: Hueco) => ({ id: `hueco-${h}`, vacia: faltan.includes(h), ahora: faltan[0] === h, encaja: true });
    const precio = q.precio === null ? '¿cuánto?' : q.precio === 0 ? 'lo que hablemos' : `${conPuntos(q.precio)} €${q.trato === 'alquiler' ? { dia: ' al día', semana: ' a la semana', total: '' }[q.unidad] : ''}`;
    return (
        <h1 className="frase-colgar">
            <Trozo><Tira id="hueco-trato" encaja que="Qué haces con ello" texto={TRATOS.find(t => t.id === q.trato)!.verbo} forma={1} giro={0.8} ancho="min(360px, 86vw)">{cerrar => <QueHaces b={q} pone={pon('trato', cerrar)} />}</Tira></Trozo>
            <Trozo><Tira {...hueco('que')} que="Qué es" texto={q.cosa || '¿qué?'} forma={0} giro={-1.1} ancho="min(460px, 86vw)">{cerrar => <QueCosa b={q} pone={pon('que', cerrar)} />}</Tira></Trozo>
            {q.trato !== 'prestamo' && <Trozo une="por"><Tira {...hueco('cuanto')} que="Cuánto pides" texto={precio} forma={2} giro={0.7} ancho="min(400px, 86vw)">{cerrar => <CuantoPides b={q} pone={pon('cuanto', cerrar)} />}</Tira></Trozo>}
            <Trozo une="en"><Tira {...hueco('donde')} que="Dónde" texto={q.donde || '¿dónde?'} forma={0} giro={-0.7} ancho="min(380px, 86vw)">{cerrar => <DondeEs donde={q.donde} ciudades={ciudades} pone={pon('donde', cerrar)} />}</Tira></Trozo>
        </h1>
    );
}

/** El cartel (o la nota), con lo que ya se sabe; lo que falta, a media tinta */
function PapelBolo({ b, clase, e, faltan }: { b: Borrador; clase: 'bolo' | 'grupo'; e: Event; faltan: Hueco[] }) {
    if (clase === 'grupo') return <Nota enFicha e={{ ...e, title: e.title || 'Se busca…', ...(faltan.includes('donde') ? { location: '' } : {}) }} />;
    const f = b.dia ? fechaDe(e.date) : null, ciudad = ciudadCorta(b.donde), hora = horaDe(f);
    return (
        <Cartel a={null} e={{ ...e, title: e.title || '¿A quién buscas?' }} pie={[
            f ? { texto: `${diaSemana(f.d)} ${f.d.getDate()} ${mesCorto(f.d)}${hora ? `, ${hora}` : ''}` } : b.sinDia ? { texto: 'Fecha por fijar' } : { texto: '¿Qué día?', falta: true },
            ...(!ciudad ? [{ texto: '¿Dónde?', falta: true }] : norm(e.title).includes(norm(ciudad)) ? [] : [{ texto: ciudad }]),
            b.precio === null ? { texto: '¿Cuánto?', falta: true } : { texto: precioBolo(b.precio) },
        ]} />
    );
}

function MasDelBolo({ clase, x, hoy, sitio, ponSitio, cambia }: { clase: 'bolo' | 'grupo'; x: Borrador; hoy: Date; sitio: Foto | null; ponSitio: (f: Foto | null) => void; cambia: (c: Partial<Borrador>) => void }) {
    const [abierto, setAbierto] = useState(() => Object.keys(x.detalles).length > 0 || !!x.titulo || !!sitio);
    return (
        <>
            <Cuartilla titulo="Cuéntalo con tus palabras" valor={x.cuenta} alEscribir={cuenta => cambia({ cuenta })} ejemplo={clase === 'grupo' ? 'Qué tocáis, cada cuánto ensayáis, qué os gustaría encontrar…' : 'La música que os gusta, cuánta gente va, cómo es el sitio…'} />
            {!abierto ? <button type="button" onClick={() => setAbierto(true)} className={`${ENLACE} mt-7`}>{clase === 'grupo' ? 'Cambiar el titular' : 'Añadir detalles: duración, sonido, comida, cómo se paga'}</button> : (
                <div className="mt-9">
                    <Filitas>
                        <Filita que="Titular"><input value={x.titulo} onChange={e => cambia({ titulo: e.target.value.slice(0, 80) })} placeholder={tituloDe(x, clase) || 'Sale solo de la frase'} className={CAMPO_FILA} /></Filita>
                        {clase === 'bolo' && <>
                            <Filita que="Foto del sitio" sinCampo>
                                {sitio ? <span className="flex items-center gap-4 py-2.5"><img src={sitio.url} alt="" className="h-14 w-20 rounded-[4px] border-[3px] border-[#FCFBF7] object-cover shadow-e2" /><button type="button" onClick={() => ponSitio(null)} className={ENLACE}>Quitarla</button></span>
                                    : <PonerFoto alElegir={([f]) => ponSitio(f)} className={`${ENLACE} my-1.5 justify-self-start`}>Poner una</PonerFoto>}
                            </Filita>
                            <Detalles d={x.detalles} dia={x.dia} hoy={hoy} alCambiar={detalles => cambia({ detalles })} />
                        </>}
                    </Filitas>
                </div>
            )}
        </>
    );
}

function MasDelEquipo({ q, cambia }: { q: BorradorEquipo; cambia: (c: Partial<BorradorEquipo>) => void }) {
    return (
        <>
            <Cuartilla titulo="Cuéntalo con tus palabras" valor={q.cuenta} max={600} alEscribir={cuenta => cambia({ cuenta })} ejemplo="Los años que tiene, si lleva funda, algún golpe que haya que contar…" />
            <div className="mt-9">
                <Filitas>
                    <Filita que="Cómo está" sinCampo><Entre puesta={q.estado} opciones={ESTADOS.map(e => ({ valor: e.id, pastilla: e.nombre }))} alElegir={v => cambia({ estado: v ?? 'bueno' })} /></Filita>
                    <Filita que="Tienes prisa" sinCampo><Entre puesta={q.urge ? 'si' : 'no'} opciones={[{ valor: 'no', pastilla: 'No' }, { valor: 'si', pastilla: 'Sí, que lleve «Urge»' }]} alElegir={v => cambia({ urge: v === 'si' })} /></Filita>
                </Filitas>
            </div>
        </>
    );
}
