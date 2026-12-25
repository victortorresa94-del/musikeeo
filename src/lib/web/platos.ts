// Lo que pasa por la cinta: cada plato es una cosa que de verdad se pide en Musikeeo, con su sitio en la
// app. Lo leen el 3D, el titular («Pide un DJ…»), la comanda y la lista sin 3D. En el PC caben 17 y en
// el móvil 12: los doce primeros tienen que contarlo todo (gente, bolos, salas, técnica y equipo).
import { aDonde } from '../../config/faltas';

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
    { id: 'bajista', pide: 'un bajista', nombre: 'Bajista para tu grupo', destino: aDonde({ falta: 'bajista' }), figura: f('bajista'), medida: [504, 860], alto: 2.0, color: 'cielo' },
    { id: 'dj', pide: 'un DJ', nombre: 'DJ hasta que cierre', destino: aDonde({ falta: 'dj' }), figura: f('dj'), medida: [525, 860], alto: 2.0, color: 'mantequilla' },
    { id: 'guitarra', pide: 'una guitarra', nombre: 'Guitarra de segunda mano', destino: aDonde({ falta: 'guitarra' }), figura: f('guitarra'), medida: [299, 660], alto: 1.75, color: 'rosa' },
    { id: 'bolo', pide: 'un bolo', nombre: 'Una boda que busca banda', destino: aDonde({ falta: 'bolo' }), figura: f('novios'), medida: [478, 785], alto: 1.95, color: 'menta' },
    { id: 'tecnico', pide: 'un técnico', nombre: 'Técnico para esta noche', destino: aDonde({ falta: 'tecnico' }), figura: f('tecnico'), medida: [518, 840], alto: 1.95, color: 'melocoton' },
    { id: 'violin', pide: 'un violín', nombre: 'Violín para la ceremonia', destino: aDonde({ falta: 'violinista' }), figura: f('violinista'), medida: [450, 860], alto: 2.05, color: 'lavanda' },
    { id: 'altavoz', pide: 'un altavoz', nombre: 'Altavoces de alquiler', destino: aDonde({ falta: 'altavoces' }), figura: f('altavoz'), medida: [336, 640], alto: 1.75, color: 'cielo' },
    { id: 'banda', pide: 'una banda', nombre: 'Banda para tu fiesta', destino: aDonde({ falta: 'banda' }), figura: f('banda'), medida: [877, 860], alto: 1.72, delante: 0.42, color: 'mantequilla' },
    { id: 'sala', pide: 'una sala', nombre: 'Sala para tu concierto', destino: aDonde({ falta: 'sala' }), figura: f('sala'), medida: [500, 776], alto: 1.9, delante: 0.3, color: 'rosa' },
    { id: 'correa', pide: 'una correa', nombre: 'Una correa a las 21:30', destino: aDonde({ falta: 'alquiler' }), figura: f('correa'), medida: [482, 440], alto: 1.1, color: 'menta' },
    { id: 'voz', pide: 'una voz', nombre: 'Voz para el cóctel', destino: aDonde({ falta: 'cantante' }), figura: f('cantante'), medida: [414, 860], alto: 2.05, color: 'melocoton' },
    { id: 'bateria', pide: 'una batería', nombre: 'Batería completa', destino: aDonde({ falta: 'bateria' }), figura: f('bateria'), medida: [669, 580], alto: 1.5, color: 'lavanda' },
    { id: 'trompeta', pide: 'una trompeta', nombre: 'Trompeta para grabar', destino: aDonde({ falta: 'trompetista' }), figura: f('trompetista'), medida: [458, 860], alto: 2.0, color: 'cielo' },
    { id: 'piano', pide: 'un piano', nombre: 'Piano para el hotel', destino: aDonde({ falta: 'teclado' }), figura: f('piano'), medida: [739, 520], alto: 1.25, color: 'mantequilla' },
    { id: 'rumba', pide: 'una rumba', nombre: 'Rumba para el vermut', destino: aDonde({ falta: 'banda', q: 'rumba' }), figura: f('rumbero'), medida: [570, 860], alto: 1.9, color: 'rosa' },
    { id: 'mesa', pide: 'una mesa', nombre: 'Mesa de mezclas', destino: aDonde({ falta: 'altavoces' }), figura: f('mesa'), medida: [515, 440], alto: 1.15, color: 'menta' },
    { id: 'cable', pide: 'un cable', nombre: 'Un cable, para ya', destino: aDonde({ falta: 'alquiler' }), figura: f('cable'), medida: [455, 520], alto: 1.2, color: 'lavanda' },
];
