import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { figuraLigera } from '../../lib/ligera';
import { cuandoHayaCalma, menosMovimiento } from '../../lib/web/calma';
import { RUTA_WEB, TITULAR_RUTA } from '../../lib/web/ruta';
import { Mundo, type MandoMundo } from '../mundo/Mundo';
import { Pausa, Seguir } from './Iconos';
import { PapelRasgado } from './PapelRasgado';

const QUES = RUTA_WEB.map(p => p.que), PARAS = RUTA_WEB.map(p => p.para);
const useMedida = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Una palabra en su tira de papel. Al cambiar, la vieja se arranca y la nueva se pega; la tira se
 *  estira a lo que mida y la frase se recoloca con ella */
function Pegada({ palabras, i, forma }: { palabras: string[]; i: number; forma: number }) {
    const regla = useRef<HTMLSpanElement>(null);
    const [anchos, setAnchos] = useState<number[] | null>(null);
    const [antes, setAntes] = useState<{ i: number; vez: number }>({ i, vez: 0 });
    if (antes.i !== i) setAntes({ i, vez: antes.vez + 1 });
    const vieja = useRef(i);
    const [sale, setSale] = useState<number | null>(null);
    useEffect(() => { if (vieja.current !== i) { setSale(vieja.current); vieja.current = i; } }, [i]);
    useMedida(() => {
        const mide = () => { const r = regla.current; if (r) setAnchos([...r.children].map(c => (c as HTMLElement).offsetWidth / Number.parseFloat(getComputedStyle(r).fontSize))); };
        mide();
        void document.fonts?.ready.then(mide);
        window.addEventListener('resize', mide);
        return () => window.removeEventListener('resize', mide);
    }, []);
    return (
        <span className="pegada" style={anchos ? { width: `calc(${anchos[i].toFixed(3)}em * var(--letra, 1))` } : undefined}>
            {sale !== null && sale !== i && <span key={`s${antes.vez}`} className="pegada-sale" onAnimationEnd={() => setSale(null)}><PapelRasgado forma={forma + sale} /><span className="px-[0.2em]">{palabras[sale]}</span></span>}
            <span key={`e${antes.vez}`} className={antes.vez ? 'pegada-entra' : 'pegada-esta'}><PapelRasgado forma={forma + i} /><span className="px-[0.2em]">{palabras[i]}</span></span>
            <span ref={regla} className="pegada-regla">{palabras.map(p => <span key={p} className="px-[0.2em]">{p}</span>)}</span>
        </span>
    );
}

/** La portada: la furgoneta pasa por todo lo que el directo necesita, y en cada parada se consigue
 *  una cosa. Conduce sola, se arrastra, se elige parada abajo, y al final se hace de noche. */
export function HeroRuta() {
    const mando = useRef<MandoMundo>(null);
    const [i, setI] = useState(0);
    const [llegada, setLlegada] = useState(0);
    const [conNoche, setConNoche] = useState(false);
    const [sola, setSola] = useState(true);
    const [quieto, setQuieto] = useState(false);
    const parada = RUTA_WEB[i];
    const esNoche = conNoche && i === RUTA_WEB.length - 1;

    // Las imágenes de noche se piden cuando la página ya está quieta
    useEffect(() => cuandoHayaCalma(() => {
        setQuieto(menosMovimiento());
        const red = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        if (!red?.saveData) setConNoche(true);
    }), []);
    // De noche, la cabecera pasa a letra clara (ver .portada-noche en web.css)
    useEffect(() => {
        document.documentElement.classList.toggle('portada-noche', esNoche);
        return () => document.documentElement.classList.remove('portada-noche');
    }, [esNoche]);
    const llega = useCallback((n: number) => setLlegada(n), []);
    const elige = (n: number) => mando.current?.irA(n);

    return (
        <section aria-labelledby="titular" className="relative flex h-[100svh] min-h-[620px] flex-col overflow-clip md:max-h-[1240px]">
            <Mundo mando={mando} paradas={RUTA_WEB} enBucle espera={3100} conNoche={conNoche} esNoche={esNoche} alIr={setI} alLlegar={llega} className={`mundo-portada min-h-0 flex-1 ${esNoche ? 'text-papel' : ''}`}
                detalle={n => {
                    const f = RUTA_WEB[n].figura;
                    return (
                        <span aria-hidden className={`aparece ${llegada === n && i === n ? 'esta' : ''}`} style={{ left: `${f.x}%`, bottom: `${f.y}%`, height: `${f.alto}%`, aspectRatio: f.m.join('/') }}>
                            <i className="sombra-pies" />
                            <img {...figuraLigera(f.n)} width={f.m[0]} height={f.m[1]} alt="" draggable={false} loading={n ? 'lazy' : 'eager'} />
                        </span>
                    );
                }}>
                <div className="ancho pointer-events-none relative z-10 pt-[calc(var(--cab)+min(3.4cqh,30px))] text-center">
                    <h1 id="titular" className="titular titular-ruta">
                        <span className="sr-only">{TITULAR_RUTA}</span>
                        <span aria-hidden className="renglon-ruta"><span>Consigue</span> <Pegada palabras={QUES} i={i} forma={0} /></span>
                        <span aria-hidden className="renglon-ruta"><span>para</span> <Pegada palabras={PARAS} i={i} forma={2} /></span>
                    </h1>
                    <p className={`bajada bajada-heroe mx-auto mt-[min(20px,2.2cqh)] max-w-[21em] font-medium transition-colors duration-1000 sm:max-w-none ${esNoche ? 'text-papel' : 'text-[#3b2a18]'}`}>La app de la música en directo. Gratis y sin comisión.</p>
                    <div data-suelto className="pointer-events-auto mx-auto mt-[min(26px,2.8cqh)] flex w-fit max-w-full flex-wrap items-center justify-center gap-x-5 whitespace-nowrap max-[359px]:gap-x-3">
                        <a href={parada.destino} className="boton boton-amarillo max-[359px]:px-3.5 max-[359px]:text-[16px]">Ver qué hay cerca</a>
                        <a href="/publicar" className="py-2 font-semibold underline decoration-2 underline-offset-[5px] max-sm:text-[16px]">Publicar lo mío</a>
                    </div>
                </div>
            </Mundo>

            {/* Las paradas, con la furgoneta en miniatura: por aquí se elige sin arrastrar */}
            <nav aria-label="Paradas" className="barra-ruta relative z-10 bg-papel">
                <div className="ancho flex items-center gap-2 !px-2 sm:!px-5 md:!px-10">
                    <ol className="barra-paradas" style={{ '--i': i, '--n': RUTA_WEB.length } as React.CSSProperties}>
                        {RUTA_WEB.map((p, n) => (
                            <li key={p.id}>
                                <button type="button" aria-current={n === i ? 'step' : undefined} onClick={() => elige(n)}>{p.corto}</button>
                            </li>
                        ))}
                        <li aria-hidden className="barra-furgo"><img src="/images/mundo/furgo-mini.webp" width={132} height={77} alt="" /></li>
                    </ol>
                    {!quieto && (
                        <button type="button" onClick={() => { mando.current?.sola(!sola); setSola(!sola); }} aria-label={sola ? 'Parar la furgoneta' : 'Seguir la ruta'} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-papel-hondo max-sm:hidden">
                            {sola ? <Pausa /> : <Seguir />}
                        </button>
                    )}
                </div>
            </nav>
        </section>
    );
}
