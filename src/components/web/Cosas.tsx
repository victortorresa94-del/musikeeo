import type { CSSProperties, ReactNode } from 'react';
import './cosas.css';

// Las cosas de papel que comparten las páginas de cada perfil: fotos con su nombre a mano, etiquetas
// de cartón, pinzas y sellos. Son las mismas que las del muro de la app (src/muro.css)

/** Una pinza de madera sujetando un papel en la cuerda */
export const Pinza = ({ className = '' }: { className?: string }) => (
    <svg viewBox="0 0 26 74" aria-hidden className={`pinza ${className}`}>
        <defs><linearGradient id="pinza" x1="0" x2="1"><stop offset="0" stopColor="#C99A5B" /><stop offset="0.35" stopColor="#E9C58D" /><stop offset="1" stopColor="#B98544" /></linearGradient></defs>
        <path d="M4 3.500Q13 0 22 3.500L23.500 66Q23.500 72 18.500 72H7.500Q2.500 72 2.500 66Z" fill="url(#pinza)" />
        <path d="M13 34V72" stroke="#8A5E2C" strokeWidth="1.6" />
        <path d="M1 25.500H25M1 29H25" stroke="#8E9196" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M1.500 24.700H24.500" stroke="#DADDE0" strokeWidth="1" strokeLinecap="round" />
    </svg>
);

/** Una foto en papel. En la web, siempre un dibujo: la gente de verdad sale en la app */
export function Polaroid({ figura, medida, nombre, linea, precio, className = '', style, children }: { figura: string; medida: [number, number]; nombre: string; linea?: string; precio?: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
    return (
        <span className={`polaroid ${className}`} style={style}>
            <span className="polaroid-foto"><img src={`/images/figuras/${figura}.webp`} width={medida[0]} height={medida[1]} alt="" loading="lazy" draggable={false} /></span>
            <span className="polaroid-pie"><b>{nombre}</b>{linea && <small>{linea}</small>}</span>
            {precio && <span className="carton"><b>{precio}</b></span>}
            {children}
        </span>
    );
}

export const Sello = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`sello-goma ${className}`}>{children}</span>;

/** Un papel arrugado con filas de «qué: cómo», como el trato de la app */
export function Ficha({ titulo, filas, className = '', children }: { titulo: string; filas: [string, ReactNode][]; className?: string; children?: ReactNode }) {
    return (
        <span className={`papelito ${className}`}>
            <span className="papelito-dentro">
                <span className="papelito-titulo">{titulo}</span>
                {filas.map(([k, v]) => <span key={k} className="papelito-fila"><small>{k}</small><span>{v}</span></span>)}
                {children}
            </span>
        </span>
    );
}

/** Un nombre rodeado a rotulador: dice que sí */
export const Rodeado = ({ children }: { children: ReactNode }) => (
    <span className="rodeado-nombre">{children}<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden><path d="M58 3.500C30 1.500 4 8 3 20.500 2 33 30 38.500 55 37 80 35.500 98 29 97 18.500 96 8 72 1.500 42 4.500" pathLength={1} /></svg></span>
);
