import { useEffect, useRef, useState } from 'react';
import './busco.css';
import { acciones, DONDE, QUIEN } from '../../lib/web/busco';
import { menosMovimiento } from '../../lib/web/calma';
import { Elige } from './Elige';

interface Frase { quien: number; donde: number; para: number }
/** Mientras nadie la toca, cada cosa se busca en un sitio */
const EN = [0, 2, 1, 5, 4, 6, 7, 8, 3];
const N = QUIEN.length, MITAD = Math.floor(N / 2);
/** El corro: lo que se busca, delante y en grande; lo demás, a los lados y más lejos */
const SITIO = [0, 1, 1.84, 2.6, 3.2], TAMANO = [1, 0.66, 0.56, 0.48, 0.42];

/** El final de la portada: «Busco un bajista en Girona para mi grupo». Se rellena y llega puesto a la app */
export function Busco() {
    const seccion = useRef<HTMLElement>(null);
    const [{ quien: q, donde, para }, setFrase] = useState<Frase>({ quien: 0, donde: 0, para: 0 });
    const [suya, setSuya] = useState(false), [cerca, setCerca] = useState(false);
    const quien = QUIEN[q], [principal, otra] = acciones(quien, DONDE[donde], quien.para[para]);
    const pone = (cambio: Partial<Frase>) => { setSuya(true); setFrase(f => ({ ...f, ...(cambio.quien !== undefined && cambio.quien !== f.quien ? { para: 0 } : {}), ...cambio })); };

    // Las figuras se piden todas al acercarse: si no, la que entra en el corro llega sin dibujo
    useEffect(() => {
        const ojo = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCerca(true); ojo.disconnect(); } }, { rootMargin: '700px 0px' });
        ojo.observe(seccion.current!);
        return () => ojo.disconnect();
    }, []);
    // La frase da una vuelta sola, para que se vea que se puede cambiar
    useEffect(() => {
        const s = seccion.current;
        if (suya || !s || menosMovimiento()) return;
        let reloj = 0, van = 0;
        const ojo = new IntersectionObserver(([e]) => {
            clearInterval(reloj);
            if (e.isIntersecting) reloj = window.setInterval(() => {
                if (++van > N) return clearInterval(reloj);
                setFrase(f => { const n = (f.quien + 1) % N; return { quien: n, donde: EN[n], para: 0 }; });
            }, 3000);
        }, { threshold: 0.5 });
        ojo.observe(s);
        return () => { ojo.disconnect(); clearInterval(reloj); };
    }, [suya]);

    return (
        <section ref={seccion} aria-labelledby="t-busco" onPointerDown={() => setSuya(true)} onFocusCapture={() => setSuya(true)} className="cierre busco">
            <div className="ancho">
                <h2 id="t-busco" className="sr-only">Di lo que buscas</h2>
                <div data-entra className="titular busco-frase" onPointerEnter={e => { if (e.pointerType === 'mouse') setSuya(true); }}>
                    <span className="busco-primera">Busco <Elige nombre="Qué buscas" opciones={QUIEN.map(x => x.texto)} puesta={q} alPoner={quien => pone({ quien })} /></span>
                    <span>en <Elige nombre="Dónde" opciones={DONDE} puesta={donde} alPoner={donde => pone({ donde })} /></span>
                    <span>para <Elige nombre="Para qué" opciones={quien.para} puesta={para} alPoner={para => pone({ para })} /></span>
                </div>
                <div className="busco-botones">
                    <a href={principal.destino} className="boton boton-negro">{principal.texto}</a>
                    <a href={otra.destino} className="boton boton-papel">{otra.texto}</a>
                </div>
                <p className="bajada busco-letra">{quien.falta === 'bolo' ? 'Los abiertos, con su fecha y lo que pagan. Te apuntas y habláis directamente.' : 'Lo publicas en un minuto, te contesta quien puede y eliges tú.'}</p>
            </div>
            <div aria-hidden className="busco-corro">
                {QUIEN.map((x, i) => {
                    const lejos = (i - q + N + MITAD) % N - MITAD, n = Math.abs(lejos);
                    return (
                        <button key={x.figura} type="button" tabIndex={-1} onClick={() => pone({ quien: i })} className={`busco-uno ${n ? n === MITAD ? 'fuera' : '' : 'esta'}`}
                            style={{ '--x': Math.sign(lejos) * SITIO[n], '--e': TAMANO[n], '--talla': x.talla ?? 1, zIndex: MITAD - n, aspectRatio: x.medida.join('/') } as React.CSSProperties}>
                            <span className="sombra-pies" />
                            <img src={`/images/figuras/${x.figura}.webp`} alt="" loading={cerca ? 'eager' : 'lazy'} width={x.medida[0]} height={x.medida[1]} draggable={false} />
                        </button>
                    );
                })}
            </div>
        </section>
    );
}
