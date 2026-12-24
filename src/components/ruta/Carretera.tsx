import { useEffect, useMemo, useRef, useState, type KeyboardEvent as Tecla } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Mundo, type MandoMundo } from '../mundo/Mundo';
import { rotuloDe, type Fecha } from '../../lib/ruta';
import { queFalta } from '../../lib/escenario';
import type { Escenario } from '../../types/cancionero';

const corto = (s: string, n = 26) => s.length > n ? `${s.slice(0, n - 1).trim()}…` : s;
const deNombre = (f: Fecha) => f.clase === 'libre' ? (f.senalada ?? 'Libre') : corto(f.titulo);

/** Tus fechas, una detrás de otra en la carretera. Se arrastra, se tocan o se va con las flechas */
export function Carretera({ ruta, i, hoy, esNoche, escenarios, alElegir, children }: {
    ruta: Fecha[]; i: number; hoy: Date; esNoche: boolean; escenarios: Escenario[]; alElegir: (f: Fecha) => void; children?: React.ReactNode;
}) {
    const mando = useRef<MandoMundo>(null);
    const paradas = useMemo(() => ruta.map(f => ({ id: f.id, tipo: f.tipo })), [ruta]);
    // El mundo empieza donde está la fecha elegida; si cambian las fechas, vuelve a empezar ahí
    const firma = paradas.map(p => p.id + p.tipo).join('|');
    const [arranque, setArranque] = useState({ firma, i });
    if (arranque.firma !== firma) setArranque({ firma, i });
    // Lo que llega de fuera (la dirección, la tira de fechas) mueve la furgoneta; lo que ella anuncia, no
    const dicha = useRef(i);
    useEffect(() => { if (dicha.current !== i) { dicha.current = i; mando.current?.irA(i); } }, [i]);

    const va = (n: number) => mando.current?.irA(n);
    const tecla = (e: Tecla) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = i + (e.key === 'ArrowRight' ? 1 : -1);
        if (n < 0 || n >= ruta.length) return;
        e.preventDefault(); va(n);
    };
    const flecha = 'pulsable hidden md:flex absolute top-[62%] z-10 h-12 w-12 items-center justify-center rounded-full bg-[#FCF9F2]/95 text-[#0E0E11] shadow-e2 disabled:hidden';
    return (
        <section aria-label="Tus fechas" onKeyDown={tecla} className="relative">
            <Mundo mando={mando} paradas={paradas} paso={470} inicio={arranque.i} esNoche={esNoche} className="mundo-ruta"
                alIr={n => { dicha.current = n; if (ruta[n]) alElegir(ruta[n]); }}
                detalle={n => {
                    const f = ruta[n], faltan = queFalta(escenarios.find(x => x.id === f.id)?.puestos ?? []).length;
                    return (
                        <>
                            {f.clase === 'libre' && <span aria-hidden className="bandera">{f.encajan.length === 1 ? 'un bolo' : f.encajan.length ? `${f.encajan.length} bolos` : '¡libre!'}</span>}
                            <button type="button" onClick={() => va(n)} aria-current={n === i ? 'date' : undefined} className={`fecha-ruta ${f.pasada ? 'pasada' : ''}`}>
                                <span className="dia">{rotuloDe(f, hoy)}</span>
                                <span className="que">{deNombre(f)}</span>
                                {f.clase === 'libre' && f.encajan.length > 0 && <span className="sr-only">, {f.encajan.length === 1 ? 'hay un bolo abierto' : `hay ${f.encajan.length} bolos abiertos`}</span>}
                                {faltan > 0 && <span className="sr-only">, {faltan === 1 ? 'falta alguien' : `faltan ${faltan}`}</span>}
                            </button>
                        </>
                    );
                }}>
                {children}
            </Mundo>
            <button type="button" onClick={() => va(i - 1)} disabled={i === 0} aria-label="Fecha anterior" className={`${flecha} left-5`}><ChevronLeft className="h-6 w-6" /></button>
            <button type="button" onClick={() => va(i + 1)} disabled={i >= ruta.length - 1} aria-label="Fecha siguiente" className={`${flecha} right-5`}><ChevronRight className="h-6 w-6" /></button>
        </section>
    );
}

/** En el móvil solo cabe una parada: las demás fechas, en una tira que se desliza */
export function TiraFechas({ ruta, i, hoy, alElegir, suelta }: { ruta: Fecha[]; i: number; hoy: Date; alElegir: (f: Fecha) => void; /** Sin la carretera encima: también en el ordenador */ suelta?: boolean }) {
    const caja = useRef<HTMLOListElement>(null);
    useEffect(() => {
        const c = caja.current, e = c?.children[i] as HTMLElement | undefined;
        if (c && e) c.scrollTo({ left: e.offsetLeft - c.clientWidth / 2 + e.offsetWidth / 2, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, [i, ruta.length]);
    return (
        <ol ref={caja} aria-label="Todas tus fechas" className={`relative flex gap-1 overflow-x-auto scrollbar-hide pt-2.5 pb-1 ${suelta ? '-mx-2 px-0' : 'px-3 md:hidden'}`}>
            {ruta.map((f, n) => {
                const [semana, dia, mes] = rotuloDe(f, hoy).split(' ');
                return (
                    <li key={f.id} className="shrink-0">
                        <button type="button" onClick={() => alElegir(f)} aria-current={n === i ? 'date' : undefined} aria-label={`${rotuloDe(f, hoy)}, ${deNombre(f)}`}
                            className={`tira-fecha ${f.clase === 'libre' ? 'es-libre' : ''}`}>
                            <span>{semana}</span><b>{dia}</b><span>{mes ?? (f.pasada ? 'fue' : '')}</span>
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}
