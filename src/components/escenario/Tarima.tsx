import type { CSSProperties } from 'react';
import { colocar, papelDe, TARIMA } from '../../lib/escenario';
import { figuraLigera, ligera } from '../../lib/ligera';
import type { Puesto } from '../../types/cancionero';

const pc = (n: number, de: number) => `${((n / de) * 100).toFixed(2)}%`;

/** El escenario visto de frente: en su sitio, quien ya está; donde falta alguien, un foco encendido
 *  y un papel que dice qué falta. Con `alTocar`, cada sitio es un botón. */
export function Tarima({ puestos, mini, alTocar, marcado, className = '' }: { puestos: Puesto[]; mini?: boolean; alTocar?: (i: number) => void; marcado?: number; className?: string }) {
    const [W, H] = TARIMA;
    return (
        <div className={`tarima ${mini ? 'es-mini' : ''} ${className}`}>
            <img {...(mini ? { src: '/images/mundo/tarima-m.webp' } : ligera('/images/mundo/tarima', 860, W, '62vw'))} width={mini ? 860 : W} height={mini ? 446 : H} alt="" decoding="async" className="tarima-madera" />
            {colocar(puestos).map(c => {
                const p = papelDe(c.puesto.papel), listo = c.puesto.estado === 'listo', nombre = c.puesto.nombre;
                const etiqueta = listo ? `${p.nombre}${nombre ? `, ${nombre}` : ''}` : c.puesto.estado === 'preguntado' ? `${p.nombre}: preguntado` : `Falta ${p.nombre.toLowerCase()}`;
                const sitio = { left: pc(c.x - c.ancho / 2, W), top: pc(c.y - c.alto, H), width: pc(c.ancho, W), height: pc(c.alto, H), zIndex: c.capa } as CSSProperties;
                const dentro = (
                    <>
                        {!listo && <Foco />}
                        {(listo || c.puesto.estado === 'preguntado') && (
                            <>
                                <i aria-hidden className="pies" />
                                <img {...(mini ? { src: `/images/figuras/m/${c.figura}.webp` } : figuraLigera(c.figura))} width={c.medida[0]} height={c.medida[1]} alt="" decoding="async" className={listo ? 'figura' : 'figura es-duda'} />
                            </>
                        )}
                        {!listo && <span aria-hidden className={`nota-falta ${c.y < 460 ? 'arriba' : ''}`}>{c.puesto.estado === 'preguntado' ? '¿Viene?' : `Falta ${p.nombre === 'DJ' ? 'DJ' : p.nombre.toLowerCase()}`}</span>}
                        {listo && nombre && !mini && <span aria-hidden className={`nombre-figura ${c.y < 460 ? 'arriba' : ''}`}>{nombre.split(' ')[0]}</span>}
                    </>
                );
                const clase = `en-tarima ${listo ? '' : 'falta'} ${marcado === c.i ? 'marcado' : ''}`;
                return alTocar
                    ? <button key={c.i} type="button" onClick={() => alTocar(c.i)} aria-pressed={marcado === c.i} aria-label={etiqueta} className={clase} style={sitio}>{dentro}</button>
                    : <span key={c.i} role="img" aria-label={etiqueta} className={clase} style={sitio}>{dentro}</span>;
            })}
        </div>
    );
}

/** La luz que cae donde falta alguien */
const Foco = () => (
    <svg aria-hidden viewBox="0 0 200 400" preserveAspectRatio="none" className="foco">
        <defs>
            <linearGradient id="foco-haz" x1="0" y1="0" x2="0" y2="1"><stop offset="0.12" stopColor="#FFE9A8" stopOpacity="0" /><stop offset="0.42" stopColor="#FFDF8A" stopOpacity="0.4" /><stop offset="1" stopColor="#FFD35C" stopOpacity="0.62" /></linearGradient>
            <radialGradient id="foco-suelo"><stop offset="0" stopColor="#FFF3C9" stopOpacity="0.95" /><stop offset="0.62" stopColor="#FFDC7C" stopOpacity="0.72" /><stop offset="1" stopColor="#FFC94A" stopOpacity="0" /></radialGradient>
        </defs>
        <path d="M92 0h16l84 372a92 24 0 0 1-184 0Z" fill="url(#foco-haz)" />
        <ellipse cx="100" cy="374" rx="98" ry="26" fill="url(#foco-suelo)" />
    </svg>
);
