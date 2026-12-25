import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import './tecnicos.css';
import { menosMovimiento } from '../../lib/web/calma';
import { CANALES } from '../../lib/web/tecnicos';
import { figuraLigera } from '../../lib/ligera';

const LUCES = 12, SUBIDO = 0.55;
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** «Vas de negro. Que se te vea.»: una mesa de mezclas. Subes el fader de lo que haces, se te enciende
 *  la luz encima y cae lo que alguien está buscando. Al abrir, los faders se comprueban solos, como
 *  los de motor de las mesas digitales */
export function QueSeTeVea() {
    const [sube, setSube] = useState(() => CANALES.map((_, i) => i === 0)), [ultimo, setUltimo] = useState(0);
    const lista = useRef<HTMLUListElement>(null), valor = useRef<number[]>(CANALES.map((_, i) => (i ? 0 : 1))), marcos = useRef<number[]>([]);
    const mano = useRef<{ i: number; y: number; desde: number; recorre: number; movido: boolean } | null>(null);

    const pon = useCallback((i: number, v: number) => {
        const x = Math.min(1, Math.max(0, v)), li = lista.current?.children[i] as HTMLElement | undefined;
        valor.current[i] = x;
        li?.style.setProperty('--v', x.toFixed(3));
        li?.querySelector('[role=slider]')?.setAttribute('aria-valuenow', String(Math.round(x * 100)));
    }, []);
    const cuenta = useCallback((i: number, si: boolean) => { setSube(s => (s[i] === si ? s : s.map((x, k) => (k === i ? si : x)))); if (si) setUltimo(i); }, []);
    /** Lleva el fader solo, como si tuviera motor */
    const lleva = useCallback((i: number, hasta: number, dura = 420, luego?: () => void) => {
        cancelAnimationFrame(marcos.current[i]);
        const de = valor.current[i], t0 = performance.now();
        if (menosMovimiento()) { pon(i, hasta); luego?.(); return; }
        const paso = (t: number) => {
            const p = Math.min(1, (t - t0) / dura);
            pon(i, de + (hasta - de) * suave(p));
            if (p < 1) marcos.current[i] = requestAnimationFrame(paso); else luego?.();
        };
        marcos.current[i] = requestAnimationFrame(paso);
    }, [pon]);

    // La cabecera, en letra clara (donde hay :has() ya sale así en el HTML: ver tecnicos.css)
    useEffect(() => { document.documentElement.classList.add('portada-noche'); return () => document.documentElement.classList.remove('portada-noche'); }, []);

    // La comprobación de arranque: suben todos en ola, bajan, y se queda el primero
    useEffect(() => {
        if (menosMovimiento()) return;
        const relojes = CANALES.map((_, i) => window.setTimeout(() => { if (!mano.current) lleva(i, 1, 380, () => lleva(i, 0, 460, i ? undefined : () => lleva(0, 1, 620))); }, 500 + i * 110)), rafs = marcos.current;
        return () => { relojes.forEach(clearTimeout); rafs.forEach(cancelAnimationFrame); };
    }, [lleva]);

    const coge = (e: PointerEvent<HTMLElement>, i: number) => {
        if (e.button) return;
        cancelAnimationFrame(marcos.current[i]);
        mano.current = { i, y: e.clientY, desde: valor.current[i], recorre: (e.currentTarget.offsetHeight || 150) * 0.62, movido: false };
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const mueve = (e: PointerEvent) => {
        const m = mano.current;
        if (!m) return;
        if (Math.abs(e.clientY - m.y) > 4) m.movido = true;
        if (m.movido) { pon(m.i, m.desde + (m.y - e.clientY) / m.recorre); cuenta(m.i, valor.current[m.i] > SUBIDO); }
    };
    const suelta = () => {
        const m = mano.current;
        mano.current = null;
        if (!m) return;
        // Un toque sin arrastrar lo sube o lo baja del todo
        if (!m.movido) { const arriba = m.desde <= SUBIDO; lleva(m.i, arriba ? 1 : 0); cuenta(m.i, arriba); navigator.vibrate?.(8); }
    };
    const tecla = (e: KeyboardEvent, i: number) => {
        const v = valor.current[i], a = { ArrowUp: v + 0.1, ArrowRight: v + 0.1, ArrowDown: v - 0.1, ArrowLeft: v - 0.1, PageUp: v + 0.3, PageDown: v - 0.3, Home: 0, End: 1, Enter: v > SUBIDO ? 0 : 1, ' ': v > SUBIDO ? 0 : 1 }[e.key];
        if (a === undefined) return;
        e.preventDefault();
        cancelAnimationFrame(marcos.current[i]);
        pon(i, a); cuenta(i, valor.current[i] > SUBIDO);
    };

    return (
        <section aria-labelledby="t-heroe" className="que-se-vea en-oscuro">
            <div className="ancho qv-texto">
                <h1 id="t-heroe" className="titular titular-heroe"><span className="qv-negro">Vas de negro.</span><br /> Que se te vea.</h1>
                <div className="qv-lado">
                    <p className="bajada bajada-heroe max-w-[24em]">Técnico, estudio, alquiler o tienda. Sube lo que haces y te encuentran cuando hace falta, cerca y sin comisión.</p>
                    <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 md:mt-7">
                        <a href="/register" className="boton boton-amarillo">Crear mi ficha</a>
                        <a href="/eventos" className="enlace py-2">Ver quién busca</a>
                    </div>
                </div>
            </div>
            <div className="qv-escena">
                <div aria-live="polite" className="qv-notas">
                    {CANALES.map((c, i) => <p key={c.id} aria-hidden={!sube[i]} className={`qv-nota ${sube[i] ? 'cae' : ''} ${ultimo === i ? 'es-ultima' : ''}`} style={{ '--i': i } as CSSProperties}><span>{sube[i] ? c.busca : ''}</span></p>)}
                </div>
                <span aria-hidden className="qv-barra" />
                <ul ref={lista} className="qv-canales">
                    {CANALES.map((c, i) => (
                        <li key={c.id} className={`qv-canal ${sube[i] ? 'arriba' : ''}`} style={{ '--v': i ? 0 : 1, '--n': i } as CSSProperties}>
                            <span aria-hidden className="qv-cosa">
                                <span className="qv-cono" /><span className="qv-foco" />
                                <img {...figuraLigera(c.figura)} width={c.medida[0]} height={c.medida[1]} alt="" style={{ height: `${c.alto * 100}%` }} draggable={false} />
                            </span>
                            <span className="qv-tira">
                                <span aria-hidden className="qv-vu">{[0, 1].map(k => <span key={k}>{Array.from({ length: LUCES }, (_, s) => <i key={s} style={{ '--s': s } as CSSProperties} />)}</span>)}</span>
                                <span role="slider" tabIndex={0} aria-label={c.cinta} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={i ? 0 : 100} aria-valuetext={sube[i] ? `Arriba. Alguien busca: ${c.busca}` : 'Abajo'}
                                    onPointerDown={e => coge(e, i)} onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={suelta} onKeyDown={e => tecla(e, i)} className="qv-carril"><span className="qv-fader" /></span>
                                <span aria-hidden className="qv-mudo">MUTE</span>
                                <span className="qv-cinta">{c.cinta}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
            <p className="qv-ejemplo">Sube los demás. Peticiones de ejemplo.</p>
        </section>
    );
}
