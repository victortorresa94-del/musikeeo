// Cómo se compone un cartel del muro: los renglones que mejor llenan el papel y su color. Sin
// React (scripts/muro/carteles.test.ts).
import type { Event } from '../types';
import { azar } from './rasgado';
import { norm, palabras, raiz } from '../components/bolos/tablon';

// Lo que ocupa cada letra de Anton en mayúsculas, en altos de letra (medido en el navegador)
const ANCHOS: Record<string, number> = Object.fromEntries(([
    [0.21, "'"], [0.23, 'I .!¡·'], [0.24, ',:'], [0.29, '()'], [0.31, '-'], [0.33, '1'], [0.36, '+'], [0.4, 'FLT'], [0.41, 'EZ/'],
    [0.45, 'Y'], [0.46, 'S'], [0.47, 'CJKPUV'], [0.48, 'BGRX'], [0.5, 'HN'], [0.52, '&€'], [0.58, '«»'], [0.71, 'W'], [0.75, 'M'],
] as [number, string][]).flatMap(([a, letras]) => [...letras].map(l => [l, a])));
export const anchoAnton = (t: string) => [...t.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')].reduce((s, l) => s + (ANCHOS[l] ?? 0.49), 0);

/** Todas las maneras de partir unas palabras en `n` renglones, sin cambiar el orden */
function* partes(p: string[], n: number): Generator<string[]> {
    if (n === 1) { yield [p.join(' ')]; return; }
    for (let i = 1; i <= p.length - n + 1; i++) for (const resto of partes(p.slice(i), n - 1)) yield [p.slice(0, i).join(' '), ...resto];
}

/** El titular en los renglones que dejan la letra más grande. `talla`, en % del ancho del cartel (cqw) */
export function enRenglones(titulo: string, { ancho = 85, alto = 74, max = 30, renglones = 5 } = {}): { lineas: string[]; talla: number } {
    const p = titulo.replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim().split(' ').slice(0, 12);
    let mejor = { lineas: [p.join(' ')], talla: 0, nota: 0 };
    for (let n = 1; n <= Math.min(renglones, p.length); n++) {
        for (const lineas of partes(p, n)) {
            const talla = Math.min(max, ancho / Math.max(...lineas.map(anchoAnton)), alto / (n * 1.09));
            // Un renglón que acaba en «de» o «en» queda colgando: solo si merece la pena
            const nota = talla * (1 - 0.07 * lineas.slice(0, -1).filter(l => /(^| )(de|del|en|la|el|los|las|para|y|un|una|con|al|a)$/i.test(l)).length);
            if (nota > mejor.nota + 0.05) mejor = { lineas, talla, nota };
        }
    }
    return { lineas: mejor.lineas, talla: +mejor.talla.toFixed(1) };
}

// ─── El papel ────────────────────────────────────────────────────────────────
export const PAPELES_COLOR = { amarillo: '#FFD60A', azul: '#5AA9EC', coral: '#FF8467', verde: '#63C08F', crema: '#F6EDDA', rosa: '#F9A8C6' } as const;
export type ColorPapel = keyof typeof PAPELES_COLOR;
const REGLAS: [ColorPapel, string[]][] = [
    ['crema', ['tecnico', 'tecnica', 'backline', 'luces']],
    ['coral', ['dj', 'electronica', 'house', 'latino', 'salsa']],
    ['amarillo', ['boda', 'ceremonia', 'novios', 'rumba', 'nochevieja']],
    ['azul', ['jazz', 'bar', 'terraza', 'acustico', 'residencia', 'hotel', 'jam', 'soul']],
    ['verde', ['festival', 'plaza', 'feria', 'empresa', 'fiesta mayor']],
    ['rosa', ['pop', 'fiesta', 'cumpleano', 'restaurante']],
];
/** Un número fijo para cada cosa: el mismo cartel sale siempre igual de torcido y del mismo color */
export const semillaDe = (id: string) => [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);
export function colorDe(e: Pick<Event, 'id' | 'type' | 'tags' | 'title'>): ColorPapel {
    const bolsa = new Set(palabras([e.title, ...(e.tags || []), e.type].join(' ')).flatMap(w => [w, raiz(w)]));
    const colores = Object.keys(PAPELES_COLOR) as ColorPapel[];
    return REGLAS.find(([, ps]) => ps.some(p => bolsa.has(p)))?.[0] ?? colores[semillaDe(e.id) % colores.length];
}
/** Lo torcido que está, entre -max y max grados (y nunca recto del todo) */
export function giroDe(id: string, max = 2.2): number {
    const g = (azar(semillaDe(id))() - 0.5) * 2 * max;
    return +(Math.abs(g) < 0.5 ? (g < 0 ? -0.6 : 0.6) : g).toFixed(2);
}
/** ¿Dice ya el titular la ciudad? «Boda en Sitges» no necesita «Sitges» debajo */
export const yaDice = (titulo: string, ciudad: string) => !ciudad || norm(titulo).includes(norm(ciudad));
