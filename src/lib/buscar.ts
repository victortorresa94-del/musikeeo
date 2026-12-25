// El buscador de toda la app, sin React ni Firebase: recibe lo que ya se ha leído y devuelve
// los resultados por grupos, el mejor primero. Se busca por palabras («dj boda sitges»), sin
// tildes y perdonando una letra mal puesta. Pruebas: scripts/buscar/buscar.test.ts

export type TipoResultado = 'cancion' | 'artista' | 'bolo' | 'equipo' | 'tecnico' | 'sala' | 'categoria' | 'pantalla';

export interface Fichable {
    id: string;
    tipo: TipoResultado;
    titulo: string;
    /** Segunda línea: ciudad y estilo, fecha y caché… */
    linea?: string;
    /** Foto (persona, anuncio, portada) u objeto 3D sin fondo */
    foto?: string;
    objeto?: string;
    /** A dónde lleva */
    a: string;
    /** Lo demás por lo que se encuentra, de más a menos importante */
    campos?: (string | undefined)[];
}

export interface Resultado extends Fichable { puntos: number }
export interface GrupoResultados { tipo: TipoResultado; nombre: string; items: Resultado[]; total: number }

export const NOMBRE_GRUPO: Record<TipoResultado, string> = {
    cancion: 'Tus canciones',
    artista: 'Músicos y bandas',
    bolo: 'Bolos',
    equipo: 'Equipo',
    tecnico: 'Técnicos',
    sala: 'Salas y promotores',
    categoria: 'Categorías',
    pantalla: 'Ir a',
};

export const sinTildes = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const palabrasDe = (s: string) => sinTildes(s).split(/[^a-z0-9ñ]+/).filter(Boolean);

// Lo que la gente escribe alrededor de lo que busca
const VACIAS = new Set(['a', 'al', 'con', 'de', 'del', 'el', 'en', 'la', 'las', 'los', 'mi', 'para', 'por', 'un', 'una', 'y', 'o', 'busco', 'necesito', 'quiero', 'hay']);

/** ¿Se escriben casi igual? Una letra cambiada, de más, de menos o dos bailadas («guitara», «vilion») */
export function casiIgual(a: string, b: string): boolean {
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    let j = 0;
    while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const restoA = a.length - i - j, restoB = b.length - i - j;
    if (restoA <= 1 && restoB <= 1) return true;
    return restoA === 2 && restoB === 2 && a[i] === b[i + 1] && a[i + 1] === b[i];
}

/** Cuánto encaja una palabra buscada con las de un texto: 0 si nada */
function encaje(palabra: string, texto: string[]): number {
    let mejor = 0;
    for (const w of texto) {
        if (w === palabra) return 1;
        if (w.startsWith(palabra)) mejor = Math.max(mejor, 0.85);
        else if (palabra.length >= 3 && w.includes(palabra)) mejor = Math.max(mejor, 0.45);
        else if (palabra.length >= 4 && casiIgual(palabra, w.slice(0, Math.max(palabra.length, Math.min(w.length, palabra.length + 1))))) mejor = Math.max(mejor, 0.4);
    }
    return mejor;
}

/** Lo que se busca, en palabras. Si solo hay palabras vacías («en la»), se usan esas */
export function palabrasBuscadas(q: string): string[] {
    const todas = palabrasDe(q);
    const utiles = todas.filter(w => !VACIAS.has(w));
    return utiles.length ? utiles : todas;
}

/** Todas las palabras tienen que encajar en algún sitio; el título pesa más que el resto */
export function puntosDe(f: Fichable, buscadas: string[], q: string): number {
    const titulo = palabrasDe(f.titulo);
    const campos = (f.campos || []).map(c => palabrasDe(c || ''));
    let suma = 0;
    for (const w of buscadas) {
        let mejor = encaje(w, titulo);
        campos.forEach((c, i) => { mejor = Math.max(mejor, encaje(w, c) * (i === 0 ? 0.7 : 0.55)); });
        if (mejor === 0) return 0;
        suma += mejor;
    }
    let puntos = suma / buscadas.length;
    const entera = sinTildes(q).trim();
    if (sinTildes(f.titulo) === entera) puntos += 1;
    else if (sinTildes(f.titulo).startsWith(entera)) puntos += 0.5;
    return puntos;
}

/** Busca en todo. Cada grupo enseña hasta `porGrupo` (el doble si solo hay uno) y dice cuántos hay */
export function buscarEnTodo(q: string, fichas: Fichable[], porGrupo = 4): GrupoResultados[] {
    const buscadas = palabrasBuscadas(q);
    if (!buscadas.length) return [];
    const grupos = new Map<TipoResultado, Resultado[]>();
    for (const f of fichas) {
        const puntos = puntosDe(f, buscadas, q);
        if (puntos <= 0) continue;
        const g = grupos.get(f.tipo);
        if (g) g.push({ ...f, puntos }); else grupos.set(f.tipo, [{ ...f, puntos }]);
    }
    const lista = [...grupos.entries()].map(([tipo, items]) => ({
        tipo, nombre: NOMBRE_GRUPO[tipo], total: items.length,
        items: items.sort((a, b) => b.puntos - a.puntos || a.titulo.localeCompare(b.titulo, 'es')),
    }));
    // El grupo con el mejor resultado, arriba
    lista.sort((a, b) => b.items[0].puntos - a.items[0].puntos);
    const tope = lista.length === 1 ? porGrupo * 2 : porGrupo;
    return lista.map(g => ({ ...g, items: g.items.slice(0, tope) }));
}
