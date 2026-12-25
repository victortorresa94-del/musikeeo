import { aDonde } from '../../config/faltas';
import type { TipoParada } from '../mundo/paradas';

// La ruta de la portada: seis paradas, y en cada una se consigue una cosa. Juntas dicen lo que es
// Musikeeo: no solo contratar una banda, sino todo lo que el directo necesita.

export interface ParadaRuta {
    id: string;
    tipo: TipoParada;
    /** «Consigue … para …» */
    que: string;
    para: string;
    /** El nombre en la barra de paradas */
    corto: string;
    destino: string;
    /** Quien aparece al llegar: recorte, medidas, y dónde se planta (en % de la parada) */
    figura: { n: string; m: [number, number]; x: number; y: number; alto: number };
}

export const RUTA_WEB: ParadaRuta[] = [
    { id: 'boda', tipo: 'boda', que: 'banda', para: 'tu boda', corto: 'Banda', destino: aDonde({ falta: 'banda' }), figura: { n: 'banda', m: [877, 860], x: 47, y: 21, alto: 47 } },
    { id: 'bar', tipo: 'bar', que: 'bolo', para: 'el viernes', corto: 'Bolo', destino: aDonde({ falta: 'bolo' }), figura: { n: 'rumbero', m: [570, 860], x: 50, y: 14, alto: 47 } },
    { id: 'local', tipo: 'local', que: 'bajista', para: 'tu grupo', corto: 'Bajista', destino: aDonde({ falta: 'bajista' }), figura: { n: 'bajista', m: [504, 860], x: 50, y: 13, alto: 47 } },
    { id: 'tienda', tipo: 'tienda', que: 'ampli', para: 'esta noche', corto: 'Equipo', destino: aDonde({ falta: 'altavoces' }), figura: { n: 'altavoz', m: [336, 640], x: 57, y: 10, alto: 38 } },
    { id: 'estudio', tipo: 'estudio', que: 'estudio', para: 'tu disco', corto: 'Estudio', destino: aDonde({ falta: 'estudio' }), figura: { n: 'cantante', m: [414, 860], x: 73, y: 12, alto: 50 } },
    { id: 'plaza', tipo: 'plaza', que: 'sonido', para: 'la plaza', corto: 'Sonido', destino: aDonde({ falta: 'tecnico' }), figura: { n: 'tecnico', m: [518, 840], x: 41, y: 12, alto: 42 } },
];

/** Lo mismo, dicho de una vez: es lo que leen Google y un lector de pantalla */
export const TITULAR_RUTA = 'Consigue banda, bolo, bajista, equipo, estudio o sonido para tu directo';
