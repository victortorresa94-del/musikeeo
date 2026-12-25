import { useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import './salas.css';
import { enRenglones, giroDe, PAPELES_COLOR } from '../../lib/carteles';
import { menosMovimiento } from '../../lib/web/calma';
import { colgarDia, MES_ESCRITO, mesDeSala, mesQueViene, seDice, sumaMeses, type CartelDia, type MesDeSala } from '../../lib/web/salas';

const LETRA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const nada = () => () => {};
/** Lo que hay apuntado a boli entre semana: columna y semana */
const BOLI: Record<string, string> = { 32: 'jam', 34: 'jam', 23: 'fútbol' };

/** Un cartel de los pequeños, pinchado en su día */
const Mini = ({ c, clave }: { c: CartelDia; clave: string }) => (
    <span className="qt-mini" style={{ '--papel-color': PAPELES_COLOR[c.papel], '--giro': `${giroDe(clave, 3.4)}deg` } as CSSProperties}>
        <span className="qt-mini-papel" />
        <span className="qt-mini-tinta"><b style={{ fontSize: `${enRenglones(c.que, { renglones: 1, max: 33 }).talla}cqw` }}>{c.que}</b><i>{c.hora}</i></span>
        <img src={`/images/figuras/m/${c.figura}.webp`} alt="" draggable={false} />
        <img src="/images/muro/chincheta.webp" alt="" className="qt-chincheta" draggable={false} />
    </span>
);

const SeBusca = () => (
    <span className="qt-mini qt-busca" style={{ '--papel-color': '#FFD60A', '--giro': '-2.6deg' } as CSSProperties}>
        <span className="qt-mini-papel" />
        <span className="qt-mini-tinta"><b>Se busca</b><b>grupo</b></span>
        <img src="/images/muro/chincheta.webp" alt="" className="qt-chincheta" draggable={false} />
    </span>
);

/** `caidos`: carteles que se han caído. `puestos`: días con el «se busca». `ultimo`: el último que se colgó */
interface Estado { caidos: string[]; puestos: string[]; ultimo: string | null; toco: boolean }
const LIMPIO: Estado = { caidos: [], puestos: [], ultimo: null, toco: false };

/** Una hoja del calendario. El fin de semana es más ancho: es cuando se toca */
function Hoja({ m, e, alTocar }: { m: MesDeSala; e: Estado; alTocar?: (fecha: string, el: HTMLElement) => void }) {
    const orden = [...m.carteles.keys()];
    return (
        <>
            <p className="qt-mes"><span>{m.mes.nombre}</span><small>{m.mes.anio}</small></p>
            <div className="qt-dias">
                {LETRA.map((l, i) => <span key={i} className="qt-letra">{l}</span>)}
                {m.mes.dias.map((d, i) => {
                    const columna = (m.mes.empieza + i) % 7, caido = e.caidos.includes(d.fecha), c = caido ? undefined : m.carteles.get(d.fecha), busca = e.puestos.includes(d.fecha), hueco = !busca && (caido || d.fecha === m.falta);
                    const estilo = { gridColumnStart: i ? undefined : m.mes.empieza + 1, '--orden': c ? orden.indexOf(d.fecha) : 0 } as CSSProperties;
                    if (columna < 4) return <span key={d.fecha} className={`qt-dia ${columna ? '' : 'es-lunes'}`} style={estilo}><span className="qt-n">{d.n}</span>{BOLI[`${columna}${Math.ceil(d.n / 7)}`] && <span aria-hidden className="qt-boli">{BOLI[`${columna}${Math.ceil(d.n / 7)}`]}</span>}</span>;
                    return (
                        <button key={d.fecha} type="button" tabIndex={alTocar ? undefined : -1} onClick={ev => alTocar?.(d.fecha, ev.currentTarget)} style={estilo}
                            className={`qt-dia qt-finde ${hueco ? 'es-hueco' : ''}`} aria-label={`${seDice(d.fecha, true)}: ${c ? `${c.que}, ${c.hora}` : busca ? 'se busca grupo' : 'sin cubrir'}`}>
                            <span className="qt-n">{d.n}</span>
                            {c ? <Mini c={c} clave={d.fecha} /> : busca ? <SeBusca /> : null}
                            {hueco && (
                                <>
                                    <svg className="qt-ruedo" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M57 5C30 1 5 18 4 49 3 80 27 97 53 95 80 93 97 76 96 48 95 22 74 4 44 8" pathLength={1} /></svg>
                                    <span className="qt-mano">{caido ? '¡se cae!' : '¿y este?'}</span>
                                </>
                            )}
                        </button>
                    );
                })}
            </div>
        </>
    );
}

/** «¿Quién toca el viernes?»: el calendario de la pared del bar, con un viernes sin cubrir. Lo tocas y
 *  cuelgas el cartel; tocas uno puesto y se cae (que es lo que pasa) */
export function QuienToca() {
    const listo = useSyncExternalStore(nada, () => true, () => false);
    const este = useSyncExternalStore(nada, () => mesQueViene(new Date()), () => MES_ESCRITO);
    const [pasadas, setPasadas] = useState(0), [portada, setPortada] = useState(true), [seVa, setSeVa] = useState<{ clave: string; e: Estado } | null>(null);
    const [e, setE] = useState(LIMPIO);
    const clave = sumaMeses(este, pasadas), m = useMemo(() => mesDeSala(clave), [clave]), antes = useMemo(() => seVa && mesDeSala(seVa.clave), [seVa]);
    const cayendo = useRef(false);

    const toca = (fecha: string, el: HTMLElement) => {
        const c = !e.caidos.includes(fecha) && m.carteles.get(fecha);
        if (!c) { const ya = e.puestos.includes(fecha), puestos = ya ? e.puestos.filter(f => f !== fecha) : [...e.puestos, fecha]; return setE({ ...e, puestos, ultimo: puestos.at(-1) ?? null, toco: true }); }
        const cae = () => { cayendo.current = false; setE(v => ({ ...v, caidos: [...v.caidos, fecha], ultimo: null, toco: true })); };
        const papel = el.querySelector<HTMLElement>('.qt-mini');
        if (!papel || menosMovimiento()) return cae();
        if (cayendo.current) return;
        cayendo.current = true;
        // Se suelta una esquina, cuelga de la chincheta y se va abajo
        const lado = m.mes.dias.findIndex(d => d.fecha === fecha) % 2 ? 1 : -1, bajo = window.innerHeight - el.getBoundingClientRect().top + 160;
        el.classList.add('se-suelta');
        papel.animate([
            { transform: getComputedStyle(papel).transform, transformOrigin: '50% 5%', easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
            { transform: `rotate(${lado * 27}deg)`, transformOrigin: '50% 5%', offset: 0.2, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
            { transform: `rotate(${lado * -13}deg)`, transformOrigin: '50% 5%', offset: 0.42, easing: 'cubic-bezier(0.55, 0, 0.9, 0.5)' },
            { transform: `translate(${lado * -46}px, ${bajo}px) rotate(${lado * -74}deg)`, transformOrigin: '50% 5%' },
        ], { duration: 980 }).onfinish = () => { el.classList.remove('se-suelta'); cae(); };
    };
    const pasa = () => {
        if (!menosMovimiento()) setSeVa({ clave, e });
        setPasadas(n => (n >= 5 ? 0 : n + 1));
        setE(LIMPIO);
    };
    const caido = e.caidos.filter(f => !e.puestos.includes(f)).at(-1);
    const dice = e.ultimo ? `El ${seDice(e.ultimo, true)}, colgado: se busca grupo.` : caido ? `Se ha caído el grupo del ${seDice(caido)}. Pasa. Toca el hueco.` : '';

    return (
        <section aria-labelledby="t-heroe" data-toca={e.toco ? '' : undefined} className={`quien-toca ${listo ? 'listo' : ''}`}>
            <span aria-hidden className="qt-zocalo" />
            <div className="ancho qt-caja">
                <div className="qt-texto">
                    <h1 id="t-heroe" className="titular titular-heroe">¿Quién toca<br /> el viernes?</h1>
                    <p className="bajada bajada-heroe mt-5 max-w-[25em] md:mt-6">Cuelga la fecha que te falta y se apunta quien puede. Los escuchas, eliges y habláis directamente. Gratis y sin comisión.</p>
                    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 md:mt-8">
                        <a href={colgarDia(e.ultimo ?? undefined)} className="boton boton-amarillo">{e.ultimo ? `Colgar el ${seDice(e.ultimo)}` : 'Colgar una fecha'}</a>
                        <a href="/muro/banda" className="qt-enlace">Ver bandas</a>
                    </div>
                    <p aria-live="polite" className="qt-dice">{dice}</p>
                </div>
                <div className="qt-pared">
                    <span aria-hidden className="qt-clavo" />
                    <div className="qt-calendario">
                        <span aria-hidden className="qt-taco" />
                        <div className="qt-hoja" key={clave}>
                            <Hoja m={m} e={e} alTocar={toca} />
                            {/* En el móvil, el texto queda arriba: lo que pasa se cuenta aquí abajo */}
                            <p aria-hidden={!e.ultimo} className="qt-pie">{e.ultimo ? <a href={colgarDia(e.ultimo)}>Colgar el {seDice(e.ultimo)}</a> : caido ? 'Se ha caído. Pasa.' : ''}</p>
                            <button type="button" onClick={pasa} className="qt-pasar" aria-label="Pasar la hoja"><span>{sumaMeses(clave, 1).endsWith('-01') ? 'enero' : mesDeSala(sumaMeses(clave, 1)).mes.nombre}</span></button>
                        </div>
                        {antes && <div key={antes.mes.clave} aria-hidden inert className="qt-hoja qt-se-va" onAnimationEnd={ev => { if (ev.target === ev.currentTarget) setSeVa(null); }}><Hoja m={antes} e={seVa!.e} /></div>}
                        {/* La tapa: se ve hasta que la página está lista y sabe en qué mes estamos */}
                        {portada && (
                            <div aria-hidden className="qt-hoja qt-tapa" onAnimationEnd={ev => { if (ev.target === ev.currentTarget) setPortada(false); }}>
                                <span className="qt-tapa-papel" /><b>Directos</b><img src="/images/figuras/banda.webp" width={877} height={860} alt="" />
                            </div>
                        )}
                        <span aria-hidden className="qt-espiral" />
                    </div>
                    <p className="qt-ejemplo">Carteles de ejemplo.</p>
                </div>
            </div>
        </section>
    );
}
