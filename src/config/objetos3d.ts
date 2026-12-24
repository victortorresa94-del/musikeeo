// Los objetos 3D de la app (arcilla, sin fondo, en /public/images/3d). Una sola tabla para
// que Bolos, el detalle, Publicar y el Feed hablen el mismo idioma visual.
import type { Event } from '../types';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const OBJETO_3D = {
    boda: '/images/3d/boda.webp',
    microfono: '/images/3d/microfono.webp',
    tocadiscos: '/images/3d/tocadiscos.webp',
    guitarra: '/images/3d/guitarra.webp',
    calendario: '/images/3d/calendario.webp',
    moneda: '/images/3d/moneda.webp',
    altavoz: '/images/3d/altavoz.webp',
    mesa: '/images/3d/mesa.webp',
    escenario: '/images/3d/escenario.webp',
    banda: '/images/3d/banda.webp',
    cantante: '/images/3d/cantante.webp',
    dj: '/images/3d/dj.webp',
    violinista: '/images/3d/violinista.webp',
} as const;

export type Objeto3D = keyof typeof OBJETO_3D;

// Por orden: la primera regla que case decide. Se mira el tipo, las etiquetas y el título
const REGLAS: { objeto: Objeto3D; palabras: string[] }[] = [
    // Primero el instrumento: un «DJ para una boda» es un bolo de DJ
    { objeto: 'violinista', palabras: ['violin', 'cuerdas', 'clasica'] },
    { objeto: 'tocadiscos', palabras: ['dj', 'electronica', 'house', 'techno'] },
    { objeto: 'boda', palabras: ['boda', 'ceremonia', 'novios', 'social'] },
    { objeto: 'mesa', palabras: ['tecnico', 'foh', 'backline', 'luces'] },  // no «sonido»: «Sonido incluido» no es un bolo de técnico
    { objeto: 'microfono', palabras: ['cantante', 'voz', 'acustico', 'residencia', 'bar', 'jam'] },
    { objeto: 'escenario', palabras: ['festival', 'sala', 'concierto'] },
    { objeto: 'banda', palabras: ['banda', 'orquesta', 'grupo', 'versiones'] },
];

type Bolo = Pick<Event, 'type' | 'tags' | 'title'>;

/** Qué objeto representa un bolo; la guitarra si no se sabe */
function queObjeto(e: Bolo): Objeto3D {
    // Por palabras (que empiecen igual), no por trozos: «bar» no debe casar con «Barcelona»
    const palabras = norm([e.type, ...(e.tags || []), e.title].filter(Boolean).join(' ')).split(/[^a-z0-9ñ]+/);
    return REGLAS.find(x => x.palabras.some(p => palabras.some(w => w.startsWith(p))))?.objeto ?? 'guitarra';
}

/** El objeto 3D de un bolo */
export const objeto3dDeBolo = (e: Bolo): string => OBJETO_3D[queObjeto(e)];

// La escena de un bolo en grande (baldosa del feed, cabecera del bolo): objeto y color de fondo
export interface Escena { objeto: string; fondo: string; tinta: string }
const MANTEQUILLA = { fondo: 'bg-pastel-mantequilla', tinta: 'text-pastel-mantequilla-ink' };
const CIELO = { fondo: 'bg-pastel-cielo', tinta: 'text-pastel-cielo-ink' };
const MENTA = { fondo: 'bg-pastel-menta', tinta: 'text-pastel-menta-ink' };
const LAVANDA = { fondo: 'bg-pastel-lavanda', tinta: 'text-pastel-lavanda-ink' };
const MELOCOTON = { fondo: 'bg-pastel-melocoton', tinta: 'text-pastel-melocoton-ink' };
const ROSA = { fondo: 'bg-pastel-rosa', tinta: 'text-pastel-rosa-ink' };
const ESCENA: Record<Objeto3D, Escena> = {
    boda: { objeto: '/images/categorias/momento-boda-3d.webp', ...MANTEQUILLA },
    mesa: { objeto: '/images/categorias/momento-tecnico-hoy-3d.webp', ...CIELO },
    altavoz: { objeto: OBJETO_3D.altavoz, ...CIELO },
    tocadiscos: { objeto: OBJETO_3D.tocadiscos, ...CIELO },
    dj: { objeto: OBJETO_3D.dj, ...CIELO },
    violinista: { objeto: OBJETO_3D.violinista, ...LAVANDA },
    microfono: { objeto: OBJETO_3D.microfono, ...ROSA },
    cantante: { objeto: OBJETO_3D.cantante, ...ROSA },
    escenario: { objeto: OBJETO_3D.escenario, ...MELOCOTON },
    banda: { objeto: OBJETO_3D.banda, ...MENTA },
    guitarra: { objeto: OBJETO_3D.guitarra, ...MENTA },
    calendario: { objeto: OBJETO_3D.calendario, ...MELOCOTON },
    moneda: { objeto: OBJETO_3D.moneda, ...MANTEQUILLA },
};
export const escenaDeBolo = (e: Bolo): Escena => ESCENA[queObjeto(e)];

// En la cabecera de un bolo abierto, el reparto entero: quién toca y con qué (figura y alto)
const F = '/images/figuras/';
const REPARTO: Record<Objeto3D, [string, string][]> = {
    boda: [[ESCENA.boda.objeto, 'h-[74%]'], [`${F}novios.webp`, 'h-[88%]']],
    mesa: [[`${F}tecnico.webp`, 'h-[88%]'], [`${F}altavoz.webp`, 'h-[76%]']],
    altavoz: [[`${F}altavoz.webp`, 'h-[84%]'], [`${F}cable.webp`, 'h-[44%]']],
    tocadiscos: [[`${F}dj.webp`, 'h-[90%]'], [`${F}altavoz.webp`, 'h-[76%]']],
    dj: [[`${F}dj.webp`, 'h-[90%]'], [`${F}altavoz.webp`, 'h-[76%]']],
    violinista: [[`${F}violinista.webp`, 'h-[88%]'], [`${F}piano.webp`, 'h-[54%]']],
    microfono: [[`${F}cantante.webp`, 'h-[90%]'], [`${F}altavoz.webp`, 'h-[72%]']],
    cantante: [[`${F}cantante.webp`, 'h-[90%]'], [`${F}altavoz.webp`, 'h-[72%]']],
    escenario: [[OBJETO_3D.escenario, 'h-[94%]']],
    banda: [[`${F}banda.webp`, 'h-[88%]'], [`${F}altavoz.webp`, 'h-[70%]']],
    guitarra: [[`${F}rumbero.webp`, 'h-[82%]'], [`${F}micro.webp`, 'h-[56%]']],
    calendario: [[OBJETO_3D.calendario, 'h-[70%]']],
    moneda: [[OBJETO_3D.moneda, 'h-[64%]']],
};
export function repartoDeBolo(e: Bolo): [string, string][] {
    const o = queObjeto(e);
    // Un violín, un DJ o una voz para una boda: los novios también salen
    const deBoda = /\b(boda|ceremonia|novi)/.test(norm([e.type, ...(e.tags || []), e.title].join(' ')));
    return deBoda && o !== 'boda' ? [REPARTO[o][0], [`${F}novios.webp`, 'h-[84%]']] : REPARTO[o];
}
