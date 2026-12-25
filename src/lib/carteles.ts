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

// Las minúsculas, para la frase grande del muro
const BAJAS: Record<string, number> = Object.fromEntries(([
    [0.234, " ·'"], [0.245, 'il'], [0.265, 'j'], [0.28, 'f'], [0.305, 't'], [0.311, '-'], [0.33, '1'], [0.347, 'r'], [0.386, 'z'], [0.46, 'vxy'], [0.475, 's'], [0.485, 'ae'], [0.7, 'w'], [0.76, 'm'],
] as [number, string][]).flatMap(([a, letras]) => [...letras].map(l => [l, a])));
/** Lo que mide un texto en Anton tal como está escrito, en altos de letra */
export const anchoFrase = (t: string) => [...t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')].reduce((s, l) => s + (BAJAS[l] ?? (l !== l.toLowerCase() ? ANCHOS[l] : undefined) ?? 0.5), 0);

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
// De qué color puede salir cada tipo de bolo. Con un solo color por tipo, un muro lleno de bodas
// sería una pared amarilla
const REGLAS: [ColorPapel[], string[]][] = [
    [['crema', 'azul'], ['tecnico', 'tecnica', 'backline', 'luces']],
    [['coral', 'rosa', 'azul'], ['dj', 'electronica', 'house', 'latino', 'salsa']],
    [['amarillo', 'coral', 'crema', 'rosa'], ['boda', 'ceremonia', 'novios', 'rumba', 'nochevieja']],
    [['azul', 'crema', 'verde'], ['jazz', 'bar', 'terraza', 'acustico', 'residencia', 'hotel', 'jam', 'soul']],
    [['verde', 'amarillo', 'azul'], ['festival', 'plaza', 'feria', 'empresa', 'fiesta mayor']],
    [['rosa', 'coral', 'amarillo'], ['pop', 'fiesta', 'cumpleano', 'restaurante']],
];
/** Un número fijo para cada cosa: el mismo cartel sale siempre igual de torcido y del mismo color */
export const semillaDe = (id: string) => [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);
export function colorDe(e: Pick<Event, 'id' | 'type' | 'tags' | 'title' | 'papel'>): ColorPapel {
    if (e.papel && e.papel in PAPELES_COLOR) return e.papel;
    const bolsa = new Set(palabras([e.title, ...(e.tags || []), e.type].join(' ')).flatMap(w => [w, raiz(w)]));
    const colores = REGLAS.find(([, ps]) => ps.some(p => bolsa.has(p)))?.[0] ?? Object.keys(PAPELES_COLOR) as ColorPapel[];
    return colores[semillaDe(`${e.id}color`) % colores.length];
}
/** Lo torcido que está, entre -max y max grados (y nunca recto del todo) */
export function giroDe(id: string, max = 2.2): number {
    const g = (azar(semillaDe(id))() - 0.5) * 2 * max;
    return +(Math.abs(g) < 0.5 ? (g < 0 ? -0.6 : 0.6) : g).toFixed(2);
}
// Las figuras de barro que hay de varias maneras
export const FAMILIAS = { cantante: ['cantante', 'cantante-2'], guitarrista: ['guitarrista', 'guitarrista-2', 'rumbero'], bajista: ['bajista', 'bajista-2', 'bajista-3'], baterista: ['baterista', 'baterista-2'] };
/** Cuál de `n` le toca a esta persona: siempre la misma */
export const cualToca = (clave: string, n: number) => Math.floor(azar(semillaDe(clave))() * n);
/** Sin foto, a cada persona le toca siempre la misma figura, y no salen todas iguales */
export const laSuya = (dibujo: string, uid: string) => dibujo.replace(/\/(cantante|guitarrista|bajista|baterista)\.webp$/, (_, f: keyof typeof FAMILIAS) => `/${FAMILIAS[f][cualToca(uid, FAMILIAS[f].length)]}.webp`);
/** Cómo cuelga un papel: lo torcido que está él y su celo */
export const cuelgaDe = (clave: string, max = 2.2): Record<`--${string}`, string> => ({ '--giro': `${giroDe(clave, max)}deg`, '--celo': `${giroDe(`${clave}c`, 6)}deg` });
/** ¿Dice ya el titular la ciudad? «Boda en Sitges» no necesita «Sitges» debajo */
export const yaDice = (titulo: string, ciudad: string) => !ciudad || norm(titulo).includes(norm(ciudad));

// ─── La nota a máquina ───────────────────────────────────────────────────────
/** Un texto a máquina en los renglones que caben (Courier: todas las letras miden 0,6). `talla`, en cqw */
export function aMaquina(texto: string, { ancho = 83, max = 13.4, min = 7, renglones = 3 } = {}): { lineas: string[]; talla: number } {
    const p = texto.replace(/\s+/g, ' ').trim().split(' ');
    for (let talla = max; ; talla -= 0.4) {
        const caben = Math.floor(ancho / (talla * 0.6)), lineas: string[] = [];
        for (const w of p) {
            const u = lineas[lineas.length - 1];
            if (u !== undefined && u.length + 1 + w.length <= caben) lineas[lineas.length - 1] = `${u} ${w}`; else lineas.push(w);
        }
        if (talla <= min || (lineas.length <= renglones && lineas.every(l => l.length <= caben))) return { lineas, talla: +talla.toFixed(1) };
    }
}
