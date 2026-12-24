import type { CSSProperties } from 'react';
import { cuelgaDe } from '../../lib/carteles';

/** Las otras fotos, pequeñas y pegadas debajo: tocar una la pone en grande */
export function Copias({ fotos, cual, de, alElegir }: { fotos: string[]; cual: number; /** De qué son, para quien no las ve */ de: string; alElegir: (i: number) => void }) {
    if (fotos.length < 2) return null;
    return (
        <div className="copias">
            {fotos.slice(0, 6).map((src, i) => (
                <button key={src} type="button" aria-pressed={i === cual} aria-label={`Foto ${i + 1} de ${de}`} onClick={() => alElegir(i)} className="colgado" style={cuelgaDe(src, 3.2) as CSSProperties}>
                    <span aria-hidden className="colgado-sombra" />
                    <span className="papel-foto"><span className="foto"><img src={src} alt="" loading="lazy" decoding="async" /></span></span>
                </button>
            ))}
        </div>
    );
}
