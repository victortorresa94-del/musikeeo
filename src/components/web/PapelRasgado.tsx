import { rasgado } from '../../lib/rasgado';

const TIRAS = [3, 17, 29, 41].map(s => rasgado(s, { arriba: 7, abajo: 8, izquierda: 9, derecha: 11 }, { ancho: 30, alto: 7 }));

/** Un trozo de papel blanco rasgado, con su sombra. El texto va encima y puede cambiar sin repintar el papel */
export function PapelRasgado({ forma = 0 }: { forma?: number }) {
    return (
        <span aria-hidden className="papel-rasgado absolute inset-0 -z-10">
            <span className="absolute inset-0 bg-[#fdfcf9]" style={{ clipPath: TIRAS[forma % TIRAS.length] }} />
        </span>
    );
}
