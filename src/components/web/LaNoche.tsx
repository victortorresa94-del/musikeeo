import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './historia.css';
import { menosMovimiento } from '../../lib/web/calma';
import { curva, enAltura, horaDe, minutoEn, quedan, type Punto } from '../../lib/web/historia';
import { FlechaAbajo } from './Iconos';
import { RelojLed } from './RelojLed';

const Foto = ({ n, alto, alt, primera = false }: { n: string; alto: number; alt: string; primera?: boolean }) => (
    <img src={`/images/web/historia/${n}.webp`} srcSet={`/images/web/historia/${n}-m.webp 640w, /images/web/historia/${n}.webp 1100w`} sizes="(min-width: 1024px) 700px, 100vw" width={1100} height={alto} alt={alt} loading={primera ? undefined : 'lazy'} />
);
/** Por dónde pasa el rastro. Los que llevan minuto son las paradas, donde el reloj da esa hora */
const Paso = ({ x, y, minuto, correa = false, className = '' }: { x: string; y: string; minuto?: number; correa?: boolean; className?: string }) => (
    <i aria-hidden data-hilo={correa ? 'correa' : 'camino'} data-minuto={minuto} className={className} style={{ left: x, top: y }} />
);

/** La noche de la correa, bajando. Un rastro de puntos sale de la correa rota y va de puerta en puerta,
 *  con él corriendo delante; en el coche se convierte en el cinturón, que baja hasta su cierre. Hace
 *  clic, se encienden las luces y toca. El reloj va de 21:30 a 22:00 con lo que se baja */
export function LaNoche() {
    const caja = useRef<HTMLDivElement>(null), corre = useRef<HTMLSpanElement>(null), lengua = useRef<HTMLSpanElement>(null);
    const [trazos, setTrazos] = useState<{ ancho: number; alto: number; camino: string; correa: string } | null>(null);
    const [minuto, setMinuto] = useState(0), [clic, setClic] = useState(false), [quieta, setQuieta] = useState(false);

    useEffect(() => {
        const c = caja.current;
        if (!c) return;
        const quieto = menosMovimiento();
        let camino: Punto[] = [], correa: Punto[] = [], alturas: number[] = [], marco = 0, dir = 1, antes = 0, parado = 0;
        const deEsa = (clase: string) => [...c.querySelectorAll<HTMLElement>(`[data-hilo="${clase}"]`)].filter(e => e.getClientRects().length);
        const pinta = () => {
            marco = 0;
            if (correa.length < 2) return;
            const [arranca, meta] = [correa[0][1], correa[correa.length - 1][1]], fin = camino[camino.length - 1][1], alto = innerHeight;
            // La línea va al 60 % de la pantalla; con el cinturón sube, para que al hacer clic se vea el escenario
            const linea = alto * 0.6 - c.getBoundingClientRect().top, cede = alto * 0.3 / (meta - arranca);
            const y = quieto ? meta : linea < arranca ? linea : (linea + cede * arranca) / (1 + cede);
            c.style.setProperty('--camino', `${Math.max(0, c.offsetHeight - Math.max(camino[0][1], y))}px`);
            c.style.setProperty('--correa', `${Math.max(0, c.offsetHeight - Math.min(meta, y))}px`);
            const yo = quieto ? camino[0][1] : Math.min(fin, Math.max(camino[0][1], y)), { x, giro } = enAltura(camino, yo), el = corre.current;
            if (Math.abs(giro) > 3) dir = (giro < 0 ? 1 : -1) * (y < antes ? -1 : 1);
            if (el) {
                el.style.transform = `translate(${x}px, ${yo}px)`; el.style.setProperty('--dir', `${dir}`);
                if (y !== antes && yo > camino[0][1] && yo < fin) { el.dataset.paso = `${1 + (Math.floor(yo / 30) % 2)}`; clearTimeout(parado); parado = window.setTimeout(() => { el.dataset.paso = '0'; }, 200); }
                el.classList.toggle('se-fue', !quieto && y > fin + 30);
            }
            const yl = Math.min(meta, Math.max(arranca, y)), l = enAltura(correa, yl);
            if (lengua.current) { lengua.current.style.transform = `translate(${l.x}px, ${yl}px) rotate(${l.giro}deg)`; lengua.current.style.visibility = y > arranca ? 'visible' : 'hidden'; }
            antes = y;
            setMinuto(minutoEn(alturas, y)); setClic(y >= meta);
        };
        const mide = () => {
            const o = c.getBoundingClientRect(), punto = (e: Element): Punto => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.top - o.top]; };
            const pasos = deEsa('camino');
            camino = pasos.map(punto); correa = deEsa('correa').map(punto);
            alturas = [...pasos.filter(e => e.dataset.minuto).map(e => punto(e)[1]), correa[correa.length - 1][1]];
            setTrazos({ ancho: c.offsetWidth, alto: c.offsetHeight, camino: curva(camino), correa: curva(correa) });
            pinta();
        };
        const pide = () => { marco ||= requestAnimationFrame(pinta); };
        const talla = new ResizeObserver(() => { setQuieta(quieto); mide(); });
        // También cada bloque: si la letra llega tarde, el rastro se mueve con él aunque la página mida lo mismo
        [c, ...c.querySelectorAll('.lh-texto, .lh-dibujo')].forEach(e => talla.observe(e));
        if (!quieto) addEventListener('scroll', pide, { passive: true });
        return () => { talla.disconnect(); cancelAnimationFrame(marco); clearTimeout(parado); removeEventListener('scroll', pide); };
    }, []);

    /** El botón rojo suelta el cinturón: salta, se va la luz un momento y vuelve a hacer clic */
    const suelta = () => {
        const l = lengua.current?.firstElementChild, e = caja.current?.querySelector('.lh-bolo');
        if (!clic || !l || quieta) return;
        l.animate([{ transform: 'none' }, { transform: 'translateY(-46px)', offset: 0.14, easing: 'ease-in-out' }, { transform: 'translateY(-46px)', offset: 0.6, easing: 'cubic-bezier(.5,0,1,.6)' }, { transform: 'none' }], 1300);
        e?.animate([{ filter: 'none' }, { filter: 'brightness(0.2) saturate(0.6)', offset: 0.14 }, { filter: 'brightness(0.2) saturate(0.6)', offset: 0.96 }, { filter: 'none' }], 1300);
    };

    return (
        <div ref={caja} className={`la-noche en-oscuro ${trazos ? 'con-hilo' : ''} ${trazos && !quieta ? 'se-mueve' : ''} ${clic ? 'con-clic' : ''}`}>
            <span aria-hidden className="lh-estrellas" />
            {trazos && (
                <>
                    <svg aria-hidden viewBox={`0 0 ${trazos.ancho} ${trazos.alto}`} className="lh-trazo lh-camino"><path d={trazos.camino} /></svg>
                    <svg aria-hidden viewBox={`0 0 ${trazos.ancho} ${trazos.alto}`} className="lh-trazo lh-correa">{['sombra', 'tela', 'canto', 'medio', 'trama'].map(k => <path key={k} d={trazos.correa} className={`lc-${k}`} />)}</svg>
                </>
            )}
            <span ref={lengua} aria-hidden className="lh-lengua"><i /></span>
            <span ref={corre} aria-hidden data-paso="0" className="lh-corre">
                <span><img src="/images/web/historia/hombros.webp" width={253} height={329} alt="" /><img src="/images/web/historia/corre-1.webp" width={295} height={320} alt="" /><img src="/images/web/historia/corre-2.webp" width={295} height={320} alt="" /></span>
            </span>

            <section aria-labelledby="t-heroe" className="ancho lh-paso lh-primera">
                <div className="lh-texto">
                    <h1 id="t-heroe" className="titular titular-heroe">La noche<br /> de la correa.</h1>
                    <p className="bajada bajada-heroe lh-bajada">Sábado, <time>21:30</time>. Víctor sale a tocar en media hora y la correa de la guitarra se parte en dos.</p>
                    <a href="#tiendas" className="enlace mt-4 inline-flex items-center gap-2 py-2">Baja con él <FlechaAbajo className="h-5 w-5" /></a>
                </div>
                <div className="lh-dibujo"><Foto n="rota" alto={846} primera alt="Una guitarra encima de un flight case, con la correa de cuero partida en dos trozos" /><Paso x="21%" y="91%" minuto={0} /></div>
            </section>

            <section id="tiendas" aria-labelledby="t-tiendas" className="ancho lh-paso lh-vuelta">
                <div className="lh-texto">
                    <p className="lh-hora"><time>21:37</time></p>
                    <h2 id="t-tiendas" className="titular titular-2">Tres tiendas.<br /> Las tres, cerradas.</h2>
                    <p className="bajada lh-bajada">Es sábado por la noche. Claro que están cerradas.</p>
                    <Paso x="calc(100% - 1px)" y="50%" className="lg:hidden" />
                </div>
                <div className="lh-dibujo">
                    <Foto n="tiendas" alto={709} alt="Tres tiendas de música con la persiana bajada, de noche" />
                    {[[23.4, 46], [49.6, 45], [77.6, 48]].map(([x, y], i) => <span key={x} aria-hidden data-entra className="lh-cerrado" style={{ left: `${x}%`, top: `${y}%`, '--orden': i * 3, '--giro': `${[-5, 3, -2][i]}deg` } as CSSProperties}><b>Cerrado</b></span>)}
                    <Paso x="103%" y="30%" className="max-lg:hidden" /><Paso x="63%" y="86%" minuto={7} />
                </div>
            </section>

            <section aria-labelledby="t-lejos" className="ancho lh-paso">
                <div className="lh-texto">
                    <p className="lh-hora"><time>21:44</time></p>
                    <h2 id="t-lejos" className="titular titular-2">En Wallapop hay una.<br /> A 40 minutos.</h2>
                    <p className="bajada lh-bajada">Ida y vuelta, una hora y veinte. No llega.</p>
                    <Paso x="calc(100% - 1px)" y="50%" className="lg:hidden" />
                </div>
                <div className="lh-dibujo lh-lejos">
                    <Foto n="lejos" alto={867} alt="Una carretera que sube dando curvas hasta una casa muy pequeña, con la luz encendida" />
                    <span aria-hidden className="lh-alli"><svg viewBox="0 0 90 40"><path d="M86 8C60 2 30 6 8 26M8 26l4-17M8 26l17-1" /></svg>la correa, aquí</span>
                    <Paso x="calc(100% - 1px)" y="7%" className="lg:hidden" /><Paso x="47%" y="86%" minuto={14} />
                </div>
            </section>

            <section aria-labelledby="t-coche" className="ancho lh-paso">
                <div className="lh-texto">
                    <p className="lh-hora"><time>21:53</time></p>
                    <h2 id="t-coche" className="titular titular-2">Queda el coche de su madre.</h2>
                    <p className="bajada lh-bajada">Un Ford Focus. Y en un Ford Focus hay cinturones de seguridad.</p>
                    <Paso x="calc(100% - 1px)" y="50%" className="lg:hidden" />
                </div>
                <div className="lh-dibujo lh-coche"><Foto n="coche" alto={624} alt="Un coche con la puerta abierta y el cinturón de seguridad colgando fuera" /><Paso x="99%" y="34%" className="max-lg:hidden" /><Paso x="69%" y="93%" minuto={23} /><Paso x="52.6%" y="84.5%" correa /></div>
            </section>

            <section aria-labelledby="t-toco" className="ancho lh-final">
                <button type="button" onClick={suelta} aria-label="PRESS: soltar el cinturón" className="lh-cierre"><span aria-hidden>PRESS</span><Paso x="50%" y="-18px" correa /></button>
                <p className="lh-hora"><time>22:00</time></p>
                <h2 id="t-toco" className="titular titular-1">Y tocó.</h2>
                <div className="lh-dibujo lh-bolo"><Foto n="bolo" alto={974} alt="Víctor en el escenario, tocando con un cinturón de coche cruzado en el pecho" /></div>
            </section>

            <div aria-hidden className="lh-reloj"><RelojLed hora={horaDe(minuto)} /><span>{quedan(minuto)}</span></div>
        </div>
    );
}
