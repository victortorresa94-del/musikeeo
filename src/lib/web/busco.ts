// El final de la portada: «Busco … en … para …». Lo que se elige aquí llega puesto a /publicar.
// Es lo que el directo necesita, no solo bandas: cada cosa trae para qué suele hacer falta.
import { aDonde, faltaDe } from '../../config/faltas';

export interface Quien {
    texto: string;
    figura: string;
    medida: [number, number];
    /** Lo alta que sale la figura: una correa no mide como una persona */
    talla?: number;
    para: string[];
    /** Su sitio en la app (config/faltas) */
    falta: string;
    /** Le falta a un grupo, no a una fiesta: se publica como «se busca» */
    grupo?: boolean;
}

export const QUIEN: Quien[] = [
    { texto: 'una banda de rumba', figura: 'banda', medida: [877, 860], falta: 'banda', para: ['mi boda', 'la fiesta mayor', 'mi empresa', 'mi cumple'] },
    { texto: 'un bajista', figura: 'bajista', medida: [504, 860], falta: 'bajista', grupo: true, para: ['mi grupo', 'grabar un disco', 'una gira'] },
    { texto: 'un bolo', figura: 'guitarrista', medida: [515, 860], falta: 'bolo', para: ['mi trío', 'mi grupo', 'este finde'] },
    { texto: 'un técnico', figura: 'tecnico', medida: [518, 840], falta: 'tecnico', para: ['mi bolo', 'mi sala', 'la fiesta mayor'] },
    { texto: 'un DJ', figura: 'dj', medida: [525, 860], falta: 'dj', para: ['mi cumple', 'mi boda', 'mi bar'] },
    { texto: 'un estudio', figura: 'micro', medida: [270, 580], talla: 0.86, falta: 'estudio', grupo: true, para: ['grabar un disco', 'ensayar'] },
    { texto: 'una correa', figura: 'correa', medida: [482, 440], talla: 0.62, falta: 'alquiler', grupo: true, para: ['esta noche'] },
    { texto: 'guitarra y cajón', figura: 'rumbero', medida: [570, 860], falta: 'guitarrista', para: ['el vermut', 'mi bar', 'la ceremonia'] },
    { texto: 'un violín', figura: 'violinista', medida: [450, 860], falta: 'violinista', para: ['la ceremonia', 'grabar un disco'] },
];

export const PUEBLO = 'mi pueblo';
export const DONDE = ['Sitges', 'Barcelona', 'Girona', 'Tarragona', 'Madrid', 'Valencia', 'Zaragoza', 'Sevilla', PUEBLO];

const sitio = (donde?: string): { donde?: string } => (donde && donde !== PUEBLO ? { donde } : {});

/** /publicar con la frase ya puesta: qué falta, para qué, dónde y qué día */
export function enlacePublicar({ falta, pide, motivo, donde, dia, grupo }: { falta: string; pide?: string; motivo?: string; donde?: string; dia?: string; grupo?: boolean }): string {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ para: grupo ? 'grupo' : undefined, falta, pide, motivo, ...sitio(donde), dia })) if (v) p.set(k, v);
    return `/publicar?${p}`;
}

export interface Accion { texto: string; destino: string }
/** Lo principal y lo otro. Quien busca un bolo no publica: mira los que hay y deja su ficha */
export function acciones(q: Quien, donde: string, para: string): [Accion, Accion] {
    const ver = aDonde({ falta: q.falta, ...sitio(donde) });
    if (q.falta === 'bolo') return [{ texto: 'Ver los bolos', destino: ver }, { texto: 'Crear mi ficha', destino: '/register' }];
    return [
        { texto: 'Publicarlo', destino: enlacePublicar({ falta: q.falta, pide: q.texto, motivo: para, donde, grupo: q.grupo }) },
        { texto: faltaDe(q.falta)?.tipo === 'gente' && q.falta !== 'estudio' ? 'Ver quién puede' : 'Ver lo que hay', destino: ver },
    ];
}
