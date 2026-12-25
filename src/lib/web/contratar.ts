// La portada de quien contrata: «¿Qué suena en tu boda?». Qué se celebra (y dónde pasa) y qué música:
// cada una con los que se suben al escenario. Lo elegido llega escrito a /publicar.
import { aDonde } from '../../config/faltas';
import type { TipoParada } from '../mundo/paradas';
import type { Papel, Puesto } from '../../types/cancionero';
import { enlacePublicar } from './busco';
import type { Color } from './platos';

export interface Ocasion { id: string; texto: string; motivo: string; sitio: TipoParada; medida: [number, number]; noche?: boolean }
export const OCASIONES: Ocasion[] = [
    { id: 'boda', texto: 'tu boda', motivo: 'mi boda', sitio: 'boda', medida: [1000, 629] },
    { id: 'bar', texto: 'tu bar', motivo: 'mi bar', sitio: 'bar', medida: [1000, 647] },
    { id: 'fiesta', texto: 'la fiesta mayor', motivo: 'la fiesta mayor', sitio: 'plaza', medida: [1000, 686], noche: true },
    { id: 'empresa', texto: 'la cena de empresa', motivo: 'la cena de empresa', sitio: 'boda', medida: [1000, 629], noche: true },
    { id: 'cumple', texto: 'tu cumple', motivo: 'mi cumple', sitio: 'bar', medida: [1000, 647], noche: true },
];

export interface Musica {
    id: string;
    nombre: string;
    /** Como se pide: «una banda de rumba» */
    pide: string;
    /** Su sitio en la app (config/faltas) y, si hace falta, qué más buscar */
    falta: string;
    q?: string;
    figura: string;
    medida: [number, number];
    color: Color;
    puestos: Puesto[];
}
/** Quien toca. La letra decide cuál de sus figuras sale (lib/carteles, cualToca) */
const toca = (...papeles: (Papel | [Papel, string])[]): Puesto[] => papeles.map(p => typeof p === 'string' ? { papel: p, estado: 'listo' } : { papel: p[0], uid: p[1], estado: 'listo' });

export const MUSICAS: Musica[] = [
    { id: 'rumba', nombre: 'Rumba', pide: 'una banda de rumba', falta: 'banda', q: 'rumba', figura: 'rumbero', medida: [570, 860], color: 'mantequilla', puestos: toca('voz', ['guitarra', 'r'], 'percusion', ['bajo', 'w'], ['guitarra', 'w']) },
    { id: 'versiones', nombre: 'Versiones', pide: 'una banda de versiones', falta: 'banda', q: 'versiones', figura: 'guitarrista', medida: [515, 860], color: 'melocoton', puestos: toca(['voz', 'r'], ['guitarra', 't'], ['bajo', 'r'], ['bateria', 'r'], 'teclas') },
    { id: 'jazz', nombre: 'Jazz', pide: 'un cuarteto de jazz', falta: 'banda', q: 'jazz', figura: 'saxofonista', medida: [340, 860], color: 'lavanda', puestos: toca('teclas', ['bajo', 't'], ['bateria', 'w'], 'saxo') },
    { id: 'dj', nombre: 'DJ', pide: 'un DJ', falta: 'dj', figura: 'dj', medida: [525, 860], color: 'cielo', puestos: toca('dj') },
    { id: 'violin', nombre: 'Violín y piano', pide: 'violín y piano', falta: 'violinista', figura: 'violinista', medida: [450, 860], color: 'rosa', puestos: toca('violin', 'teclas') },
    { id: 'acustico', nombre: 'Voz y guitarra', pide: 'voz y guitarra', falta: 'cantante', figura: 'cantante', medida: [414, 860], color: 'menta', puestos: toca('voz', ['guitarra', 'r']) },
];

export const publicarFecha = (o: Ocasion, m: Musica) => enlacePublicar({ falta: m.falta, pide: m.pide, motivo: o.motivo });
export const verQuienToca = (m: Musica) => aDonde({ falta: m.falta, q: m.q });
