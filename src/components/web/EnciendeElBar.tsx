import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { menosMovimiento } from '../../lib/web/calma';
import { EN_EL_BAR, LETREROS } from '../../lib/web/salas';

/** El bar a oscuras. Al llegar (o tirando del cordón) se enciende, sube el grupo y se ve lo que hace
 *  falta además del grupo, rotulado en cinta como en los bolos de verdad */
export function EnciendeElBar() {
    const [luz, setLuz] = useState(false), sinJs = useSyncExternalStore(() => () => {}, () => false, () => true);
    const dibujo = useRef<HTMLDivElement>(null), cordon = useRef<HTMLButtonElement>(null), suya = useRef(false);
    useEffect(() => {
        let t = 0;
        const ojo = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting || suya.current) return;
            ojo.disconnect();
            t = window.setTimeout(() => { if (!suya.current) { suya.current = true; tira(cordon.current); setLuz(true); } }, menosMovimiento() ? 0 : 650);
        }, { threshold: 0.45 });
        if (dibujo.current) ojo.observe(dibujo.current);
        return () => { ojo.disconnect(); clearTimeout(t); };
    }, []);
    const encendido = luz || sinJs;

    return (
        <section aria-labelledby="t-bar" className={`el-bar ${encendido ? 'con-luz en-oscuro' : ''}`}>
            <span aria-hidden className="eb-estrellas" />
            <div className="ancho eb-caja">
                <div className="eb-texto">
                    <h2 id="t-bar" data-entra className="titular titular-2">El grupo, y todo<br /> lo demás.</h2>
                    <p data-entra className="bajada mt-4 max-w-[25em]">Un técnico para el sábado, altavoces para una noche o una batería de segunda mano para dejarla puesta. Está en el mismo sitio que los grupos.</p>
                    <p data-entra className="bajada mt-4 max-w-[25em]">Y ellos también buscan dónde tocar: pon tu sala y que te escriban.</p>
                    <p data-entra className="mt-6"><a href="/register" className="boton eb-boton">Poner mi sala</a></p>
                </div>
                <div className="eb-escena">
                    <div ref={dibujo} className="eb-dibujo">
                        <img src="/images/mundo/bar.webp" srcSet="/images/mundo/bar-m.webp 560w, /images/mundo/bar.webp 1000w" sizes="(min-width: 1024px) 820px, 112vw" width={1000} height={647} alt="Un bar con un escenario pequeño, una batería y dos amplis" loading="lazy" />
                        <img src="/images/mundo/bar-noche.webp" srcSet="/images/mundo/bar-noche-m.webp 560w, /images/mundo/bar-noche.webp 1000w" sizes="(min-width: 1024px) 820px, 112vw" width={1000} height={647} alt="" loading="lazy" className="eb-noche" />
                        {EN_EL_BAR.map((g, i) => <span key={g.figura} aria-hidden className="eb-gente" style={{ left: `${g.x}%`, bottom: `${100 - g.suelo}%`, height: `${g.alto}%`, '--orden': i } as React.CSSProperties}><img src={`/images/figuras/m/${g.figura}.webp`} width={g.medida[0]} height={g.medida[1]} alt="" loading="lazy" /></span>)}
                        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="eb-hilos">{LETREROS.map(l => <path key={l.texto} d={hilo(l)} pathLength={1} />)}</svg>
                        {LETREROS.map(l => <i key={l.texto} aria-hidden className="eb-punto" style={{ left: `${l.a[0]}%`, top: `${l.a[1]}%` }} />)}
                    </div>
                    <ul className="eb-letreros">
                        {LETREROS.map((l, i) => <li key={l.texto} style={{ '--x': `${l.en[0]}%`, '--y': `${l.en[1]}%`, '--giro': `${l.giro}deg`, '--orden': i } as React.CSSProperties}><a href={l.destino}>{l.texto}</a></li>)}
                    </ul>
                </div>
            </div>
            <button ref={cordon} type="button" aria-pressed={encendido} aria-label="Luz del bar" onClick={() => { suya.current = true; tira(cordon.current); setLuz(!encendido); }} className="eb-cordon"><i /><b /></button>
        </section>
    );
}

/** Del trozo de cinta a la cosa: una línea a mano, un poco combada */
const hilo = ({ a, en }: { a: [number, number]; en: [number, number] }) => {
    const x = en[0] + (en[0] < 0 ? 22 : 12), y = en[1] + (en[1] < 50 && en[1] > 0 ? 8 : en[1] < 0 ? 8 : 0);
    return `M${x} ${y}Q${(x + a[0]) / 2 + 3} ${(y + a[1]) / 2 - 3} ${a[0]} ${a[1]}`;
};
function tira(el: HTMLElement | null) {
    if (!el?.animate || menosMovimiento()) return;
    el.animate([{ transform: 'none' }, { transform: 'translateY(26px)', offset: 0.3 }, { transform: 'translateY(-7px)', offset: 0.6 }, { transform: 'translateY(3px)', offset: 0.8 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
}
