import type { ReactNode } from 'react';
import { rasgado } from '../../lib/web/rasgado';

/** Un trozo de papel blanco rasgado, con su sombra. El texto va encima y puede cambiar sin repintar el papel */
const TIRAS = [3, 17, 29, 41].map(s => rasgado(s, { arriba: 7, abajo: 8, izquierda: 9, derecha: 11 }, { ancho: 30, alto: 7 }));

export function PapelRasgado({ forma = 0, className = '' }: { forma?: number; className?: string }) {
    return (
        <span aria-hidden className={`papel-rasgado absolute inset-0 -z-10 ${className}`}>
            <span className="absolute inset-0 bg-[#fdfcf9]" style={{ clipPath: TIRAS[forma % TIRAS.length] }} />
        </span>
    );
}

const FIBRA = rasgado(8, { derecha: 26, abajo: 16 }, { ancho: 60, alto: 46 }), TINTA = rasgado(8, { derecha: 34, abajo: 24 }, { ancho: 60, alto: 46 });

/** La hoja amarilla pegada en la pared: la fibra blanca asoma por donde se rasgó */
export function HojaAmarilla({ className = '' }: { className?: string }) {
    return (
        <span aria-hidden className={`hoja-pegada absolute ${className}`}>
            <span className="absolute inset-0 bg-[#fbf7ea]" style={{ clipPath: FIBRA }} />
            <img src="/images/web/papel-amarillo.webp" alt="" loading="lazy" width={1600} height={905} className="absolute inset-0 h-full w-full bg-amarillo object-cover" style={{ clipPath: TINTA }} />
        </span>
    );
}

const CORTES = [rasgado(5, { abajo: 22 }, { ancho: 70 }), rasgado(12, { arriba: 22 }, { ancho: 70 })];

/** Donde el papel de la página se rompe y deja ver lo de detrás */
export function Desgarro({ lado, className = '' }: { lado: 'arriba' | 'abajo'; className?: string }) {
    const i = lado === 'arriba' ? 0 : 1;
    return (
        <span aria-hidden className={`desgarro pointer-events-none absolute inset-x-0 z-20 h-8 ${lado === 'arriba' ? '-top-px' : '-bottom-px'} ${className}`}>
            <span className="absolute inset-0 bg-papel" style={{ clipPath: CORTES[i] }} />
        </span>
    );
}

/** Un cartel de calle: papel amarillo, tinta negra y la figura impresa. La letra se ajusta al ancho */
export function CartelImpreso({ arriba, titulo, figura, abajo, className = '', children }: { arriba: string; titulo: string; figura?: string; abajo: string[]; className?: string; children?: ReactNode }) {
    // Anton en mayúsculas mide media letra de ancho por cada una de alto: el tamaño sale de lo larga que es la línea
    const talla = (t: string, max: number) => ({ fontSize: `${Math.min(max, 174 / Math.max(4, t.length)).toFixed(1)}cqw` });
    const lineas = titulo.length > 12 && titulo.includes(' ') ? parte(titulo) : [titulo];
    return (
        <div className={`cartel relative flex flex-col items-center overflow-hidden bg-amarillo text-center font-cartel uppercase leading-[1.02] ${className}`}>
            <img src="/images/web/papel-amarillo.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="tinta relative flex h-full w-full flex-col items-center whitespace-nowrap px-[5cqw] pb-[4cqw] pt-[7cqw]">
                <p className="text-[8.5cqw] tracking-[0.06em]">{arriba}</p>
                {lineas.map(l => <p key={l} style={talla(l, 31)}>{l}</p>)}
                {abajo.map(l => <p key={l} className="mt-[1.6cqw]" style={talla(l, 11)}>{l}</p>)}
                {figura && <img src={`/images/figuras/${figura}.webp`} alt="" loading="lazy" className="impresa mt-[4cqw] min-h-0 w-full flex-1 object-contain object-bottom" />}
                {children}
            </div>
        </div>
    );
}

/** «Banda de rumba» en dos líneas parecidas */
function parte(t: string): string[] {
    const p = t.split(' ');
    let mejor = [t], menos = Infinity;
    for (let i = 1; i < p.length; i++) {
        const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), d = Math.abs(a.length - b.length);
        if (d < menos) { menos = d; mejor = [a, b]; }
    }
    return mejor;
}
