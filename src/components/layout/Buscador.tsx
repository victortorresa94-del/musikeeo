import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as TeclaReact, type ReactNode } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpLeft, Clock, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { buscarEnTodo, type Fichable, type Resultado } from '../../lib/buscar';
import { useAuth } from '../../context/AuthContext';
import { useBusquedasRecientes } from '../../hooks/useBusquedasRecientes';
import { explorarService } from '../../services/explorarService';
import { eventService } from '../../services/eventService';
import { MOMENTOS } from '../../config/categorias';
import { faltaDe } from '../../config/faltas';
import { aDonde, decirFrase, leerFrase } from '../../lib/frase';
import { Icono } from './iconos';
import { cancionesDeAqui, fichaDeAnuncio, fichaDeArtista, fichaDeBolo, fichaDeSala, fichaDeTecnico, FICHAS_FIJAS } from './fichas';

// El buscador de toda la app: entiende la frase («bajista el sábado en Girona») y la lleva a su
// pantalla, y debajo enseña músicos, bolos, equipo, salas, tus canciones y las pantallas. En el
// ordenador, en la barra de arriba (Ctrl K); en el móvil y la tableta, a pantalla completa.

type Parte = 'artistas' | 'bolos' | 'anuncios' | 'tecnicos' | 'salas';

// Lo que se busca se lee al abrir (y se guarda un minuto en los servicios). Cada parte entra
// cuando llega: no se espera a la más lenta
function useFichas(activo: boolean) {
    const { user } = useAuth();
    const uid = user?.uid ?? null;
    const [partes, setPartes] = useState<Partial<Record<Parte, Fichable[]>>>({});
    useEffect(() => {
        if (!activo) return;
        let vivo = true;
        const traer = <T,>(parte: Parte, lista: Promise<T[]>, ficha: (x: T) => Fichable) =>
            lista.then(xs => xs.map(ficha)).catch(() => [] as Fichable[])
                .then(xs => { if (vivo) setPartes(p => ({ ...p, [parte]: xs })); });
        void traer('artistas', explorarService.artistas(), fichaDeArtista);
        void traer('bolos', eventService.getUpcomingEvents(), fichaDeBolo);
        void traer('anuncios', explorarService.anuncios(), fichaDeAnuncio);
        void traer('tecnicos', explorarService.tecnicos(), fichaDeTecnico);
        void traer('salas', explorarService.salas(), fichaDeSala);
        return () => { vivo = false; };
    }, [activo]);
    const canciones = useMemo(() => (activo ? cancionesDeAqui(uid) : []), [activo, uid]);
    const fichas = useMemo(() => [...canciones, ...Object.values(partes).flat(), ...FICHAS_FIJAS], [canciones, partes]);
    return { fichas, cargando: Object.keys(partes).length < 5 };
}

function useBuscador(activo: boolean, alElegir: () => void) {
    const navigate = useNavigate();
    const idLista = useId();
    const [q, setQ] = useState('');
    const [marcado, setMarcado] = useState(-1);
    const { fichas, cargando } = useFichas(activo);
    const { recientes, apuntar, quitar } = useBusquedasRecientes('musikeeo-busquedas', q);
    const grupos = useMemo(() => buscarEnTodo(q, fichas), [q, fichas]);
    // «bajista sábado girona» ya es una frase entera: va directa a su pantalla
    const frase = useMemo(() => { const f = leerFrase(q, new Date()); return f.falta || f.cuando || f.donde ? f : null; }, [q]);
    const planos = useMemo(() => grupos.flatMap(g => g.items), [grupos]);

    const escribir = useCallback((v: string) => { setQ(v); setMarcado(-1); }, []);
    const ir = useCallback((a: string) => { apuntar(q); setQ(''); setMarcado(-1); alElegir(); navigate(a); }, [apuntar, q, alElegir, navigate]);
    const alTeclear = (e: TeclaReact<HTMLInputElement>) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!planos.length) return;
            e.preventDefault();
            const n = e.key === 'ArrowDown' ? marcado + 1 : marcado - 1;
            setMarcado(n < -1 ? planos.length - 1 : n >= planos.length ? -1 : n);
        } else if (e.key === 'Enter' && q.trim()) {
            e.preventDefault();
            ir(planos[marcado]?.a ?? aDonde(frase ?? { q: q.trim() }));
        }
    };
    return { q, escribir, frase, marcado, setMarcado, grupos, planos, cargando, recientes, quitar, ir, alTeclear, idLista };
}
type Estado = ReturnType<typeof useBuscador>;

// ─── Una fila de resultado ───────────────────────────────────────────────────
function Cara({ r }: { r: Fichable }) {
    const [rota, setRota] = useState(false);
    const redonda = r.tipo === 'artista' || r.tipo === 'sala' || r.tipo === 'tecnico';
    if (r.foto && !rota) {
        return <img src={r.foto} alt="" loading="lazy" decoding="async" onError={() => setRota(true)}
            className={cn('h-11 w-11 shrink-0 object-cover bg-fill', redonda ? 'rounded-full' : 'rounded-xl')} />;
    }
    if (r.objeto) {
        return (
            <span className="h-11 w-11 shrink-0 rounded-xl bg-fill flex items-center justify-center">
                <img src={r.objeto} alt="" loading="lazy" decoding="async" className="h-9 w-9 object-contain" />
            </span>
        );
    }
    return <span className={cn('h-11 w-11 shrink-0 bg-fill-strong flex items-center justify-center font-semibold text-foreground', redonda ? 'rounded-full' : 'rounded-xl')}>{r.titulo.slice(0, 1)}</span>;
}

function Fila({ r, id, marcado, onIr, onEncima }: { r: Resultado; id: string; marcado: boolean; onIr: () => void; onEncima: () => void }) {
    const ref = useRef<HTMLAnchorElement>(null);
    useEffect(() => { if (marcado) ref.current?.scrollIntoView({ block: 'nearest' }); }, [marcado]);
    return (
        <Link ref={ref} id={id} to={r.a} role="option" aria-selected={marcado} tabIndex={-1}
            onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onIr(); }}
            onPointerMove={e => { if (e.pointerType === 'mouse') onEncima(); }}
            className={cn('flex items-center gap-3 px-2.5 py-1.5 rounded-2xl active:bg-fill', marcado && 'bg-fill')}>
            <Cara r={r} />
            <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold text-foreground">{r.titulo}</span>
                {r.linea && <span className="block truncate text-[13px] text-muted-foreground">{r.linea}</span>}
            </span>
        </Link>
    );
}

const Salida = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
    <button onClick={onClick} className="w-full h-11 px-2.5 rounded-2xl flex items-center justify-between gap-3 text-[15px] font-semibold text-foreground hover:bg-fill active:bg-fill">
        <span className="truncate">{children}</span>
        <ArrowUpLeft className="h-4 w-4 shrink-0 rotate-90 text-muted-foreground" />
    </button>
);

// ─── Lo que se ve debajo de lo que escribes ──────────────────────────────────
function Resultados({ e, completa }: { e: Estado; completa?: boolean }) {
    const escrito = e.q.trim();
    if (!escrito) {
        return (
            <div className="p-2">
                {e.recientes.length > 0 && (
                    <section aria-label="Búsquedas recientes" className="mb-2">
                        <p className="px-2.5 pt-2 pb-1 text-[13px] font-semibold text-muted-foreground">Recientes</p>
                        {e.recientes.slice(0, completa ? 6 : 4).map(x => (
                            <div key={x} className="flex items-center rounded-2xl hover:bg-fill">
                                <button onClick={() => e.escribir(x)} className="flex-1 min-w-0 h-11 px-2.5 flex items-center gap-3 text-left text-[15px] text-foreground">
                                    <Clock className="h-[18px] w-[18px] shrink-0 text-muted-foreground" />
                                    <span className="truncate">{x}</span>
                                </button>
                                <button onClick={() => e.quitar(x)} aria-label={`Quitar «${x}» de recientes`} className="h-11 w-11 flex items-center justify-center text-muted-foreground hover:text-foreground">
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        ))}
                    </section>
                )}
                <section aria-label="Por momento">
                    <p className="px-2.5 pt-2 pb-2 text-[13px] font-semibold text-muted-foreground">¿Qué te falta?</p>
                    <div className="px-1 grid grid-cols-2 gap-2">
                        {MOMENTOS.slice(0, 4).map(m => (
                            <button key={m.slug} onClick={() => e.ir(m.destino)}
                                className={cn('pulsable relative h-[92px] rounded-[18px] overflow-hidden text-left', m.fondo)}>
                                <span className="absolute left-3.5 top-3 z-10 max-w-[58%] text-[14px] font-bold leading-[1.2] text-foreground">{m.titulo}</span>
                                <img src={m.imagen} alt="" loading="lazy" decoding="async" className="absolute -right-1 bottom-0 h-[84px] w-[46%] object-contain object-bottom" />
                            </button>
                        ))}
                    </div>
                </section>
            </div>
        );
    }
    const objeto = faltaDe(e.frase?.falta)?.objeto ?? '/images/3d/calendario.webp';
    return (
        <div className="p-2">
            {e.frase && (
                <button onClick={() => e.ir(aDonde(e.frase!))} className="pulsable mb-1 w-full flex items-center gap-3 rounded-2xl bg-pastel-mantequilla p-2.5 text-left">
                    <img src={objeto} alt="" decoding="async" className="h-14 w-14 shrink-0 object-contain" />
                    <span className="min-w-0 flex-1 text-[16px] font-bold leading-snug text-foreground">{decirFrase(e.frase, new Date())}</span>
                    <kbd aria-hidden className="max-lg:hidden mr-1 font-sans text-[13px] font-medium text-pastel-mantequilla-ink">Intro</kbd>
                </button>
            )}
            <div role="listbox" id={e.idLista} aria-label="Resultados">
                {e.grupos.map(g => (
                    <div key={g.tipo} role="group" aria-label={g.nombre} className="mb-1">
                        <p className="px-2.5 pt-2 pb-1 text-[13px] font-semibold text-muted-foreground">{g.nombre}</p>
                        {g.items.map(r => {
                            const i = e.planos.indexOf(r);
                            return <Fila key={r.id} r={r} id={`${e.idLista}-${i}`} marcado={i === e.marcado} onIr={() => e.ir(r.a)} onEncima={() => e.setMarcado(i)} />;
                        })}
                    </div>
                ))}
            </div>
            {e.grupos.length === 0 && (e.cargando ? (
                <div aria-hidden className="p-2 space-y-3 animate-pulse">
                    {[0, 1, 2].map(i => <div key={i} className="flex items-center gap-3"><span className="h-11 w-11 rounded-full bg-fill" /><span className="h-4 w-48 rounded-full bg-fill" /></div>)}
                </div>
            ) : !e.frase && (
                <div className="px-4 py-8 text-center">
                    <p className="text-[17px] font-semibold text-foreground">Nada con «{escrito}»</p>
                    <p className="mt-1 text-[15px] text-muted-foreground">Publica lo que buscas y te escriben a ti.</p>
                    <button onClick={() => e.ir('/publicar?para=grupo')} className="pulsable mt-4 h-11 px-5 rounded-full bg-foreground text-background text-[15px] font-semibold">Publicarlo</button>
                </div>
            ))}
            <div className="mt-1 pt-1 border-t border-hairline">
                {!e.frase && e.grupos.length > 0 && <Salida onClick={() => e.ir(aDonde({ q: escrito }))}>Ver todo lo que hay con «{escrito}»</Salida>}
                <Salida onClick={() => e.ir(`/rodrigo?q=${encodeURIComponent(escrito)}`)}>Preguntárselo a Rodrigo</Salida>
            </div>
        </div>
    );
}

const esMac = () => typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
const PISTA = 'Músicos, bolos, equipo…', PISTA_LARGA = 'Un bajista el sábado en Girona';

// ─── Ordenador: el campo de la barra, con los resultados colgando ────────────
export function BuscadorArriba({ className }: { className?: string }) {
    const [abierto, setAbierto] = useState(false);
    const caja = useRef<HTMLDivElement>(null);
    const campo = useRef<HTMLInputElement>(null);
    const cerrar = useCallback(() => { setAbierto(false); campo.current?.blur(); }, []);
    const e = useBuscador(abierto, cerrar);

    useEffect(() => {
        const atajo = (ev: KeyboardEvent) => {
            if (!(ev.ctrlKey || ev.metaKey) || ev.shiftKey || ev.altKey || ev.key.toLowerCase() !== 'k' || !campo.current?.offsetParent) return;
            ev.preventDefault();
            campo.current.focus();
            campo.current.select();
        };
        window.addEventListener('keydown', atajo);
        return () => window.removeEventListener('keydown', atajo);
    }, []);
    useEffect(() => {
        if (!abierto) return;
        const fuera = (ev: PointerEvent) => { if (!caja.current?.contains(ev.target as Node)) setAbierto(false); };
        document.addEventListener('pointerdown', fuera);
        return () => document.removeEventListener('pointerdown', fuera);
    }, [abierto]);

    return (
        <div ref={caja} className={cn('relative', className)}>
            <label className={cn('flex h-11 items-center gap-2.5 rounded-full pl-4 pr-2 cursor-text bg-sheet ring-1', abierto ? 'shadow-e1 ring-foreground/40' : 'ring-hairline-strong hover:ring-foreground/30')}>
                <Icono n="buscar" className="h-[18px] w-[18px] shrink-0 text-muted-foreground" />
                <input ref={campo} type="text" value={e.q} placeholder={PISTA}
                    role="combobox" aria-label="Buscar en Musikeeo" aria-autocomplete="list" aria-expanded={abierto && !!e.q.trim()} aria-controls={e.idLista}
                    aria-activedescendant={e.marcado >= 0 ? `${e.idLista}-${e.marcado}` : undefined}
                    autoComplete="off" spellCheck={false}
                    onFocus={() => setAbierto(true)}
                    onChange={ev => { e.escribir(ev.target.value); setAbierto(true); }}
                    onKeyDown={ev => { if (ev.key === 'Escape') { ev.preventDefault(); if (e.q) e.escribir(''); else cerrar(); return; } if (ev.key === 'Tab') setAbierto(false); e.alTeclear(ev); }}
                    className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none" />
                {e.q
                    ? <button onClick={() => { e.escribir(''); campo.current?.focus(); }} aria-label="Borrar" className="h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
                    : <kbd aria-hidden className="shrink-0 rounded-md bg-fill px-1.5 py-0.5 font-sans text-[12px] font-medium text-muted-foreground">{esMac() ? '⌘K' : 'Ctrl K'}</kbd>}
            </label>
            <AnimatePresence>
                {abierto && (
                    <motion.div key="panel" initial={{ opacity: 0, y: -6, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(560px,calc(100vw-2.5rem))] max-h-[min(680px,calc(100dvh-6rem))] overflow-y-auto overscroll-contain origin-top-right rounded-[24px] bg-sheet shadow-e3">
                        <Resultados e={e} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

// ─── Móvil y tableta: el buscador a pantalla completa ────────────────────────
/** Lo que lo abre: la lupa de la barra o la pastilla del inicio */
function AbreBuscador({ etiqueta, className, children }: { etiqueta: string; className?: string; children: ReactNode }) {
    const [abierto, setAbierto] = useState(false);
    const boton = useRef<HTMLButtonElement>(null);
    const campo = useRef<HTMLInputElement>(null);
    const cerrar = useCallback(() => setAbierto(false), []);
    const e = useBuscador(abierto, cerrar);

    // iOS solo saca el teclado si el foco llega dentro del mismo toque: se pinta y se enfoca de una
    const abrir = useCallback(() => { flushSync(() => setAbierto(true)); campo.current?.focus(); }, []);
    useEffect(() => {
        const atajo = (ev: KeyboardEvent) => {
            if (!(ev.ctrlKey || ev.metaKey) || ev.key.toLowerCase() !== 'k' || !boton.current?.offsetParent) return;
            ev.preventDefault();
            abrir();
        };
        window.addEventListener('keydown', atajo);
        return () => window.removeEventListener('keydown', atajo);
    }, [abrir]);
    useEffect(() => {
        if (!abierto) return;
        const antes = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = antes; };
    }, [abierto]);
    // «Atrás» del móvil o un enlace de dentro: al cambiar de pantalla se cierra
    const { key } = useLocation();
    const [llave, setLlave] = useState(key);
    if (llave !== key) { setLlave(key); setAbierto(false); }

    return (
        <>
            <button ref={boton} onClick={abrir} aria-label={etiqueta} className={cn('pulsable', className)}>{children}</button>
            {createPortal(
                <AnimatePresence>
                    {abierto && (
                        <motion.div role="dialog" aria-modal="true" aria-label="Buscar en Musikeeo"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.14 } }} transition={{ duration: 0.18 }}
                            className="fixed inset-0 z-[90] flex flex-col bg-background pt-[env(safe-area-inset-top)]">
                            <div className="shrink-0 h-menu px-4 flex items-center gap-2 border-b border-hairline">
                                <label className="flex-1 min-w-0 h-11 rounded-full bg-fill pl-3.5 pr-1.5 flex items-center gap-2.5">
                                    <Icono n="buscar" className="h-5 w-5 shrink-0 text-muted-foreground" />
                                    <input ref={campo} type="text" inputMode="search" enterKeyHint="search" value={e.q} placeholder={PISTA_LARGA}
                                        role="combobox" aria-label="Buscar en Musikeeo" aria-autocomplete="list" aria-expanded={!!e.q.trim()} aria-controls={e.idLista}
                                        aria-activedescendant={e.marcado >= 0 ? `${e.idLista}-${e.marcado}` : undefined}
                                        autoComplete="off" autoCorrect="off" spellCheck={false}
                                        onChange={ev => e.escribir(ev.target.value)}
                                        onKeyDown={ev => { if (ev.key === 'Escape') { ev.preventDefault(); cerrar(); return; } e.alTeclear(ev); }}
                                        className="min-w-0 flex-1 bg-transparent text-[16px] text-foreground placeholder:text-muted-foreground focus:outline-none" />
                                    {e.q && <button onClick={() => { e.escribir(''); campo.current?.focus(); }} aria-label="Borrar" className="h-9 w-9 rounded-full flex items-center justify-center text-muted-foreground"><X className="h-[18px] w-[18px]" /></button>}
                                </label>
                                <button onClick={cerrar} className="h-11 pl-2 text-[16px] font-medium text-foreground active:opacity-60">Cancelar</button>
                            </div>
                            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 pb-[calc(1rem+env(safe-area-inset-bottom))] md:mx-auto md:w-full md:max-w-2xl">
                                <Resultados e={e} completa />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>,
                document.body,
            )}
        </>
    );
}

export const BuscadorLupa = ({ className }: { className?: string }) => (
    <AbreBuscador etiqueta="Buscar" className={cn('h-11 w-11 rounded-full flex items-center justify-center text-foreground', className)}><Icono n="buscar" className="h-6 w-6" /></AbreBuscador>
);

const EJEMPLOS = ['Bajista para el sábado', 'Banda para una boda', 'Altavoces de alquiler', 'Técnico para esta noche', 'Un sitio donde tocar'];
/** La pastilla blanca del inicio, con lo que se puede pedir pasando dentro */
export function BuscadorPastilla({ className, quieta }: { className?: string; /** Sin ejemplos: la de la barra que se queda arriba */ quieta?: boolean }) {
    const [n, setN] = useState(0), i = (n + (useAuth().userProfile?.primaryMode === 'organizer' ? 1 : 0)) % EJEMPLOS.length;
    useEffect(() => {
        if (quieta || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const t = window.setInterval(() => { if (!document.hidden) setN(x => x + 1); }, 3200);
        return () => window.clearInterval(t);
    }, [quieta]);
    return (
        <AbreBuscador etiqueta="Buscar músicos, bolos o equipo" className={cn('flex w-full items-center gap-3 rounded-full px-[18px] text-left', className)}>
            <Icono n="buscar" className="h-6 w-6 shrink-0" />
            <span aria-hidden className="relative block h-6 min-w-0 flex-1 overflow-hidden text-[17px] font-medium leading-6">
                {quieta ? '¿Qué necesitas?' : (
                    <AnimatePresence initial={false}>
                        <motion.span key={i} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-x-0 truncate">{EJEMPLOS[i]}</motion.span>
                    </AnimatePresence>
                )}
            </span>
        </AbreBuscador>
    );
}
