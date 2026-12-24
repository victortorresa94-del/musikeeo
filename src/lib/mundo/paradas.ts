// Las paradas de la carretera. Cada una es un sitio donde hace falta algo del directo.

export type TipoParada = 'boda' | 'bar' | 'local' | 'tienda' | 'estudio' | 'plaza' | 'libre';

/** Cuánto ocupa cada una (en u) y lo que mide su imagen */
export const ANCHO_PARADA: Record<TipoParada, { w: number; m: [number, number] }> = {
    boda: { w: 470, m: [1000, 629] },
    bar: { w: 420, m: [1000, 647] },
    local: { w: 384, m: [1000, 773] },
    tienda: { w: 372, m: [1000, 781] },
    estudio: { w: 414, m: [1000, 713] },
    plaza: { w: 456, m: [1000, 686] },
    libre: { w: 500, m: [1100, 606] },
};
