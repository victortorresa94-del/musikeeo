import type { CSSProperties, ReactNode } from 'react';
import './piezas.css';

// Las piezas de la app que enseñan las páginas de cada perfil: una persona, unas filas y los tres pasos.
// Son dibujos (la gente de verdad sale en la app) y cada página dice que son de ejemplo

interface DeQuien { figura: string; medida: [number, number]; fondo?: string }

/** Una persona, como en la app: su foto, su nombre y lo que pide */
export function Tarjeta({ figura, medida, fondo = 'mantequilla', nombre, linea, precio, className = '', style }: DeQuien & { nombre: string; linea?: string; precio?: string; className?: string; style?: CSSProperties }) {
    return (
        <span className={`tarjeta ${className}`} style={style}>
            <span className={`tarjeta-foto fondo-${fondo}`}><img src={`/images/figuras/${figura}.webp`} width={medida[0]} height={medida[1]} alt="" loading="lazy" draggable={false} />{precio && <b>{precio}</b>}</span>
            <span className="tarjeta-pie"><b>{nombre}</b>{linea && <small>{linea}</small>}</span>
        </span>
    );
}

/** Una cara redonda */
export const Cara = ({ figura, medida, fondo = 'mantequilla', className = '' }: DeQuien & { className?: string }) => (
    <span className={`cara-redonda fondo-${fondo} ${className}`}><img src={`/images/figuras/m/${figura}.webp`} width={medida[0]} height={medida[1]} alt="" loading="lazy" draggable={false} /></span>
);

/** Filas de «qué: cómo», como el trato de la app */
export function Filas({ filas, className = '', children }: { filas: [string, ReactNode][]; className?: string; children?: ReactNode }) {
    return (
        <span className={`filas ${className}`}>
            {children}
            {filas.map(([k, v]) => <span key={k} className="filas-una"><small>{k}</small><span>{v}</span></span>)}
        </span>
    );
}

export interface Paso { pieza: ReactNode; titulo: string; texto: string; fondo: string }

/** Cómo va, en tres pasos, con la pieza de la app que sale en cada uno */
export function Pasos({ titulo, pasos, nota }: { titulo: ReactNode; pasos: [Paso, Paso, Paso]; nota?: string }) {
    return (
        <section aria-labelledby="t-pasos" className="py-20 md:py-28">
            <div className="ancho">
                <h2 id="t-pasos" data-entra className="titular titular-2">{titulo}</h2>
                <ol className="pasos">
                    {pasos.map((p, i) => (
                        <li key={p.titulo} data-entra style={{ '--orden': i } as CSSProperties} className={`paso fondo-${p.fondo}`}>
                            <span aria-hidden className="paso-pieza">{p.pieza}</span>
                            <span className="paso-texto"><span className="titular titular-3 block">{p.titulo}</span><span className="mt-2 block text-[17px] leading-snug [text-wrap:pretty]">{p.texto}</span></span>
                        </li>
                    ))}
                </ol>
                {nota && <p className="mt-6 text-[14px] text-tinta-suave">{nota}</p>}
            </div>
        </section>
    );
}
