import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { ligera } from '../../lib/ligera';
import { montaMundo, type Mundo as Motor } from '../../lib/mundo/motor';
import { ANCHO_PARADA, type TipoParada } from '../../lib/mundo/paradas';

export interface MandoMundo { irA: (i: number, salto?: 'salto') => void; sola: (si: boolean) => void }

interface Props {
    paradas: { id: string; tipo: TipoParada }[];
    /** Distancia entre paradas, en u (ver mundo.css) */
    paso?: number;
    enBucle?: boolean;
    inicio?: number;
    /** Milisegundos delante de cada parada antes de seguir sola. 0: no conduce sola */
    espera?: number;
    esNoche?: boolean;
    /** Carga también las imágenes de noche, para poder anochecer con un fundido */
    conNoche?: boolean;
    alIr?: (i: number) => void;
    alLlegar?: (i: number) => void;
    /** Lo que va con cada parada: su figura, su fecha */
    detalle?: (i: number) => ReactNode;
    mando?: Ref<MandoMundo>;
    className?: string;
    children?: ReactNode;
}

const RUTA = '/images/mundo/';
// Antes de pintar, para que nada salte; en el servidor (la web) no hay nada que medir
const useMedida = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Una imagen de día y, si hace falta, la misma de noche encima. `movil` es lo que mide de ancho la que
 *  va para el móvil; `luego`, que todavía no hace falta (y no le quita sitio a la que se está viendo) */
function Doble({ n, noche, soloNoche, medidas, movil, ancho = '480px', prioridad, luego }: { n: string; noche: boolean; soloNoche: boolean; medidas: [number, number]; movil?: number; ancho?: string; prioridad?: boolean; luego?: boolean }) {
    const foto = (nombre: string, clase: string, principal: boolean) => (
        <img {...(luego ? {} : movil ? ligera(`${RUTA}${nombre}`, movil, medidas[0], ancho) : { src: `${RUTA}${nombre}.webp` })}
            width={medidas[0]} height={medidas[1]} alt="" className={clase} draggable={false} decoding="async"
            {...(prioridad && principal ? { fetchPriority: 'high' as const } : {})} />
    );
    if (soloNoche) return foto(`${n}-noche`, '', true);
    return <>{foto(n, 'de-dia', true)}{noche && foto(`${n}-noche`, 'de-noche', false)}</>;
}

function Tira({ n, noche, soloNoche }: { n: string; noche: boolean; soloNoche: boolean }) {
    const fondo = (f: string) => ({ '--f': `url(${RUTA}${f}.webp)`, '--fm': `url(${RUTA}${f}-m.webp)` }) as CSSProperties;
    if (soloNoche) return <i style={fondo(`${n}-noche`)} />;
    return <><i className="de-dia" style={fondo(n)} />{noche && <i className="de-noche" style={fondo(`${n}-noche`)} />}</>;
}

/** Lo que crece entre parada y parada. x va en pasos: 0,5 es a medio camino */
const MOVIL: Record<string, number> = { cipreses: 190, pino: 300, olivo: 320 };
const VERDE: { n: string; x: number; w: number; m: [number, number]; sube?: number }[] = [
    { n: 'cipreses', x: 0.46, w: 118, m: [320, 622] }, { n: 'pino', x: 0.62, w: 210, m: [520, 563], sube: 8 },
    { n: 'olivo', x: 1.5, w: 190, m: [560, 551] }, { n: 'cipres', x: 1.66, w: 52, m: [150, 605] },
    { n: 'cipres', x: 2.4, w: 58, m: [150, 605] }, { n: 'cipreses', x: 2.56, w: 104, m: [320, 622] },
    { n: 'pino', x: 3.5, w: 226, m: [520, 563], sube: 6 }, { n: 'olivo', x: 4.42, w: 176, m: [560, 551] }, { n: 'cipres', x: 4.58, w: 54, m: [150, 605] },
    { n: 'cipreses', x: 5.46, w: 120, m: [320, 622] }, { n: 'pino', x: 5.62, w: 190, m: [520, 563], sube: 8 },
];
const NUBES: { n: string; x: number; y: number; w: number; m: [number, number] }[] = [
    { n: 'nube1', x: -640, y: 128, w: 250, m: [520, 280] }, { n: 'nube3', x: 560, y: 176, w: 270, m: [560, 315] },
    { n: 'nube2', x: 860, y: 330, w: 150, m: [400, 156] }, { n: 'nube4', x: -980, y: 300, w: 200, m: [520, 231] },
];

/** El mundo de la furgoneta. Sin JavaScript se ve la primera parada, quieta y entera. */
export function Mundo({ paradas, paso = 820, enBucle = false, inicio = 0, espera = 0, esNoche = false, conNoche = false, alIr, alLlegar, detalle, mando, className = '', children }: Props) {
    const caja = useRef<HTMLDivElement>(null);
    const motor = useRef<Motor | null>(null);
    const oye = useRef({ alIr, alLlegar });
    useEffect(() => { oye.current = { alIr, alLlegar }; });

    const cuantas = paradas.length;
    // Si cambian las paradas (llegan tus fechas), el motor vuelve a empezar con las de ahora
    const firma = paradas.map(p => p.id + p.tipo).join('|');
    useMedida(() => {
        if (!caja.current || !cuantas) return;
        const m = montaMundo(caja.current, { cuantas, paso, enBucle, espera, inicio, alIr: i => oye.current.alIr?.(i), alLlegar: i => oye.current.alLlegar?.(i) });
        motor.current = m;
        return () => { m.destruye(); motor.current = null; };
        // «inicio» solo cuenta al montar: después manda irA
    }, [firma, paso, enBucle, espera]);
    // Las demás paradas se piden cuando ya se ve la primera (o al ir a una), para que no le quiten la red
    const [todas, setTodas] = useState(false);
    useEffect(() => {
        const ya = () => setTodas(true), reloj = setTimeout(ya, 3500);
        if (document.readyState === 'complete') queueMicrotask(ya); else addEventListener('load', ya);
        return () => { clearTimeout(reloj); removeEventListener('load', ya); };
    }, []);
    useImperativeHandle(mando, () => ({ irA: (i, s) => { setTodas(true); motor.current?.irA(i, s); }, sola: si => motor.current?.sola(si) }), []);

    // Si ya empieza de noche no hace falta cargar el día
    const soloNoche = esNoche && !conNoche;
    const p = { noche: conNoche || esNoche, soloNoche };
    /** Dónde cae cada cosa antes de que arranque el motor (y si no arranca) */
    const enSitio = (x: number, corre = 1): CSSProperties => {
        let d = x * paso - inicio * paso;
        if (enBucle) { const t = cuantas * paso; d = ((d + t / 2) % t + t) % t - t / 2; }
        return { transform: `translate3d(calc(var(--u) * ${Math.round(d * corre)}), 0, 0)` };
    };
    // En la ruta de la app hay tantas fechas como haga falta: el verde se repite hasta llenar
    const verde = enBucle ? VERDE : Array.from({ length: Math.ceil((cuantas + 1) / 6) }, (_, v) => VERDE.map(a => ({ ...a, x: a.x + v * 6 }))).flat().filter(a => a.x < cuantas);

    return (
        <div ref={caja} className={`mundo ${esNoche ? 'es-noche' : ''} ${className}`}>
            <div data-m="cielo" className="mundo-capa mundo-cielo">
                <Doble n="cielo" {...p} medidas={[2000, 1131]} movil={1400} ancho="2000px" prioridad />
                {!soloNoche && <i className="funde de-dia se-va" />}
            </div>
            {/* La luna del dibujo queda muy alta: en la ruta, que es más baja, va esta */}
            <i aria-hidden className="mundo-capa mundo-luna" />
            {NUBES.map(n => (
                <div key={n.n} data-m="nube" data-x={n.x} className="mundo-capa mundo-nube" style={{ '--y': n.y, '--w': n.w, transform: `translate3d(calc(var(--u) * ${n.x}), 0, 0)` } as CSSProperties}>
                    <img src={`${RUTA}${n.n}.webp`} width={n.m[0]} height={n.m[1]} alt="" draggable={false} style={{ width: '100%', height: 'auto' }} />
                </div>
            ))}
            <div data-m="colinas" className="mundo-capa mundo-tira mundo-colinas"><Tira n="colinas" {...p} /></div>
            <div className="mundo-capa mundo-hierba"><i className="de-noche" /></div>
            {verde.map(a => (
                <div key={`${a.n}${a.x}`} data-m="arbol" data-x={a.x * paso} className="mundo-capa mundo-arbol" style={{ '--w': a.w, '--sube': a.sube ?? 0, ...enSitio(a.x, 0.62) } as CSSProperties}>
                    <img {...(MOVIL[a.n] ? ligera(`${RUTA}${a.n}`, MOVIL[a.n], a.m[0], `${a.w}px`) : { src: `${RUTA}${a.n}.webp` })} width={a.m[0]} height={a.m[1]} alt="" draggable={false} loading="lazy" />
                </div>
            ))}
            {paradas.map((x, i) => (
                <div key={x.id} data-m="parada" className="mundo-capa mundo-parada" style={{ '--w': ANCHO_PARADA[x.tipo].w, ...enSitio(i) } as CSSProperties}>
                    <div className="foto"><Doble n={x.tipo} {...p} medidas={ANCHO_PARADA[x.tipo].m} movil={800} prioridad={i === inicio} luego={!todas && i !== inicio} /></div>
                    {detalle?.(i)}
                </div>
            ))}
            <div data-m="carretera" className="mundo-capa mundo-tira mundo-carretera"><Tira n="carretera" {...p} /></div>
            <div className="mundo-capa mundo-furgo">
                <i className="sombra" />
                <div data-m="furgo" className="cuerpo">
                    <Doble n="furgo" {...p} medidas={[1120, 654]} movil={700} prioridad />
                    {[[19.182, 87.31], [76.168, 87.65]].map(([x, y]) => (
                        <span key={x} data-m="llanta" className="mundo-llanta" style={{ left: `${x}%`, top: `${y}%` }}><Doble n="llanta" {...p} medidas={[180, 180]} /></span>
                    ))}
                </div>
                <i className="faros" />
            </div>
            <div data-m="cerca" className="mundo-capa mundo-tira mundo-cerca"><Tira n="cerca" {...p} /></div>
            {children}
        </div>
    );
}
