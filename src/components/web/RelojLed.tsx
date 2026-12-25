/** Un reloj de siete segmentos, dibujado: los apagados también se ven, como en los de verdad */
const SEGMENTOS = ['M12 4h36l-6 7H18z', 'M50 6v40l-7-6V13z', 'M50 54v40l-7-7V60z', 'M12 96h36l-6-7H18z', 'M10 54v40l7-7V60z', 'M10 6v40l7-6V13z', 'M13 50l5-4h24l5 4-5 4H18z'];
const DIGITOS: Record<string, number[]> = {
    0: [0, 1, 2, 3, 4, 5], 1: [1, 2], 2: [0, 1, 6, 4, 3], 3: [0, 1, 6, 2, 3], 4: [5, 6, 1, 2], 5: [0, 5, 6, 2, 3], 6: [0, 5, 6, 4, 3, 2], 7: [0, 1, 2], 8: [0, 1, 2, 3, 4, 5, 6], 9: [6, 5, 0, 1, 2, 3],
};

const digito = (d: string, x: number) => (
    <g key={x} transform={`translate(${x} 0) skewX(-5)`}>
        {SEGMENTOS.map((t, i) => <path key={i} d={t} className={DIGITOS[d]?.includes(i) ? 'led' : 'led-apagado'} />)}
    </g>
);

/** Un número en el mismo visor, con los ceros de delante apagados */
export const CifrasLed = ({ cifra, digitos = 3 }: { cifra: number; digitos?: number }) => (
    <svg viewBox={`-6 -4 ${digitos * 60 + 6} 108`} aria-hidden className="reloj-led">{String(cifra).padStart(digitos).split('').map((d, i) => digito(d, 6 + i * 60))}</svg>
);

export function RelojLed({ hora, className = '' }: { hora: string; className?: string }) {
    const [h, m] = hora.split(':');
    return (
        <svg viewBox="-6 -4 276 108" aria-hidden className={`reloj-led ${className}`}>
            {digito(h[0], 6)}{digito(h[1], 66)}
            <g transform="skewX(-5)" className="led parpadea"><circle cx="135" cy="33" r="5.5" /><circle cx="135" cy="67" r="5.5" /></g>
            {digito(m[0], 150)}{digito(m[1], 210)}
        </svg>
    );
}
