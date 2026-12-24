// Lo que pasa por la cinta de la portada: cada plato es una cosa que de verdad se pide en Musikeeo,
// con su sitio en Explorar. La leen el 3D, el titular («Pide un DJ…»), la comanda y la lista sin 3D.

export type Color = 'mantequilla' | 'cielo' | 'menta' | 'lavanda' | 'melocoton' | 'rosa';

export interface Plato {
    id: string;
    /** «Pide …» en el titular */
    pide: string;
    /** Lo que pone la etiqueta y la línea de la comanda */
    nombre: string;
    destino: string;
    figura: string;
    /** Ancho y alto del recorte, en píxeles */
    medida: [number, number];
    /** Alto de la figura sobre el plato (un plato mide 1,9 de lado a lado) */
    alto: number;
    /** Cuánto se adelanta hacia el borde (los grupos, más: así caben los de atrás) */
    delante?: number;
    color: Color;
}

const f = (n: string) => `/images/figuras/${n}.webp`;

export const PLATOS: Plato[] = [
    { id: 'banda', pide: 'una banda', nombre: 'Banda para tu boda', destino: '/explorar/bandas', figura: f('banda'), medida: [877, 860], alto: 1.72, delante: 0.42, color: 'cielo' },
    { id: 'voz', pide: 'una voz', nombre: 'Voz para el cóctel', destino: '/explorar/musicos', figura: f('cantante'), medida: [414, 860], alto: 2.05, color: 'menta' },
    { id: 'dj', pide: 'un DJ', nombre: 'DJ hasta que cierre', destino: '/explorar/djs', figura: f('dj'), medida: [525, 860], alto: 2.0, color: 'mantequilla' },
    { id: 'violin', pide: 'un violín', nombre: 'Violín para la ceremonia', destino: '/explorar/musicos', figura: f('violinista'), medida: [450, 860], alto: 2.05, color: 'lavanda' },
    { id: 'tecnico', pide: 'un técnico', nombre: 'Técnico para esta noche', destino: '/explorar/tecnicos', figura: f('tecnico'), medida: [518, 840], alto: 1.95, color: 'melocoton' },
    { id: 'guitarra', pide: 'una guitarra', nombre: 'Guitarra de segunda mano', destino: '/explorar/guitarras', figura: f('guitarra'), medida: [299, 660], alto: 1.75, color: 'cielo' },
    { id: 'altavoz', pide: 'un altavoz', nombre: 'Altavoces de alquiler', destino: '/explorar/altavoces', figura: f('altavoz'), medida: [336, 640], alto: 1.75, color: 'rosa' },
    { id: 'rumba', pide: 'una rumba', nombre: 'Rumba para el vermut', destino: '/explorar/musicos', figura: f('rumbero'), medida: [570, 860], alto: 1.9, color: 'mantequilla' },
    { id: 'mesa', pide: 'una mesa', nombre: 'Mesa de mezclas', destino: '/explorar/altavoces', figura: f('mesa'), medida: [515, 440], alto: 1.15, color: 'menta' },
    { id: 'piano', pide: 'un piano', nombre: 'Piano para el hotel', destino: '/explorar/teclados', figura: f('piano'), medida: [739, 520], alto: 1.25, color: 'lavanda' },
    { id: 'bateria', pide: 'una batería', nombre: 'Batería completa', destino: '/explorar/bateria', figura: f('bateria'), medida: [669, 580], alto: 1.5, color: 'melocoton' },
    { id: 'cable', pide: 'un cable', nombre: 'Un cable, para ya', destino: '/explorar/alquiler', figura: f('cable'), medida: [455, 520], alto: 1.2, color: 'cielo' },
    { id: 'micro', pide: 'un micro', nombre: 'Un micro prestado', destino: '/explorar/altavoces', figura: f('micro'), medida: [270, 580], alto: 1.5, color: 'rosa' },
    { id: 'correa', pide: 'una correa', nombre: 'Una correa a las 21:30', destino: '/explorar/alquiler', figura: f('correa'), medida: [482, 440], alto: 1.1, color: 'mantequilla' },
];
