import { useRef } from 'react';
import { useProgreso } from '../../lib/web/progreso';
import { figuraLigera } from '../../lib/ligera';

const entre = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));

/** El dinero va directo: la moneda rueda de quien contrata a quien toca, y en el peaje pone 0 € */
export function SinPeaje() {
    const camino = useRef<HTMLDivElement>(null);
    useProgreso(camino, (_, llega) => {
        const c = camino.current!;
        c.style.setProperty('--va', entre(0.42, 0.98, llega).toFixed(4));
        c.classList.toggle('abierta', llega > 0.5);
    });
    return (
        <section aria-labelledby="t-peaje" className="relative overflow-x-clip pt-20 md:pt-28">
            <div className="ancho text-center">
                <h2 id="t-peaje" data-entra className="titular titular-2">Acordáis 180 €.<br />Cobra 180 €.</h2>
                <p data-entra className="bajada mx-auto mt-5 max-w-[31em] text-tinta-suave">El dinero va de tu mano a la suya, como siempre: transferencia, efectivo o lo que digáis, con su factura si toca. Aquí no hay peaje.</p>
            </div>
            <div ref={camino} aria-hidden className="peaje">
                <i className="sombra-pies left-[6%] w-[calc(var(--alto)*0.6)]" /><i className="sombra-pies right-[8.6%] w-[calc(var(--alto)*0.42)]" />
                <img {...figuraLigera('novios')} width={478} height={785} alt="" loading="lazy" className="peaje-paga" />
                <img {...figuraLigera('saxofonista')} width={340} height={860} alt="" loading="lazy" className="peaje-cobra" />
                <span className="barrera"><span className="barrera-cartel"><small>Comisión</small>0 €</span><i className="barrera-poste" /><i className="barrera-palo" /></span>
                <span className="peaje-moneda"><b>180 €</b></span>
            </div>
        </section>
    );
}
