// El cartel de la portada: «Busco … en … para …». Lo que se elige aquí llega puesto a /publicar.
// Es lo que el directo necesita, no solo bandas: cada cosa trae para qué suele hacer falta.
import { faltaDe } from '../../config/faltas';

export interface Quien {
    texto: string;
    /** Lo que se imprime en el cartel */
    corto: string;
    figura: string;
    medida: [number, number];
    /** Lo alta que sale la figura: una correa no mide como una persona */
    talla?: number;
    para: string[];
    /** Su sitio en el muro (config/faltas) */
    falta: string;
    /** Le falta a un grupo, no a una fiesta: se cuelga como «se busca» */
    grupo?: boolean;
}

export const QUIEN: Quien[] = [
    { texto: 'una banda de rumba', corto: 'Banda de rumba', figura: 'banda', medida: [877, 860], falta: 'banda', para: ['mi boda', 'la fiesta mayor', 'la cena de empresa', 'mi cumple'] },
    { texto: 'un bajista', corto: 'Un bajista', figura: 'bajista', medida: [504, 860], falta: 'bajista', grupo: true, para: ['mi grupo', 'grabar un disco', 'una gira'] },
    { texto: 'un bolo', corto: 'Un bolo', figura: 'guitarrista', medida: [515, 860], falta: 'bolo', para: ['mi trío', 'mi grupo', 'este finde'] },
    { texto: 'un técnico', corto: 'Un técnico', figura: 'tecnico', medida: [518, 840], falta: 'tecnico', para: ['mi bolo', 'mi sala', 'la fiesta mayor'] },
    { texto: 'un DJ', corto: 'DJ', figura: 'dj', medida: [525, 860], falta: 'dj', para: ['mi cumple', 'mi boda', 'mi bar'] },
    { texto: 'un estudio', corto: 'Un estudio', figura: 'micro', medida: [270, 580], talla: 0.86, falta: 'estudio', grupo: true, para: ['grabar un disco', 'ensayar'] },
    { texto: 'una correa', corto: 'Una correa', figura: 'correa', medida: [482, 440], talla: 0.62, falta: 'alquiler', grupo: true, para: ['esta noche'] },
    { texto: 'guitarra y cajón', corto: 'Guitarra y cajón', figura: 'rumbero', medida: [570, 860], falta: 'guitarrista', para: ['el vermut', 'mi bar', 'la ceremonia'] },
    { texto: 'un violín', corto: 'Un violín', figura: 'violinista', medida: [450, 860], falta: 'violinista', para: ['la ceremonia', 'grabar un disco'] },
];

export const PUEBLO = 'mi pueblo';
export const DONDE = ['Sitges', 'Barcelona', 'Girona', 'Tarragona', 'Madrid', 'Valencia', 'Zaragoza', 'Sevilla', PUEBLO];

const sitio = (donde: string): Record<string, string> => (donde === PUEBLO ? {} : { donde });

/** Los que ya están en el muro, con el sitio puesto */
export const verEnElMuro = (q: Quien, donde: string) => { const p = new URLSearchParams(sitio(donde)).toString(); return `/muro/${q.falta}${p ? `?${p}` : ''}`; };

/** /publicar con la frase ya puesta: qué falta, para qué, dónde y qué día */
export function enlaceColgar({ falta, pide, motivo, donde, dia, grupo }: { falta: string; pide?: string; motivo?: string; donde?: string; dia?: string; grupo?: boolean }): string {
    const p = { ...(grupo ? { para: 'grupo' } : {}), falta, ...(pide ? { pide } : {}), ...(motivo ? { motivo } : {}), ...(donde ? sitio(donde) : {}), ...(dia ? { dia } : {}), color: 'amarillo' };
    return `/publicar?${new URLSearchParams(p)}`;
}

export interface Accion { texto: string; destino: string }
/** Lo principal y lo otro. Quien busca un bolo no cuelga un cartel: mira los que hay y deja su ficha */
export function acciones(q: Quien, donde: string, para: string): [Accion, Accion] {
    if (q.falta === 'bolo') return [{ texto: 'Ver los bolos', destino: verEnElMuro(q, donde) }, { texto: 'Crear mi ficha', destino: '/register' }];
    return [{ texto: 'Colgar mi cartel', destino: enlaceColgar({ falta: q.falta, pide: q.texto, motivo: para, donde, grupo: q.grupo }) }, { texto: faltaDe(q.falta)?.tipo === 'gente' && q.falta !== 'estudio' ? 'Ver quién puede' : 'Ver lo que hay', destino: verEnElMuro(q, donde) }];
}
