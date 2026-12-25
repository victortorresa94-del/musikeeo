import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as Puntero, type RefObject } from 'react';
import './musicos.css';
import { menosMovimiento } from '../../lib/web/calma';
import { TIRAS, TOCAS, type TiraBolo } from '../../lib/web/musicos';
import { Polaroid } from './Cosas';
import { CartelImpreso } from './Papel';

/** Se escribe a máquina lo que toca cada uno: se borra letra a letra y sale el siguiente. Da una vuelta
 *  corta para que se vea que cambia y se queda; si alguien elige lo suyo, escribe eso y no se mueve más */
function useMaquina(n: number, alPasar: (n: number) => void, quieta: boolean) {
    const [sale, setSale] = useState({ n, letras: 99 });
    const cambia = useRef(alPasar);
    useEffect(() => { cambia.current = alPasar; });
    useEffect(() => {
        if (sale.n === n && sale.letras >= TOCAS[n].quien.length) return;
        const t = window.setTimeout(() => setSale(s => {
            const hay = Math.min(s.letras, TOCAS[s.n].quien.length);
            if (s.n !== n) return hay > 0 && !menosMovimiento() ? { n: s.n, letras: hay - 1 } : { n, letras: menosMovimiento() ? 99 : 0 };
            return { n, letras: hay + 1 };
        }), sale.n === n ? 62 + (sale.letras % 3) * 26 : 30);
        return () => clearTimeout(t);
    }, [n, sale]);
    useEffect(() => {
        if (quieta || menosMovimiento() || n >= 4) return;
        const t = window.setTimeout(() => cambia.current(n === 3 ? 0 : n + 1), n === 0 ? 3200 : 2900);
        return () => clearTimeout(t);
    }, [n, quieta]);
    return { escrito: TOCAS[sale.n].quien.slice(0, sale.letras), n: sale.n };
}

/** El aire de la calle: cada tira cuelga de su corte, se mece y nota el ratón al pasar */
function useViento(caja: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const el = caja.current;
        if (!el || menosMovimiento()) return;
        const tiras = [...el.querySelectorAll<HTMLElement>('.sb-tira')], estado = tiras.map(() => ({ x: 0, vx: 0, z: 0, vz: 0 }));
        let marco = 0, antes = 0, px = 0, pt = 0;
        const paso = (t: number) => {
            const dt = Math.min(0.034, antes ? (t - antes) / 1000 : 0.016);
            antes = t;
            estado.forEach((s, i) => {
                const racha = Math.max(0, Math.sin(t / 1700 - i * 0.62)) ** 4 * 19, aire = racha + 3.5 + Math.sin(t / 590 + i * 1.9) * 1.8;
                s.vx += ((aire - s.x) * 34 - s.vx * 4.6) * dt; s.x += s.vx * dt;
                s.vz += ((Math.sin(t / 830 + i * 2.3) * 0.5 - s.z) * 52 - s.vz * 4) * dt; s.z += s.vz * dt;
                tiras[i].style.setProperty('--x', Math.max(-3, Math.min(42, s.x)).toFixed(2));
                tiras[i].style.setProperty('--z', Math.max(-13, Math.min(13, s.z)).toFixed(2));
            });
            marco = requestAnimationFrame(paso);
        };
        const roza = (e: PointerEvent) => {
            const v = pt ? Math.max(-2.4, Math.min(2.4, (e.clientX - px) / Math.max(8, e.timeStamp - pt))) : 0;
            px = e.clientX; pt = e.timeStamp;
            tiras.forEach((t, i) => {
                const r = t.getBoundingClientRect(), cerca = Math.max(0, 1 - Math.abs(e.clientX - (r.left + r.width / 2)) / (r.width * 0.9));
                if (cerca && e.clientY > r.top - 10 && e.clientY < r.bottom + 30) { estado[i].vz -= v * cerca * 13; estado[i].vx += Math.abs(v) * cerca * 30; }
            });
        };
        const ojo = new IntersectionObserver(([e]) => {
            cancelAnimationFrame(marco); antes = 0;
            if (e.isIntersecting) marco = requestAnimationFrame(paso);
        });
        ojo.observe(el);
        el.addEventListener('pointermove', roza, { passive: true });
        return () => { ojo.disconnect(); cancelAnimationFrame(marco); el.removeEventListener('pointermove', roza); };
    }, [caja]);
}

const Escrita = ({ t }: { t: TiraBolo }) => (
    <span className="sb-escrita">
        <b>{t.dia}</b><i>{t.hora}</i>
        <span className="sb-que">{t.que}</span>
        <i>{t.donde}</i><strong>{t.paga}</strong>
    </span>
);

/** Arrastras más de esto y el papel cede */
const CEDE = 44;

/** «Se busca guitarrista»: un anuncio de los de farola a toda pantalla, con las tiras para arrancar.
 *  La que arrancas se va a tu foto: así te apuntas a un bolo en la app */
export function SeBusca() {
    const [toca, setToca] = useState(0), [suya, setSuya] = useState(false), [arrancadas, setArrancadas] = useState<number[]>([]);
    const seccion = useRef<HTMLElement>(null), foto = useRef<HTMLSpanElement>(null), mano = useRef<{ i: number; x: number; y: number; roto: boolean } | null>(null);
    const { escrito, n } = useMaquina(toca, setToca, suya);
    useViento(seccion);
    const yo = TOCAS[n], cuantas = arrancadas.length;

    // Del papel a la foto: tira un poco, cede y vuela. Cuando llega, sale la pequeña en su sitio
    const vuela = (el: HTMLElement, i: number, desde = '') => {
        const guarda = () => { setSuya(true); setArrancadas(a => (a.includes(i) ? a : [...a, i])); };
        const papel = el.firstElementChild as HTMLElement, a = papel.getBoundingClientRect(), b = foto.current?.getBoundingClientRect();
        if (menosMovimiento() || !b || !papel.animate) return guarda();
        const base = desde || 'translate(0, 0)', escala = (b.width * 0.46) / a.width;
        const [dx, dy] = [b.left + b.width * 0.68 - a.left - (a.width * (1 - escala)) / 2, b.top + b.height * 0.46 - a.top];
        const de = new DOMMatrix(getComputedStyle(papel).transform);
        el.classList.add('sb-vuela');
        const pasos: Keyframe[] = [
            ...(desde ? [{ transform: base }] : [{ transform: 'translate(0, 0) rotate(0deg)' }, { transform: 'translate(3px, 16px) rotate(2.4deg)', offset: 0.2 }, { transform: 'translate(-12px, 44px) rotate(-7deg)', offset: 0.36 }]),
            { transform: `translate(${dx * 0.45 + de.e * 0.4}px, ${dy * 0.42 + 30}px) rotate(16deg) scale(${(1 + escala) / 2})`, offset: desde ? 0.42 : 0.66 },
            { transform: `translate(${dx}px, ${dy}px) rotate(${GIROS[cuantas % GIROS.length]}deg) scale(${escala})` },
        ];
        papel.animate(pasos, { duration: desde ? 620 : 860, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)', fill: 'forwards' }).onfinish = guarda;
    };

    const coge = (e: Puntero<HTMLButtonElement>, i: number) => {
        if (e.button || menosMovimiento()) return;
        mano.current = { i, x: e.clientX, y: e.clientY, roto: false };
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const lleva = (e: Puntero<HTMLButtonElement>) => {
        const m = mano.current;
        if (!m) return;
        const papel = e.currentTarget.firstElementChild as HTMLElement, dx = e.clientX - m.x, dy = e.clientY - m.y;
        if (!m.roto && Math.hypot(dx, dy) > CEDE) { m.roto = true; e.currentTarget.classList.add('sb-vuela'); }
        papel.style.transform = m.roto ? `translate(${dx}px, ${dy}px) rotate(${Math.max(-26, Math.min(26, dx * 0.09)) - 5}deg)` : `rotate(${dx * -0.16}deg) scaleY(${1 + Math.max(0, dy) / 520})`;
    };
    const suelta = (e: Puntero<HTMLButtonElement>) => {
        const m = mano.current, el = e.currentTarget, papel = el.firstElementChild as HTMLElement;
        mano.current = null;
        if (!m) return;
        const donde = papel.style.transform;
        papel.style.transform = '';
        if (m.roto) { vuela(el, m.i, donde); el.dataset.llevada = '1'; }
    };

    return (
        <section ref={seccion} aria-labelledby="titular" className="se-busca">
            <div aria-hidden className="sb-detras">
                <div className="sb-cartel sb-cartel-a"><CartelImpreso className="h-full" arriba="Sábado" titulo="Rumba" figura="rumbero" abajo={['21:30 · Gràcia']} /></div>
                <img src="/images/muro/papel-roto.webp" width={806} height={402} alt="" className="sb-roto" />
            </div>
            <div className="sb-hoja">
                <span aria-hidden className="sb-papel" />
                <img aria-hidden src="/images/muro/chincheta.webp" width={84} height={99} alt="" className="sb-chincheta" />
                <img aria-hidden src="/images/muro/chincheta.webp" width={84} height={99} alt="" className="sb-chincheta" />
                <div className="sb-texto">
                    <h1 id="titular" className="sr-only">Se busca guitarrista, bajista, cantante o lo que toques</h1>
                    <p className="sb-titular">
                        <span aria-hidden className="block">Se busca</span>
                        <label className="sb-palabra">
                            <span aria-hidden>{escrito}<i className="sb-cursor" /></span>
                            <svg aria-hidden viewBox="0 0 24 24"><path d="m5 8.500 7 7 7-7" /></svg>
                            <select aria-label="Qué tocas" value={toca} onChange={e => { setSuya(true); setToca(+e.target.value); }}>{TOCAS.map((x, i) => <option key={x.quien} value={i}>{x.quien}</option>)}</select>
                        </label>
                    </p>
                    <p aria-live="polite" className="sb-cuenta bajada">{cuantas
                        ? <><b>Apuntado.</b> A quien lo ha colgado le llega tu ficha: tus vídeos, lo que tocas y tu precio. Y ya habláis entre vosotros.</>
                        : 'Un bar, una boda, un grupo que se ha quedado sin nadie. Arranca una tira y les llega tu ficha.'}</p>
                    <div className="sb-botones">
                        <a href="/register" className="boton boton-amarillo">Crear mi ficha</a>
                        <a href="/muro/bolo" className="py-2 font-semibold underline decoration-2 underline-offset-[5px]">Ver los bolos</a>
                    </div>
                </div>
                <span ref={foto} aria-hidden className="sb-foto">
                    <Polaroid key={yo.quien} figura={yo.figura} medida={yo.medida} nombre="Tú" linea={yo.quien} className="sb-tu" />
                    <img src="/images/muro/celo-crema.webp" width={300} height={99} alt="" className="sb-celo" />
                    {arrancadas.slice(-3).map((i, k, a) => <span key={i} className="sb-mini" style={{ '--giro': `${GIROS[(cuantas - a.length + k) % GIROS.length]}deg`, '--k': k } as CSSProperties}><Escrita t={TIRAS[i]} /></span>)}
                    <span className="sb-apuntado">{cuantas ? cuantas === 1 ? '¡apuntado!' : `¡${cuantas} bolos!` : '¿y tú?'}</span>
                </span>
                <span aria-hidden className={`sb-pista ${cuantas ? 'opacity-0' : ''}`}>arranca una <svg viewBox="0 0 60 44"><path d="M4 6C28 2 48 12 47 38M47 38 38 27M47 38l8-12" /></svg></span>
            </div>
            <ul className="sb-tiras">
                {TIRAS.map((t, i) => (
                    <li key={i} className="sb-hueco">
                        {!arrancadas.includes(i) && (
                            <button type="button" className="sb-tira" aria-label={`Apuntarme: ${t.dia} ${t.hora}, ${t.que}, ${t.donde}, ${t.paga}`}
                                onPointerDown={e => coge(e, i)} onPointerMove={lleva} onPointerUp={suelta} onPointerCancel={suelta}
                                onClick={e => { if (!e.currentTarget.dataset.llevada) vuela(e.currentTarget, i); }}>
                                <span className="sb-tira-papel"><Escrita t={t} /></span>
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            <p className="sb-ejemplo">Bolos de ejemplo.</p>
        </section>
    );
}

const GIROS = [-7, 5, -2];
