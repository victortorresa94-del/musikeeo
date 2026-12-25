import { useEffect, useRef, useState } from 'react';
import './domingo.css';
import { menosMovimiento } from '../../lib/web/calma';
import { PUESTOS, type Modo, type Puesto } from '../../lib/web/mercado';

const MODOS: [Modo, string][] = [['comprar', 'Comprar'], ['alquilar', 'Alquilar']];

function Cara({ p, detras }: { p: Puesto; detras?: boolean }) {
    return (
        <span className={`dm-cara fondo-${p.color} ${detras ? 'dm-detras' : ''}`}>
            {p.objetos.map((o, i) => (
                <span key={i} className="dm-objeto" style={{ left: `${o.x}%`, bottom: `${o.y}%`, height: `${o.alto}%`, aspectRatio: o.medida.join('/') }}>
                    {!o.suelto && <i className="sombra-pies" />}
                    <img src={o.foto} width={o.medida[0]} height={o.medida[1]} alt="" loading="lazy" />
                </span>
            ))}
        </span>
    );
}

/** El mercado, después de la semana del bolo: lo que se vende y, al darle la vuelta, lo que se alquila */
export function Domingo() {
    const [modo, setModo] = useState<Modo>('comprar'), [suya, setSuya] = useState(false), puestos = useRef<HTMLUListElement>(null);

    // Una vez, y solo si nadie lo ha tocado, los puestos se dan la vuelta: así se ve que también se alquila
    useEffect(() => {
        const l = puestos.current;
        if (suya || !l || menosMovimiento()) return;
        const relojes: number[] = [];
        const ojo = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            ojo.disconnect();
            relojes.push(window.setTimeout(() => setModo('alquilar'), 2600), window.setTimeout(() => setModo('comprar'), 7200));
        }, { threshold: 0.6 });
        ojo.observe(l);
        return () => { ojo.disconnect(); relojes.forEach(clearTimeout); };
    }, [suya]);

    return (
        <section aria-labelledby="t-domingo" className="domingo">
            <div className="ancho">
                <div className="dm-cabeza">
                    <div data-entra>
                        <h2 id="t-domingo" className="titular titular-2">Y el domingo, al mercado.</h2>
                        <p className="bajada mt-4 max-w-[34em] text-tinta-suave md:mt-5">Guitarras, altavoces, mesas y hasta ese cable que falta. Lo compras, lo alquilas o vendes lo que ya no tocas, con gente de cerca.</p>
                    </div>
                    <div role="group" aria-label="Qué quieres" className="dm-modos" data-puesto={modo}>
                        {MODOS.map(([id, nombre]) => <button key={id} type="button" aria-pressed={modo === id} onClick={() => { setSuya(true); setModo(id); }}>{nombre}</button>)}
                    </div>
                </div>
                <ul ref={puestos} className="dm-puestos" data-modo={modo}>
                    {PUESTOS.map((caras, i) => {
                        const p = caras[modo];
                        return (
                            <li key={i} data-entra style={{ '--orden': i } as React.CSSProperties}>
                                <a href={p.destino} className="dm-puesto">
                                    <span aria-hidden className="dm-hueco"><span className="dm-cubo"><Cara p={caras.comprar} /><Cara p={caras.alquilar} detras /></span></span>
                                    <span key={modo} className="dm-texto">
                                        <b>{p.precio}</b>
                                        <span>{p.nombre}</span>
                                        <small>{p.donde}</small>
                                    </span>
                                </a>
                            </li>
                        );
                    })}
                </ul>
                <div className="dm-pie">
                    <a href={modo === 'alquilar' ? '/market?modo=alquiler' : '/market'} className="boton boton-amarillo">Ver el mercado</a>
                    <a href="/market/create" className="py-2 font-semibold underline decoration-2 underline-offset-[5px]">Vender lo mío</a>
                    <p>Anuncios de ejemplo.</p>
                </div>
            </div>
        </section>
    );
}
