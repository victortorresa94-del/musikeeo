import { useEffect, useRef, useState } from 'react';
import { menosMovimiento } from '../../lib/web/calma';
import { Seguir } from './Iconos';

const PREGUNTAN = ['¡Hola! ¿Tenéis algún vídeo?', '¿Y de precio, cómo vais?', '¿Sois de por aquí?'];

/** «Tres preguntas. Un enlace.»: lo que te preguntan siempre por WhatsApp y dónde lo contesta tu ficha.
 *  Tocas la pregunta y se enciende la respuesta */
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
                    <span className="tp-foto fondo-mantequilla"><img src="/images/figuras/rumbero.webp" width={570} height={860} alt="" loading="lazy" /></span>
                    <span className="tp-nombre"><b>Javi Soto</b>Guitarra y voz · Rumba y pop</span>
                    <span className={`tp-trozo tp-video ${cual === 0 ? 'tp-esta' : ''}`}><span className="tp-video-foto"><img src="/images/mundo/bar-noche.webp" width={1000} height={647} alt="" loading="lazy" /><i><Seguir className="h-4 w-4" /></i></span><span><b>«Salitre», en directo</b>3 vídeos</span></span>
                    <span className={`tp-trozo tp-carta ${cual === 1 ? 'tp-esta' : ''}`}>
                        <b>Su carta</b>
                        {[['Voz y guitarra', '150 €'], ['Con cajón y bajo', '420 €'], ['Cóctel de boda', '200 €']].map(([q, e]) => <span key={q}><span>{q}</span><span>{e}</span></span>)}
                    </span>
                    <span className={`tp-trozo tp-zona ${cual === 2 ? 'tp-esta' : ''}`}><b>Sitges</b>Va hasta 60 km</span>
                    <span className="tp-ejemplo">Ficha de ejemplo</span>
                </div>
            </div>
        </section>
    );
}
