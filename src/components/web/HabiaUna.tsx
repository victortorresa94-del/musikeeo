import { useEffect, useRef, useState } from 'react';
import { cuandoHayaCalma, menosMovimiento } from '../../lib/web/calma';
import { Hecho } from './Iconos';

/** Aquella noche, con Musikeeo: lo que falta, publicado, alguien del barrio que contesta y la correa que
 *  baja del balcón. Sale solo al llegar; con el botón se repite */
export function HabiaUna() {
    const caja = useRef<HTMLDivElement>(null), reloj = useRef(0), [dicho, setDicho] = useState(true);
    const contesta = (espera: number) => { clearTimeout(reloj.current); setDicho(false); reloj.current = window.setTimeout(() => setDicho(true), espera); };

    useEffect(() => {
        const c = caja.current;
        if (!c || menosMovimiento()) return;
        const quita = cuandoHayaCalma(() => { if (c.getBoundingClientRect().top > innerHeight) setDicho(false); });
        const ojo = new IntersectionObserver(([e]) => { if (e.isIntersecting) { ojo.disconnect(); contesta(1300); } }, { threshold: 0.5 });
        ojo.observe(c);
        return () => { quita?.(); ojo.disconnect(); clearTimeout(reloj.current); };
    }, []);

    return (
        <div ref={caja} className={`hu-escena ${dicho ? 'dicho' : ''}`}>
            <div className="hu-anuncio">
                <span className="hu-foto fondo-mantequilla"><img src="/images/figuras/correa.webp" width={482} height={440} loading="lazy" alt="" /><b>Esta noche</b></span>
                <span className="hu-que"><b>Me falta una correa</b>Toco a las 22:00, aquí al lado</span>
                <button type="button" onClick={() => contesta(menosMovimiento() ? 0 : 420)} className={`boton ${dicho ? 'boton-negro' : 'boton-amarillo'}`}>{dicho ? <><Hecho className="h-5 w-5" />Contestado</> : 'La tengo'}</button>
            </div>
            <div className="hu-casa">
                <img src="/images/web/historia/balcon.webp" srcSet="/images/web/historia/balcon-m.webp 480w, /images/web/historia/balcon.webp 860w" sizes="(min-width: 1024px) 560px, 88vw" width={860} height={1023} loading="lazy" alt="Una vecina asomada al balcón, con una correa de guitarra colgando de la mano" />
                <p className="hu-dice">La tengo. 5 €<br /> y te la bajo.</p>
                <span aria-hidden className="hu-el"><img src="/images/web/historia/hombros.webp" width={253} height={329} loading="lazy" alt="" /><img src="/images/web/historia/corre-1.webp" width={295} height={320} loading="lazy" alt="" /></span>
            </div>
        </div>
    );
}
