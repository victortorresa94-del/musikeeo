import { useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import './salas.css';
import { menosMovimiento } from '../../lib/web/calma';
import { publicarDia, MES_ESCRITO, mesDeSala, mesQueViene, seDice, sumaMeses, type Noche } from '../../lib/web/salas';
import { Flecha, Hecho, Mas } from './Iconos';
import { figuraLigera } from '../../lib/ligera';

const LETRA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const nada = () => () => {};

const Toca = ({ c }: { c: Noche }) => <span className={`qt-toca fondo-${c.fondo}`}><img src={`/images/figuras/m/${c.figura}.webp`} alt="" draggable={false} /><b>{c.que}</b></span>;

/** `caidos`: noches que se han caído. `puestos`: días publicados. `ultimo`: el último que se publicó */
interface Estado { caidos: string[]; puestos: string[]; ultimo: string | null }
const LIMPIO: Estado = { caidos: [], puestos: [], ultimo: null };

/** «¿Quién toca el viernes?»: el mes de un bar, con un viernes sin cubrir. Lo tocas y queda publicado;
 *  tocas uno puesto y se cae, que es lo que pasa. El fin de semana es más ancho: es cuando se toca */
export function QuienToca() {
    const listo = useSyncExternalStore(nada, () => true, () => false);
    const este = useSyncExternalStore(nada, () => mesQueViene(new Date()), () => MES_ESCRITO);
    const [pasadas, setPasadas] = useState(0), [e, setE] = useState(LIMPIO), cayendo = useRef(false);
    const clave = sumaMeses(este, pasadas), m = useMemo(() => mesDeSala(clave), [clave]), orden = [...m.noches.keys()];

    const toca = (fecha: string, el: HTMLElement) => {
        if (e.caidos.includes(fecha) || !m.noches.has(fecha)) {
            const puestos = e.puestos.includes(fecha) ? e.puestos.filter(f => f !== fecha) : [...e.puestos, fecha];
            return setE({ ...e, puestos, ultimo: puestos.at(-1) ?? null });
        }
        const cae = () => { cayendo.current = false; setE(v => ({ ...v, caidos: [...v.caidos, fecha], ultimo: null })); };
        const ficha = el.querySelector<HTMLElement>('.qt-toca');
        if (!ficha || menosMovimiento()) return cae();
        if (cayendo.current) return;
        cayendo.current = true;
        // Se suelta de una esquina, se balancea y se va abajo
        const lado = m.mes.dias.findIndex(d => d.fecha === fecha) % 2 ? 1 : -1, bajo = window.innerHeight - el.getBoundingClientRect().top + 160, transformOrigin = '50% 4%';
        el.classList.add('se-suelta');
        ficha.animate([
            { transform: 'none', transformOrigin, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
            { transform: `rotate(${lado * 24}deg)`, transformOrigin, offset: 0.22, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
            { transform: `rotate(${lado * -11}deg)`, transformOrigin, offset: 0.44, easing: 'cubic-bezier(0.55, 0, 0.9, 0.5)' },
            { transform: `translate(${lado * -46}px, ${bajo}px) rotate(${lado * -70}deg)`, transformOrigin },
        ], { duration: 900 }).onfinish = () => { el.classList.remove('se-suelta'); cae(); };
    };
    const pasa = (n: number) => { setPasadas(pasadas + n); setE(LIMPIO); };
    const caido = e.caidos.filter(f => !e.puestos.includes(f)).at(-1);
    const dice = e.ultimo ? `El ${seDice(e.ultimo, true)}, publicado. Ahora se apunta quien puede.` : caido ? `Se ha caído el grupo del ${seDice(caido)}. Toca el hueco y sale publicado.` : 'Toca el viernes que está libre.';

    return (
        <section aria-labelledby="t-heroe" className={`quien-toca fondo-menta ${listo ? 'listo' : ''}`}>
            <div className="ancho qt-caja">
                <div className="qt-texto">
                    <h1 id="t-heroe" className="titular titular-heroe">¿Quién toca<br /> el viernes?</h1>
                    <p className="bajada bajada-heroe mt-5 max-w-[25em] md:mt-6">Publicas la fecha que te falta y se apunta quien puede. Los escuchas, eliges y habláis directamente. Gratis y sin comisión.</p>
                    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 md:mt-8">
                        <a href={publicarDia(e.ultimo ?? undefined)} className="boton boton-amarillo">{e.ultimo ? `Publicar el ${seDice(e.ultimo)}` : 'Publicar una fecha'}</a>
                        <a href="/explorar/banda" className="qt-enlace">Ver bandas</a>
                    </div>
                </div>
                <div className="qt-lado">
                    <div className="qt-mes" key={clave}>
                        <div className="qt-cab">
                            <p><b>{m.mes.nombre}</b> {m.mes.anio}</p>
                            <button type="button" onClick={() => pasa(-1)} disabled={!pasadas} aria-label="El mes anterior"><Flecha className="h-5 w-5 rotate-180" /></button>
                            <button type="button" onClick={() => pasa(1)} disabled={pasadas > 5} aria-label="El mes siguiente"><Flecha className="h-5 w-5" /></button>
                        </div>
                        <div className="qt-dias">
                            {LETRA.map((l, i) => <span key={i} className="qt-letra">{l}</span>)}
                            {m.mes.dias.map((d, i) => {
                                const caida = e.caidos.includes(d.fecha), c = caida ? undefined : m.noches.get(d.fecha), puesto = e.puestos.includes(d.fecha), hueco = !puesto && (caida || d.fecha === m.falta);
                                const estilo = { gridColumnStart: i ? undefined : m.mes.empieza + 1, '--orden': c ? orden.indexOf(d.fecha) : 0 } as CSSProperties;
                                if ((m.mes.empieza + i) % 7 < 4) return <span key={d.fecha} className="qt-dia" style={estilo}>{d.n}</span>;
                                return (
                                    <button key={d.fecha} type="button" onClick={ev => toca(d.fecha, ev.currentTarget)} style={estilo} className={`qt-dia qt-finde ${hueco ? 'es-hueco' : ''}`}>
                                        <span className="sr-only">{seDice(d.fecha, true)}: {c ? `${c.hora}, ` : puesto || hueco ? '' : 'libre'}</span>
                                        {c ? <Toca c={c} /> : puesto ? <span className="qt-toca qt-puesto"><Hecho className="h-8 w-8" /><b>Publicado</b></span> : hueco ? <span className="qt-libre"><Mas className="h-7 w-7" /><b>{caida ? 'Se cae' : 'Libre'}</b></span> : null}
                                        <span aria-hidden className="qt-n">{d.n}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <p aria-live="polite" className="qt-dice">{dice}</p>
                    </div>
                    <img {...figuraLigera('sala')} width={500} height={776} alt="" className="qt-ella" />
                    <p className="qt-ejemplo">Con noches de ejemplo.</p>
                </div>
            </div>
        </section>
    );
}
