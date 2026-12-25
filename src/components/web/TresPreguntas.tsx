import { useEffect, useRef, useState } from 'react';
import { menosMovimiento } from '../../lib/web/calma';
import { Polaroid } from './Cosas';
import { Seguir } from './Iconos';

const PREGUNTAN = ['¡Hola! ¿Tenéis algún vídeo?', '¿Y de precio, cómo vais?', '¿Sois de por aquí?'];

/** El rotulador que rodea la respuesta */
const Rodea = ({ si }: { si: boolean }) => si ? <svg aria-hidden viewBox="0 0 100 40" preserveAspectRatio="none" className="tp-rodea"><path d="M58 3.500C30 1.500 4 8 3 20.500 2 33 30 38.500 55 37 80 35.500 98 29 97 18.500 96 8 72 1.500 42 4.500" pathLength={1} /></svg> : null;

/** «Tres preguntas. Un enlace.»: lo que te preguntan siempre por WhatsApp y dónde lo contesta tu ficha.
 *  Tocas la pregunta y se rodea la respuesta */
export function TresPreguntas() {
    const [llegan, setLlegan] = useState(4), [cual, setCual] = useState<number | null>(0);
    const seccion = useRef<HTMLElement>(null);
    useEffect(() => {
        const s = seccion.current;
        if (!s || menosMovimiento()) return;
        const relojes: number[] = [];
        queueMicrotask(() => { setLlegan(0); setCual(null); });
        const ojo = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            ojo.disconnect();
            [500, 1300, 2000, 3100].forEach((ms, i) => relojes.push(window.setTimeout(() => setLlegan(i + 1), ms)));
            [3900, 5300, 6700].forEach((ms, i) => relojes.push(window.setTimeout(() => setCual(c => (c === null || c === i - 1 ? i : c)), ms)));
        }, { threshold: 0.35 });
        ojo.observe(s);
        return () => { ojo.disconnect(); relojes.forEach(clearTimeout); };
    }, []);
    return (
        <section ref={seccion} aria-labelledby="t-tres" className="tres-preguntas fondo-menta">
            <div className="ancho tp-caja">
                <div className="tp-lado">
                    <h2 id="t-tres" data-entra className="titular titular-2">Tres preguntas.<br />Un enlace.</h2>
                    <p data-entra className="bajada mt-5 max-w-[24em]">Tu ficha lleva tus vídeos, tu carta de precios y tu zona. La mandas por WhatsApp y ya está contestado.</p>
                    <ul className="tp-chat" aria-label="Lo que te preguntan siempre">
                        {PREGUNTAN.map((t, i) => (
                            <li key={t} className={llegan > i ? 'tp-llega' : 'tp-aun'}><button type="button" aria-pressed={cual === i} onClick={() => { setLlegan(4); setCual(i); }} className="tp-globo">{t}</button></li>
                        ))}
                        <li className={`tp-mio ${llegan > 3 ? 'tp-llega' : 'tp-aun'}`}><span className="tp-globo">Aquí lo tenéis todo:<br /><b>musikeeo.com/artist/javi-soto</b></span></li>
                    </ul>
                </div>
                <div className={`tp-ficha ${llegan > 3 ? 'tp-abierta' : ''}`}>
                    <span className="tp-foto"><Polaroid figura="rumbero" medida={[570, 860]} nombre="Javi Soto" linea="guitarra y voz" /><img src="/images/muro/celo-amarillo.webp" width={300} height={99} alt="" loading="lazy" className="tp-celo" /></span>
                    <span className="tp-video"><span className="tp-video-foto"><img src="/images/mundo/bar-noche.webp" width={1000} height={647} alt="" loading="lazy" /><i><Seguir className="h-6 w-6" /></i></span><small>«Salitre», en directo</small><Rodea si={cual === 0} /></span>
                    <span className="tp-carta">
                        <b>La carta</b>
                        {[['Voz y guitarra', '150 €'], ['Con cajón y bajo', '420 €'], ['Cóctel de boda', '200 €']].map(([q, e]) => <span key={q}><span>{q}</span><i /><span>{e}</span></span>)}
                        <Rodea si={cual === 1} />
                    </span>
                    <span className="tp-zona">Sitges, y hasta 60 km<Rodea si={cual === 2} /></span>
                    <span className="tp-ejemplo">Ficha de ejemplo</span>
                </div>
            </div>
        </section>
    );
}
