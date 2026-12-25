import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { ciudadCorta, norm } from '../../components/bolos/tablon';
import { Detalles, Fotos, PonerFoto } from '../../components/colgar/Extras';
import { CuantoPagas, DondeEs, ParaQue, QueBuscas, QueDia, type Pone } from '../../components/colgar/Paneles';
import { Paso } from '../../components/colgar/Paso';
import { queBusca } from '../../components/detalle-bolo/ficha';
import { Segmentos, Vacio } from '../../components/tarjetas/Controles';
import { Elige } from '../../components/tarjetas/Elige';
import { Opcion } from '../../components/tarjetas/Elegir';
import { FilaBolo, FilaSeBusca, TarjetaAnuncio, TarjetaBolo, TarjetaSeBusca } from '../../components/tarjetas/Tarjetas';
import { Bloque, Campo, Eleccion, Interruptor, Texto } from '../../components/ui/campos';
import { Escribir } from '../../components/ui/Escribir';
import { AMARILLO, ENLACE, ENTRADA, GRIS } from '../../components/ui/estilos';
import { CAMPO_FILA, FilaCon, Filita, Filitas } from '../../components/ui/filitas';
import { useAuth } from '../../context/AuthContext';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import {
    anuncioDe, borradorDe, borradorDeAnuncio, BORRADORES, categoriaDe, CATEGORIAS, conParametros, decirDia, EN_BLANCO, ESTADOS, eventoDe, faltaDecir, guardarBorradores, LAPSOS, leerBorradores, tituloDe, TRATOS,
    type Borrador, type BorradorEquipo, type Borradores, type Clase, type Hueco,
} from '../../lib/colgar';
import { subirFotos, type Foto } from '../../lib/fotos';
import { loPedido } from '../../lib/pedido';
import { conPuntos, mayuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { visto } from '../../lib/vistos';
import { anuncioService } from '../../services/anuncioService';
import { colgarBolo, colgarEquipo } from '../../services/colgarService';
import { eventService } from '../../services/eventService';
import type { Event, Listing } from '../../types';

const CIUDADES = ['Barcelona', 'Girona', 'Tarragona', 'Madrid', 'Valencia', 'Sevilla', 'Málaga'];
const CLASES: { id: Clase; nombre: string; a: string }[] = [{ id: 'bolo', nombre: 'Un bolo', a: '/publicar' }, { id: 'grupo', nombre: 'Se busca', a: '/publicar?para=grupo' }, { id: 'equipo', nombre: 'Equipo', a: '/market/create' }];
// Las fotos elegidas viven aquí mientras se entra en la cuenta: no caben en el almacenamiento del móvil
const elegidas: { equipo: Foto[]; sitio: Foto | null } = { equipo: [], sitio: null };
const recordar = (equipo: Foto[], sitio: Foto | null) => { elegidas.equipo = equipo; elegidas.sitio = sitio; };
/** Cada publicación guarda sus fotos en su carpeta */
const carpeta = (de: 'listings' | 'events', uid: string) => `${de}/${uid}/${Date.now()}`;

/** Lo tuyo que ya está publicado, para editarlo */
type YaEsta = { bolo: Event } | { anuncio: Listing };

/** Publicar un bolo, un «se busca» o algo de equipo */
export default function Colgar() {
    const { pathname, search } = useLocation(), [params] = useSearchParams();
    const clase: Clase = pathname.startsWith('/market') ? 'equipo' : params.get('para') === 'grupo' ? 'grupo' : 'bolo', editar = params.get('editar') ?? '';
    return editar ? <Editar key={editar} id={editar} equipo={clase === 'equipo'} /> : <Pantalla key={pathname + search} clase={clase} />;
}

function Editar({ id, equipo }: { id: string; equipo: boolean }) {
    const { user, loading } = useAuth();
    const [x, setX] = useState<YaEsta | null | undefined>(() => { const bolo = !equipo && visto('bolo', id), anuncio = equipo && visto('anuncio', id); return bolo ? { bolo } : anuncio ? { anuncio } : undefined; });
    useEffect(() => {
        let vivo = true;
        const llega = (y: YaEsta | null) => { if (vivo) setX(antes => y ?? antes ?? null); };
        if (equipo) void anuncioService.leer(id).then(anuncio => llega(anuncio && { anuncio })).catch(() => llega(null)); else void eventService.getEventById(id).then(bolo => llega(bolo && { bolo }));
        return () => { vivo = false; };
    }, [id, equipo]);
    if (x === undefined || loading) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-foreground/50" aria-label="Cargando" /></div>;
    const dueno = x && ('bolo' in x ? x.bolo.organizerId : x.anuncio.userId);
    if (!x || dueno !== user?.uid) return <div className="lado pt-16"><Vacio objeto="/images/3d/etiqueta.webp" titulo="Esto no lo puedes editar" a="/profile" boton="Ver lo mío">{x ? 'Lo ha publicado otra persona.' : 'Puede que ya no esté.'}</Vacio></div>;
    return <Pantalla clase={'anuncio' in x ? 'equipo' : x.bolo.para === 'grupo' ? 'grupo' : 'bolo'} yaEsta={x} />;
}

function Pantalla({ clase, yaEsta }: { clase: Clase; yaEsta?: YaEsta }) {
    const navigate = useNavigate(), lugar = useLocation(), [params] = useSearchParams(), hoy = useHoy();
    const { user, userProfile, profileLoading } = useAuth(), bolo = yaEsta && 'bolo' in yaEsta ? yaEsta.bolo : undefined, anuncio = yaEsta && 'anuncio' in yaEsta ? yaEsta.anuncio : undefined;
    const antes = useMemo(() => bolo && borradorDe(bolo, queBusca(bolo)), [bolo]);
    const [b, setB] = useState<Borradores>(() => {
        const g = leerBorradores();
        return antes ? { ...g, [clase]: antes } : anuncio ? { ...g, equipo: borradorDeAnuncio(anuncio) } : conParametros(g, clase, params, hoy);
    });
    useEffect(() => { if (!yaEsta) guardarBorradores(b); }, [b, yaEsta]);
    const [fotos, setFotos] = useState<Foto[]>(() => anuncio ? (anuncio.images || []).map(url => ({ url })) : elegidas.equipo), [sitio, setSitio] = useState<Foto | null>(yaEsta ? bolo?.imageUrl ? { url: bolo.imageUrl } : null : elegidas.sitio);
    useEffect(() => { if (!yaEsta) recordar(fotos, sitio); }, [fotos, sitio, yaEsta]);
    useTitulo(yaEsta ? 'Editar' : 'Publicar');

    // ── Tu ciudad se da por dicha en lo tuyo; un bolo puede ser en cualquier sitio ──
    const mia = ciudadCorta(userProfile?.location) || '';
    const ciudades = useMemo(() => [...new Map([mia, loPedido().donde, ...CIUDADES].filter(Boolean).map(c => [norm(c), c])).values()], [mia]);
    const t = useMemo<Borradores>(() => ({ bolo: b.bolo, grupo: { ...b.grupo, donde: b.grupo.donde || mia }, equipo: { ...b.equipo, donde: b.equipo.donde || mia } }), [b, mia]);
    const x = clase === 'equipo' ? EN_BLANCO : t[clase], q = t.equipo, faltan = faltaDecir(t, clase);

    // ── Al contestar algo que faltaba, se abre lo siguiente ──
    const [abierto, setAbierto] = useState<Hueco | null>(() => yaEsta ? null : faltaDecir(b, clase)[0] ?? null), [avisa, setAvisa] = useState(false);
    const pon = (h: Hueco): Pone<Borrador> => (cambio, listo) => {
        const n = { ...t, [clase]: { ...t[clase], ...cambio } } as Borradores;
        if (Object.keys(cambio).length) setB(n);
        if (listo) setAbierto(faltaDecir(n, clase).find(s => s !== h) ?? null);
    };
    const cambia = (cambio: Partial<Borrador & BorradorEquipo>) => setB({ ...t, [clase]: { ...t[clase], ...cambio } } as Borradores);

    // ── Publicarlo ──
    const [va, setVa] = useState(false), de = { uid: user?.uid ?? '', nombre: userProfile?.displayName || user?.displayName || 'Alguien de Musikeeo', foto: userProfile?.photoURL || user?.photoURL };
    const publicado = (a: string) => { recordar([], null); navigate(a, { replace: true, state: { recien: true } }); window.scrollTo(0, 0); };
    const publicar = async () => {
        if (va) return;
        if (faltan.length) { setAvisa(true); if (clase === 'equipo') document.getElementById(`campo-${faltan[0]}`)?.focus(); else setAbierto(faltan[0]); return; }
        const vuelve = lugar.pathname + lugar.search;
        if (!user) { navigate('/login', { state: { from: vuelve } }); return; }
        if (!profileLoading && !userProfile?.onboardingCompleted) { navigate('/onboarding', { state: { from: vuelve } }); return; }
        setVa(true);
        try {
            if (clase === 'equipo') {
                const nuevo = anuncioDe(q, de, await subirFotos(fotos, carpeta('listings', user.uid)));
                if (anuncio) {
                    const { title, description, category, condition, type, price, priceUnit, urgent, images, userLocation } = nuevo;
                    await anuncioService.cambiar(anuncio, { title, description, category, condition, type, price, priceUnit, urgent, images, userLocation });
                    toast.success('Cambiado');
                    navigate(`/market/${anuncio.id}`, { replace: true });
                    return;
                }
                const id = await colgarEquipo(nuevo);
                guardarBorradores({ ...t, equipo: { ...BORRADORES.equipo, donde: q.donde } });
                publicado(`/market/${id}`);
                return;
            }
            const [foto] = sitio ? await subirFotos([sitio], carpeta('events', user.uid)) : [];
            const nuevo = { ...eventoDe(x, clase, de, hoy), ...(foto ? { imageUrl: foto } : {}) };
            if (bolo) {
                // Si se busca lo mismo, sus etiquetas se quedan (pueden venir de otro sitio)
                if (x.pide === antes?.pide) nuevo.tags = [...(bolo.tags || []).filter(t => norm(t) !== 'negociable'), ...(x.negociable && x.precio ? ['Negociable'] : [])];
                await eventService.cambiar(bolo, nuevo);
                toast.success('Cambiado');
                navigate(`/eventos/${bolo.id}`, { replace: true });
                return;
            }
            const id = await colgarBolo(nuevo);
            guardarBorradores({ ...t, [clase]: BORRADORES[clase] });
            publicado(`/eventos/${id}`);
        } catch (error) {
            console.error('No se ha podido publicar:', error);
            toast.error('No se ha podido publicar. Está todo guardado: prueba otra vez.');
            setVa(false);
        }
    };
    const boton = (clases: string) => (
        <button type="button" onClick={() => void publicar()} aria-busy={va} className={cn(faltan.length ? GRIS : AMARILLO, 'w-full transition-colors duration-300', clases)}>
            {va ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Publicándolo" /> : yaEsta ? 'Guardar los cambios' : 'Publicar'}
        </button>
    );

    // ── Así se verá: las mismas tarjetas de las listas ──
    const evento = clase === 'equipo' ? null : { ...eventoDe(x, clase, de, hoy), id: bolo?.id ?? 'boceto', ...(sitio ? { imageUrl: sitio.url } : {}), title: x.titulo.trim() || tituloDe(x, clase) || (clase === 'grupo' ? 'Se busca…' : '¿A quién buscas?') };
    const enTarjeta = clase === 'equipo' ? <TarjetaAnuncio l={{ ...anuncioDe(q, de, fotos.map(f => f.url)), id: 'boceto', title: q.cosa || '¿Qué es?' } as Listing} /> : clase === 'grupo' ? <TarjetaSeBusca e={evento!} /> : <TarjetaBolo e={evento!} />;
    const enFila = evento && !faltan.length && (clase === 'grupo' ? <FilaSeBusca e={evento} /> : <FilaBolo e={evento} />);

    return (
        <Escribir titulo={yaEsta ? 'Editar' : 'Publicar'} atras={yaEsta ? '/profile' : '/inicio'} barra={boton('')} lado={<>
            <p className="mb-3 text-[16px] font-semibold text-foreground">Así se verá</p>
            <div inert>{enTarjeta}</div>
            {boton('mt-7')}
            <p className="mt-3 text-center text-[15px] leading-snug text-muted-foreground">{user ? 'Lo ve todo el mundo. Se puede editar o borrar cuando quieras.' : 'Te pediremos entrar. Lo que has puesto no se pierde.'}</p>
        </>}>
            {!yaEsta && <Segmentos etiqueta="Qué vas a publicar" className="mt-4 md:mt-6 md:w-max" opciones={CLASES.map(c => ({ a: c.a, nombre: c.nombre, puesta: c.id === clase }))} />}
            <div className="mt-6 md:mt-8">
                {clase === 'equipo'
                    ? <DeEquipo q={q} fotos={fotos} ponFotos={setFotos} ciudades={ciudades} falta={avisa ? faltan : []} cambia={cambia} />
                    : <DeBolo clase={clase} x={x} hoy={hoy} ciudades={ciudades} abierto={abierto} alAbrir={setAbierto} pon={pon} faltan={faltan} sitio={sitio} ponSitio={setSitio} cambia={cambia} />}
            </div>
            {enFila && <section aria-label="Así se verá" className="mt-9 lg:hidden"><h2 className="mb-3 text-[16px] font-semibold text-foreground">Así se verá</h2><div inert className="rounded-[24px] border border-hairline-strong p-4">{enFila}</div></section>}
            <p className="mt-6 text-[15px] leading-snug text-muted-foreground lg:hidden">{user ? 'Lo ve todo el mundo. Se puede editar o borrar cuando quieras.' : 'Al publicarlo te pediremos entrar. Lo que has puesto no se pierde.'}</p>
            <div className="mt-6 hidden md:block lg:hidden">{boton('')}</div>
        </Escribir>
    );
}

// ─── Un bolo o un «se busca»: cinco preguntas, de una en una ─────────────────
function DeBolo({ clase, x, hoy, ciudades, abierto, alAbrir, pon, faltan, sitio, ponSitio, cambia }: {
    clase: 'bolo' | 'grupo'; x: Borrador; hoy: Date; ciudades: string[]; abierto: Hueco | null; alAbrir: (h: Hueco) => void; pon: (h: Hueco) => Pone<Borrador>; faltan: Hueco[];
    sitio: Foto | null; ponSitio: (f: Foto | null) => void; cambia: (c: Partial<Borrador>) => void;
}) {
    const grupo = clase === 'grupo', dia = decirDia(x, hoy), [mas, setMas] = useState(() => Object.keys(x.detalles).length > 0 || !!x.titulo || !!sitio);
    const precio = x.precio === null ? '' : x.precio === 0 ? 'Lo hablamos' : `${conPuntos(x.precio)} €${x.negociable ? ', negociable' : ''}`;
    const paso = (id: Hueco, pregunta: string, que: string, valor: string, dentro: ReactNode) => <Paso key={id} id={id} pregunta={pregunta} que={que} valor={valor} abierto={abierto === id} alAbrir={() => alAbrir(id)}>{dentro}</Paso>;
    return (
        <>
            <div className="space-y-3">
                {paso('que', grupo ? '¿Qué te falta?' : '¿A quién buscas?', grupo ? 'Me falta' : 'Busco', mayuscula(x.pide), <QueBuscas clase={clase} b={x} hoy={hoy} ciudades={ciudades} pone={pon('que')} />)}
                {paso('motivo', '¿Para qué es?', 'Para', mayuscula(x.motivo), <ParaQue clase={clase} b={x} hoy={hoy} pone={pon('motivo')} />)}
                {paso('cuando', grupo ? '¿Para cuándo?' : '¿Qué día?', 'Cuándo', dia === 'cuando sea' && !grupo ? 'Sin fecha todavía' : mayuscula(dia), <QueDia clase={clase} b={x} hoy={hoy} pone={pon('cuando')} />)}
                {paso('donde', '¿Dónde es?', 'Dónde', x.donde, <DondeEs donde={x.donde} ciudades={ciudades} pone={pon('donde')} />)}
                {paso('cuanto', '¿Cuánto pagas?', 'Pagas', precio, <CuantoPagas b={x} pone={pon('cuanto')} />)}
            </div>
            <div className={cn('mt-9 transition-opacity duration-300', faltan.length > 1 && 'hidden')}>
                <Campo que="Cuéntalo con tus palabras" nota="Si quieres. Cuanto más claro, mejores respuestas."><Texto valor={x.cuenta} alEscribir={cuenta => cambia({ cuenta })} ejemplo={grupo ? 'Qué tocáis, cada cuánto ensayáis, qué os gustaría encontrar…' : 'La música que os gusta, cuánta gente va, cómo es el sitio…'} /></Campo>
                {!mas ? <button type="button" onClick={() => setMas(true)} className={cn(ENLACE, 'mt-4')}>{grupo ? 'Cambiar el título' : 'Añadir detalles: duración, sonido, comida…'}</button> : (
                    <div className="mt-8 space-y-8">
                        {!grupo && (
                            <Bloque que="Foto del sitio">
                                {sitio ? <div className="flex items-center gap-5"><img src={sitio.url} alt="" className="h-[84px] w-[112px] rounded-[16px] object-cover" /><button type="button" onClick={() => ponSitio(null)} className={ENLACE}>Quitarla</button></div>
                                    : <PonerFoto alElegir={([f]) => ponSitio(f)} className="pulsable flex h-[92px] items-center justify-center rounded-[18px] border-2 border-dashed border-foreground/20 text-[16px] font-semibold text-foreground">Añadir una foto</PonerFoto>}
                            </Bloque>
                        )}
                        <Filitas titulo="Detalles">
                            <Filita que="Título"><input value={x.titulo} onChange={e => cambia({ titulo: e.target.value.slice(0, 80) })} placeholder={tituloDe(x, clase) || 'Sale solo'} className={CAMPO_FILA} /></Filita>
                            {!grupo && <Detalles d={x.detalles} dia={x.dia} hoy={hoy} alCambiar={detalles => cambia({ detalles })} />}
                        </Filitas>
                    </div>
                )}
            </div>
        </>
    );
}

// ─── Equipo: fotos, qué es, cuánto y cómo está ───────────────────────────────
function DeEquipo({ q, fotos, ponFotos, ciudades, falta, cambia }: { q: BorradorEquipo; fotos: Foto[]; ponFotos: (f: Foto[]) => void; ciudades: string[]; /** Lo que se ha intentado publicar sin decir */ falta: Hueco[]; cambia: (c: Partial<BorradorEquipo>) => void }) {
    const categoria = q.categoria || (q.cosa.trim() ? categoriaDe(q.cosa) : ''), mal = (t: string) => <span className="font-semibold text-destructive">{t}</span>;
    return (
        <div className="space-y-7">
            <Bloque que="Fotos" nota="Hasta tres"><Fotos fotos={fotos} alCambiar={ponFotos} /></Bloque>
            <Bloque que="¿Qué quieres hacer?"><div className="flex flex-wrap gap-2">{TRATOS.map(t => <Eleccion key={t.id} puesta={q.trato === t.id} onClick={() => cambia({ trato: t.id })}>{{ venta: 'Venderlo', alquiler: 'Alquilarlo', prestamo: 'Prestarlo' }[t.id]}</Eleccion>)}</div></Bloque>
            <Campo que="¿Qué es?" nota={falta.includes('que') && mal('Falta decir qué es.')}><input id="campo-que" value={q.cosa} onChange={e => cambia({ cosa: e.target.value.slice(0, 80) })} placeholder="Fender Telecaster de 2015" enterKeyHint="next" className={ENTRADA} /></Campo>
            <Bloque que="Categoría">
                <Elige titulo="Categoría" boton={b => (
                    <button type="button" id={b.id} onClick={b.onClick} aria-haspopup="dialog" aria-expanded={b.abierto} className={cn(ENTRADA, 'flex items-center justify-between text-left')}>
                        <span className={cn(!categoria && 'text-muted-foreground/75')}>{CATEGORIAS.find(c => c.id === categoria)?.nombre ?? 'Se pone sola al decir qué es'}</span><ChevronDown aria-hidden className="h-5 w-5 text-muted-foreground" />
                    </button>
                )}>{cerrar => <div role="listbox" aria-label="Categoría">{CATEGORIAS.map(c => <Opcion key={c.id} puesta={c.id === categoria} onClick={() => { cambia({ categoria: c.id }); cerrar(); }}>{c.nombre}</Opcion>)}</div>}</Elige>
            </Bloque>
            {q.trato !== 'prestamo' && (
                <div>
                    <Campo que={q.trato === 'alquiler' ? 'Precio del alquiler' : 'Precio'} al={<span className="px-3 text-[17px] font-semibold text-muted-foreground">€</span>} nota={falta.includes('cuanto') && mal('Falta el precio.')}>
                        <input id="campo-cuanto" inputMode="numeric" autoComplete="off" placeholder={q.precio === 0 ? 'Lo hablamos' : '350'} value={q.precio ? conPuntos(q.precio) : ''} onChange={e => { const n = Number(e.target.value.replace(/\D/g, '')); cambia({ precio: n ? Math.min(999999, n) : null }); }} className={cn(ENTRADA, 'pr-12')} />
                    </Campo>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                        {q.trato === 'alquiler' && LAPSOS.map(l => <Eleccion key={l.id} puesta={q.unidad === l.id} onClick={() => cambia({ unidad: l.id })} className="h-10 px-4 text-[15px]">{l.nombre}</Eleccion>)}
                        <Eleccion puesta={q.precio === 0} onClick={() => cambia({ precio: q.precio === 0 ? null : 0 })} className="h-10 px-4 text-[15px]">Lo hablamos</Eleccion>
                    </div>
                </div>
            )}
            <div>
                <Campo que="¿Dónde está?" nota={falta.includes('donde') && mal('Falta decir dónde está.')}><input id="campo-donde" value={q.donde} onChange={e => cambia({ donde: e.target.value.slice(0, 60) })} placeholder="Barrio, pueblo o ciudad" autoComplete="address-level2" className={ENTRADA} /></Campo>
                {!q.donde.trim() && <div className="mt-2.5 flex flex-wrap gap-2">{ciudades.slice(0, 5).map(c => <Eleccion key={c} puesta={false} onClick={() => cambia({ donde: c })} className="h-10 px-4 text-[15px]">{c}</Eleccion>)}</div>}
            </div>
            <Bloque que="¿Cómo está?"><div className="flex flex-wrap gap-2">{ESTADOS.map(e => <Eleccion key={e.id} puesta={q.estado === e.id} onClick={() => cambia({ estado: e.id })}>{e.nombre}</Eleccion>)}</div></Bloque>
            <Campo que="Descripción"><Texto valor={q.cuenta} max={600} alEscribir={cuenta => cambia({ cuenta })} ejemplo="Los años que tiene, si lleva funda, algún golpe que haya que contar…" /></Campo>
            <Filitas><FilaCon nombre="Me corre prisa" nota="Sale con la etiqueta «Urge»"><Interruptor puesto={q.urge} etiqueta="Me corre prisa" onClick={() => cambia({ urge: !q.urge })} /></FilaCon></Filitas>
        </div>
    );
}
