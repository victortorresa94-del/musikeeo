import { useEffect, useRef, useState } from 'react';
import { cuandoHayaCalma, menosMovimiento } from '../../lib/web/calma';

const TIRAS = [0, 1, 2, 3, 4, 5];

/** Aquella noche, con Musikeeo: la nota colgada, alguien del barrio que arranca una tira y la correa que
 *  baja del balcón. Sale sola al llegar; tocar otra tira la repite */
export function HabiaUna() {
    const caja = useRef<HTMLDivElement>(null), balcon = useRef<HTMLSpanElement>(null), volando = useRef(false);
    const [quitadas, setQuitadas] = useState<number[]>([]), [dicho, setDicho] = useState(true);

    const arranca = (i: number, boton: HTMLElement | null) => {
        const a = boton?.getBoundingClientRect(), b = balcon.current?.getBoundingClientRect();
        if (!boton || !a || !b || volando.current || menosMovimiento()) return;
        volando.current = true; setDicho(false);
        const [dx, dy] = [b.left - a.left - a.width / 2, b.top - a.top - a.height / 2];
        boton.classList.add('vuela');
        boton.animate([
            { transform: 'none' }, { transform: 'translate(4px, 26px) rotate(-9deg)', offset: 0.18 }, { transform: 'translate(-10px, 62px) rotate(12deg)', offset: 0.34, easing: 'cubic-bezier(.4,0,.4,1)' },
            { transform: `translate(${dx * 0.55}px, ${dy * 0.5 - 40}px) rotate(-24deg) scale(0.8)`, offset: 0.68 }, { transform: `translate(${dx}px, ${dy}px) rotate(8deg) scale(0.34)`, opacity: 1, offset: 0.97 }, { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0 },
        ], { duration: 1500, fill: 'forwards' }).onfinish = () => { volando.current = false; setQuitadas(q => (q.length > 3 ? [i] : [...q, i])); setDicho(true); };
    };

    useEffect(() => {
        const c = caja.current;
        if (!c || menosMovimiento()) return;
        let t = 0;
        const quita = cuandoHayaCalma(() => {
            if (c.getBoundingClientRect().top > innerHeight) setDicho(false);
        });
        const ojo = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            ojo.disconnect(); setDicho(false);
            t = window.setTimeout(() => arranca(3, c.querySelectorAll<HTMLElement>('.hu-tira')[3]), 1100);
        }, { threshold: 0.55 });
        ojo.observe(c);
        return () => { quita?.(); ojo.disconnect(); clearTimeout(t); };
    }, []);

    return (
        <div ref={caja} className={`hu-escena ${dicho ? 'dicho' : ''}`}>
            <div className="hu-nota">
                <span aria-hidden className="hu-cinta" />
                <span className="hu-papel"><b>Me falta una correa</b><small>Esta noche, a las 22:00.</small></span>
                <span className="hu-tiras">
                    {TIRAS.map(i => <span key={i} className="hu-hueco">{!quitadas.includes(i) && <button type="button" aria-label="La tengo" onClick={e => arranca(i, e.currentTarget)} className="hu-tira"><span>La tengo</span></button>}</span>)}
                </span>
            </div>
            <div className="hu-casa">
                <img src="/images/web/historia/balcon.webp" srcSet="/images/web/historia/balcon-m.webp 480w, /images/web/historia/balcon.webp 860w" sizes="(min-width: 1024px) 560px, 88vw" width={860} height={1023} loading="lazy" alt="Una vecina asomada al balcón, con una correa de guitarra colgando de la mano" />
                <span ref={balcon} aria-hidden className="hu-mano" />
                <p className="hu-dice">La tengo. 5 €<br /> y te la bajo.</p>
                <span aria-hidden className="hu-el"><img src="/images/web/historia/hombros.webp" width={253} height={329} loading="lazy" alt="" /><img src="/images/web/historia/corre-1.webp" width={295} height={320} loading="lazy" alt="" /></span>
            </div>
        </div>
    );
}
