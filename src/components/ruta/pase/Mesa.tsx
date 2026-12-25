import { useEffect, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { colocar, papelDe, type Colocado } from '../../../lib/escenario';
import type { Puesto } from '../../../types/cancionero';

const RECORRIDO = 84, SEGMENTOS = 9;

/** La mesa: un canal por persona. Cuando llega, se le sube el fader; a quien falta, se le busca */
export function Mesa({ id, puestos, alCambiar }: { id: string; puestos: Puesto[]; alCambiar: (p: Puesto[]) => void }) {
    const vienen = puestos.filter(p => p.estado === 'listo'), aqui = vienen.filter(p => p.aqui).length, sitios = colocar(puestos);
    return (
        <section aria-label="Quién ha llegado" className="mt-14 md:mt-20">
            <h2 className="flex items-baseline justify-between gap-4 text-[22px] md:text-[28px] font-bold leading-tight tracking-[-0.025em] text-foreground">
                {aqui === vienen.length && aqui === puestos.length ? 'Estáis todos' : '¿Quién ha llegado?'}
                <span className="text-[17px] font-medium tracking-normal text-muted-foreground tabular-nums">{aqui} de {puestos.length}</span>
            </h2>
            <div className="mesa mt-4 md:mt-6" style={{ '--canales': puestos.length } as CSSProperties}>
                <ul>
                    {puestos.map((p, i) => (
                        <li key={i}>
                            {p.estado === 'listo'
                                ? <Canal p={p} c={sitios[i]} n={i} alMover={si => alCambiar(puestos.map((q, k) => k === i ? { ...q, aqui: si } : q))} />
                                : <Mudo p={p} c={sitios[i]} a={`/ruta/${id}?puesto=${i}`} />}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

const Cara = ({ c, duda }: { c: Colocado; duda?: boolean }) =>
    <span aria-hidden className={`canal-cara ${duda ? 'es-duda' : ''}`}><img src={`/images/figuras/m/${c.figura}.webp`} width={c.medida[0]} height={c.medida[1]} alt="" loading="lazy" decoding="async" draggable={false} /></span>;

function Canal({ p, c, n, alMover }: { p: Puesto; c: Colocado; n: number; alMover: (aqui: boolean) => void }) {
    const papel = papelDe(p.papel), quieto = useReducedMotion(), aqui = !!p.aqui;
    const y = useMotionValue(aqui ? 0 : RECORRIDO), arrastrado = useRef(false);
    const lleva = (si: boolean) => animate(y, si ? 0 : RECORRIDO, quieto ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 30 });
    useEffect(() => { const c = animate(y, aqui ? 0 : RECORRIDO, quieto ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 30 }); return () => c.stop(); }, [aqui, y, quieto]);
    return (
        <button type="button" role="switch" aria-checked={aqui} aria-label={`${p.nombre ? `${p.nombre}, ` : ''}${papel.nombre}: ha llegado`} className={`canal ${aqui ? 'esta-aqui' : ''}`}
            onClick={() => { if (arrastrado.current) { arrastrado.current = false; return; } navigator.vibrate?.(8); alMover(!aqui); }}>
            <Cara c={c} />
            <span className="canal-nombre">{p.nombre?.split(' ')[0] || papel.nombre}</span>
            <span aria-hidden className="canal-luces" style={{ '--n': n } as CSSProperties}>{[0, 1].map(c => <span key={c}>{Array.from({ length: SEGMENTOS }, (_, s) => <i key={s} style={{ '--s': s } as CSSProperties} />)}</span>)}</span>
            <span aria-hidden className="canal-carril">
                <motion.span className="canal-fader" style={{ y }} drag="y" dragConstraints={{ top: 0, bottom: RECORRIDO }} dragElastic={0.04} dragMomentum={false}
                    onDragStart={() => { arrastrado.current = true; }}
                    onDragEnd={() => { const sube = y.get() < RECORRIDO / 2; window.setTimeout(() => { arrastrado.current = false; }, 60); if (sube !== aqui) { navigator.vibrate?.(8); alMover(sube); } else void lleva(aqui); }} />
            </span>
            <span className="canal-cinta">{papel.nombre === 'DJ' ? 'DJ' : papel.nombre.toLowerCase()}</span>
        </button>
    );
}

/** Un canal sin nadie: la luz roja y a buscarlo */
function Mudo({ p, c, a }: { p: Puesto; c: Colocado; a: string }) {
    const papel = papelDe(p.papel), preguntado = p.estado === 'preguntado';
    return (
        <div className="canal es-mudo">
            <Cara c={c} duda />
            <span className="canal-nombre">{preguntado ? '¿Viene?' : 'Falta'}</span>
            <span aria-hidden className="canal-rojo" />
            <span className="canal-carril"><Link to={a} aria-label={`${preguntado ? 'Ver a quién has preguntado para' : 'Buscar'} ${papel.nombre}`} className="pulsable canal-buscar">{preguntado ? 'Mirar' : 'Buscar'}</Link></span>
            <span className="canal-cinta">{papel.nombre === 'DJ' ? 'DJ' : papel.nombre.toLowerCase()}</span>
        </div>
    );
}
