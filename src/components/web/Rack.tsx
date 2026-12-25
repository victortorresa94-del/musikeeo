import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as Puntero, type ReactNode } from 'react';
import './rack.css';
import { cuandoHayaCalma, menosMovimiento } from '../../lib/web/calma';
import { cuandoPuede, DIAL, DIAS, loQueHace, PRECIO, SERVICIOS } from '../../lib/web/tecnicos';
import { Filas } from './Piezas';
import { CifrasLed } from './RelojLed';

const quita = <T,>(lista: T[], x: T) => (lista.includes(x) ? lista.filter(y => y !== x) : [...lista, x]);
const Dicho = ({ children }: { children: string }) => <span key={children} className="rk-dicho">{children}</span>;
const Unidad = ({ nombre, clase, children }: { nombre: string; clase: string; children: ReactNode }) => <div role="group" aria-label={nombre} className={`rk-u ${clase}`}><span aria-hidden className="rk-nombre">{nombre}</span>{children}</div>;

/** El mando del precio: se gira arrastrando (de lado o hacia arriba) o con las flechas */
function Mando({ valor, alCambiar }: { valor: number; alCambiar: (v: number) => void }) {
    const mano = useRef<{ x: number; y: number; v: number } | null>(null), { min, max, paso } = PRECIO;
    const pon = (v: number) => alCambiar(Math.min(max, Math.max(min, Math.round(v / paso) * paso)));
    const mueve = (e: Puntero) => { const m = mano.current; if (m) pon(m.v + ((e.clientX - m.x) - (e.clientY - m.y)) * (max - min) / 300); };
    const tecla = (e: KeyboardEvent) => {
        const d = { ArrowUp: paso, ArrowRight: paso, ArrowDown: -paso, ArrowLeft: -paso, PageUp: paso * 5, PageDown: -paso * 5, Home: min - valor, End: max - valor }[e.key];
        if (d === undefined) return;
        e.preventDefault(); pon(valor + d);
    };
    return (
        <span role="slider" tabIndex={0} aria-label="Cuánto cobras" aria-valuemin={min} aria-valuemax={max} aria-valuenow={valor} aria-valuetext={`Desde ${valor} euros`} className="rk-mando"
            style={{ '--giro': `${-135 + 270 * (valor - min) / (max - min)}deg` } as CSSProperties}
            onPointerDown={e => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); mano.current = { x: e.clientX, y: e.clientY, v: valor }; }}
            onPointerMove={mueve} onPointerUp={() => { mano.current = null; }} onPointerCancel={() => { mano.current = null; }} onKeyDown={tecla}><i /></span>
    );
}

/** Tu ficha, en un flight case: interruptores para lo que haces, el dial de una radio para la ciudad, un
 *  mando para el precio y un secuenciador para los días. La ficha de al lado dice lo que lee la gente */
export function Rack() {
    const caja = useRef<HTMLDivElement>(null), suyo = useRef(false);
    const [hace, setHace] = useState(['directo', 'luces']), [ciudad, setCiudad] = useState(7), [precio, setPrecio] = useState(180), [dias, setDias] = useState([4, 5]);
    /** En cuanto toca algo, manda la persona */
    const yo = (f: () => void) => () => { suyo.current = true; f(); };

    // Al llegar se enciende y se coloca solo, para que se vea que se toca
    useEffect(() => {
        const c = caja.current;
        if (!c || menosMovimiento()) return;
        let reloj = 0;
        const deja = cuandoHayaCalma(() => { if (c.getBoundingClientRect().top > innerHeight) { setHace([]); setCiudad(2); setPrecio(60); setDias([]); } });
        const pasos = [() => setHace(['directo']), () => setHace(['directo', 'luces']), () => setCiudad(6), () => setCiudad(7), () => setPrecio(110), () => setPrecio(180), () => setDias([4]), () => setDias([4, 5])];
        const ojo = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            ojo.disconnect();
            let i = 0;
            const paso = () => { if (suyo.current) return; pasos[i++](); if (i < pasos.length) reloj = window.setTimeout(paso, 380); };
            reloj = window.setTimeout(paso, 700);
        }, { threshold: 0.45 });
        ojo.observe(c);
        return () => { deja(); ojo.disconnect(); clearTimeout(reloj); };
    }, []);

    return (
        <section aria-labelledby="t-rack" className="enrackada">
            <div className="ancho">
                <h2 id="t-rack" data-entra className="titular titular-1">Tu ficha,<br className="lg:hidden" /> enrackada.</h2>
                <p data-entra className="bajada mt-4 max-w-[27em] lg:max-w-none">Enciende lo que haces, busca tu ciudad en el dial y gira hasta tu precio. Eso es lo que lee quien te busca.</p>
                <div className="rk">
                    <div ref={caja} className="rk-caja">
                        <i aria-hidden className="rk-esquina" /><i aria-hidden className="rk-esquina" /><i aria-hidden className="rk-esquina" /><i aria-hidden className="rk-esquina" />
                        <div className="rk-hueco">
                            <Unidad nombre="Haces" clase="rk-negra">
                                <div className="rk-palancas">
                                    {SERVICIOS.map(s => <button key={s.id} type="button" role="switch" aria-checked={hace.includes(s.id)} onClick={yo(() => setHace(h => quita(h, s.id)))} className="rk-palanca"><i className="rk-luz" /><i className="rk-hierro" /><span>{s.pone}</span></button>)}
                                </div>
                            </Unidad>
                            <Unidad nombre="Estás en" clase="rk-crema">
                                <div className="rk-ventana" style={{ '--x': ciudad } as CSSProperties}>
                                    {DIAL.map((c, i) => <span key={c} aria-hidden style={{ '--i': i } as CSSProperties} className={i === ciudad ? 'es' : ''}>{c}</span>)}
                                    <i aria-hidden className="rk-aguja" />
                                    <input type="range" min={0} max={DIAL.length - 1} value={ciudad} aria-label="Tu ciudad" aria-valuetext={DIAL[ciudad]} onChange={e => { suyo.current = true; setCiudad(+e.target.value); }} />
                                </div>
                                <i aria-hidden className="rk-rueda" style={{ '--giro': `${ciudad * 74}deg` } as CSSProperties} />
                            </Unidad>
                            <Unidad nombre="Cobras" clase="rk-aluminio">
                                <span aria-hidden className="rk-visor"><CifrasLed cifra={precio} /><b>€</b></span>
                                <Mando valor={precio} alCambiar={v => { suyo.current = true; setPrecio(v); }} />
                            </Unidad>
                            <Unidad nombre="Puedes" clase="rk-grafito">
                                <div className="rk-pads">
                                    {DIAS.map(([d, dia], i) => <button key={dia} type="button" aria-label={dia} aria-pressed={dias.includes(i)} style={{ '--i': i } as CSSProperties} onClick={yo(() => setDias(x => quita(x, i)))} className="rk-pad">{d}</button>)}
                                </div>
                            </Unidad>
                        </div>
                    </div>
                    <div className="rk-lee">
                        <span className="rk-foto fondo-cielo"><img src="/images/figuras/tecnico.webp" width={518} height={840} alt="" loading="lazy" /></span>
                        <span className="rk-quien"><b>Tu nombre</b>Técnico de sonido</span>
                        <Filas className="rk-filas" filas={[['Hace', <Dicho>{loQueHace(hace)}</Dicho>], ['Está en', <Dicho>{DIAL[ciudad]}</Dicho>], ['Cobra', <Dicho>{`desde ${precio} €`}</Dicho>], ['Puede', <Dicho>{cuandoPuede(dias)}</Dicho>]]} />
                    </div>
                </div>
            </div>
        </section>
    );
}
