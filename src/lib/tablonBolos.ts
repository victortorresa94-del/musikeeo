// El tablón de bolos: en qué grupo cae cada uno, los próximos findes y los filtros. Sin React ni
// Firebase, para poder probarlo (scripts/bolos/tablon.test.ts).
import type { Event } from '../types';
import { bolsaDe, casaChip, diaSemana, fechaDe, mesCorto, nombreTipo, norm, type ChipBolo } from '../components/bolos/tablon';
import { dia, diasHasta, enTexto, esEsteFinde } from './portada';

const nombreMes = (d: Date) => d.toLocaleDateString('es-ES', { month: 'long' });

// ─── La lista, por grupos ────────────────────────────────────────────────────
/** «Hoy», «Esta semana», «Este finde», «La semana que viene» y, más allá, por meses («En enero») */
export function grupoDe(hoy: Date, s?: string): { id: string; nombre: string } {
    if (!fechaDe(s)) return { id: 'sin', nombre: 'Fecha por fijar' };
    const n = diasHasta(hoy, s!);
    if (n < 0) return { id: 'pasado', nombre: 'Ya pasaron' };
    if (n === 0) return { id: 'hoy', nombre: 'Hoy' };
    const alDomingo = (7 - hoy.getDay()) % 7;
    if (n <= alDomingo) return esEsteFinde(hoy, s!) ? { id: 'finde', nombre: 'Este finde' } : { id: 'semana', nombre: 'Esta semana' };
    if (n <= alDomingo + 7) return { id: 'proxima', nombre: 'La semana que viene' };
    const d = dia(s!);
    return { id: `mes-${s!.slice(0, 7)}`, nombre: `En ${nombreMes(d)}` };
}

/** Los bolos por fecha y en sus grupos (los sin fecha, al final) */
export function porGrupos<T extends { date: string }>(hoy: Date, bolos: T[]): { id: string; nombre: string; bolos: T[] }[] {
    const grupos: { id: string; nombre: string; bolos: T[] }[] = [];
    const orden = [...bolos].sort((a, b) => (fechaDe(a.date)?.d.getTime() ?? Infinity) - (fechaDe(b.date)?.d.getTime() ?? Infinity));
    for (const b of orden) {
        const g = grupoDe(hoy, b.date);
        const ya = grupos.find(x => x.id === g.id);
        if (ya) ya.bolos.push(b); else grupos.push({ ...g, bolos: [b] });
    }
    return grupos;
}

// ─── Los próximos findes ─────────────────────────────────────────────────────
export interface Finde {
    clave: string;          // el sábado (o el día señalado), «2026-12-26»
    dia: number;
    mes: string;            // «dic»
    dias: string[];         // viernes, sábado y domingo
    senalado?: string;      // «Nochevieja»
}
/** Noches en las que se toca aunque caigan entre semana */
const SENALADAS: Record<string, string> = {
    '12-31': 'Nochevieja', '01-05': 'Noche de Reyes', '06-23': 'San Juan', '10-31': 'Halloween',
};
const mas = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/** Los `cuantos` findes que vienen (este también, mientras no pase el domingo) y, entre medias, las noches señaladas */
export function proximosFindes(hoy: Date, cuantos = 8): Finde[] {
    const base = dia(enTexto(hoy));
    const w = base.getDay();
    let sabado = mas(base, w === 0 ? -1 : 6 - w);
    const columna = (d: Date, dias: string[], senalado?: string): Finde => ({ clave: enTexto(d), dia: d.getDate(), mes: mesCorto(d), dias, senalado });
    const findes: Finde[] = [];
    for (let i = 0; i < cuantos; i++, sabado = mas(sabado, 7)) {
        // De lunes a jueves de esa semana: ¿hay una noche señalada que no haya pasado?
        for (let j = -5; j <= -2; j++) {
            const d = mas(sabado, j);
            const nombre = SENALADAS[enTexto(d).slice(5)];
            if (nombre && d >= base) findes.push(columna(d, [enTexto(d)], nombre));
        }
        const dias = [-1, 0, 1].map(j => mas(sabado, j));
        findes.push(columna(sabado, dias.map(enTexto), dias.map(d => SENALADAS[enTexto(d).slice(5)]).find(Boolean)));
    }
    return findes;
}

// ─── Los filtros ─────────────────────────────────────────────────────────────
export type Mios = 'todos' | 'guardados' | 'postulados' | 'publicados';
export interface FiltrosTablon {
    cuando: string;         // 'todos', o el id de un grupo ('finde', 'proxima', 'mes-2027-01'…)
    donde: string;          // '' o la ciudad
    cache: number;          // 0, o desde cuántos euros
    quien: string;          // 'todos', o a quién buscan
    tipo: ChipBolo;
    mios: Mios;
    texto: string;
}
export const SIN_FILTRAR: FiltrosTablon = { cuando: 'todos', donde: '', cache: 0, quien: 'todos', tipo: 'todos', mios: 'todos', texto: '' };

/** A quién buscan: por la etiqueta y el título del bolo, por palabras enteras */
export const QUIENES = [
    { id: 'banda', nombre: 'Bandas', palabras: ['banda', 'grupo', 'orquesta', 'trio', 'cuarteto', 'duo', 'charanga', 'mariachi'] },
    { id: 'voz', nombre: 'Cantantes', palabras: ['cantante', 'voz', 'cantautor', 'cantautora', 'solista'] },
    { id: 'dj', nombre: 'DJs', palabras: ['dj', 'djs', 'deejay'] },
    { id: 'cuerda', nombre: 'Música de ceremonia', palabras: ['violin', 'violinista', 'cuerda', 'cello', 'chelo', 'arpa', 'ceremonia'] },
    { id: 'tecnico', nombre: 'Técnicos', palabras: ['tecnico', 'tecnica', 'luces', 'backline'] },
] as const;

const sueltas = (s: string) => new Set(norm(s).split(/[^a-z0-9]+/).filter(Boolean));

/** «Sala La Fragua, Barcelona» → «Barcelona»: lo último es la ciudad (o la provincia) */
export const ciudadDe = (loc?: string) => (loc || '').split(',').pop()!.trim();

/** Lo que encuentra el buscador: título, sitio, etiquetas, quién lo publica, el tipo y la fecha
 *  escrita («sábado 26 diciembre», «26/12»), para que «enero» o «sábado» también busquen */
function textoDe(e: Event) {
    const f = fechaDe(e.date);
    const fecha = f ? [
        f.d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }),
        diaSemana(f.d), mesCorto(f.d), `${f.d.getDate()}/${f.d.getMonth() + 1}`,
    ] : [];
    return norm([e.title, e.location, ...(e.tags || []), e.organizerName, nombreTipo(e.type), ...fecha].filter(Boolean).join(' · '));
}

export interface Contexto { hoy: Date; guardados: ReadonlySet<string>; postulados: ReadonlySet<string>; yo?: string | null }

/** ¿Pasa este bolo todos los filtros? */
export function pasa(e: Event, f: FiltrosTablon, c: Contexto): boolean {
    if (f.mios === 'guardados' && !c.guardados.has(e.id)) return false;
    if (f.mios === 'postulados' && !c.postulados.has(e.id)) return false;
    if (f.mios === 'publicados' && (!c.yo || e.organizerId !== c.yo)) return false;
    if (f.cuando !== 'todos' && grupoDe(c.hoy, e.date).id !== f.cuando) return false;
    if (f.donde && !norm(e.location || '').includes(norm(f.donde))) return false;
    if (f.cache > 0 && !((e.price || 0) >= f.cache)) return false;
    if (f.quien !== 'todos') {
        const p = QUIENES.find(x => x.id === f.quien);
        const s = sueltas([...(e.tags || []), e.title, e.detalles?.formato || ''].join(' '));
        if (p && !p.palabras.some(w => s.has(w))) return false;
    }
    if (f.tipo !== 'todos' && !casaChip(bolsaDe(e), f.tipo)) return false;
    const q = norm(f.texto).split(/\s+/).filter(Boolean);
    if (q.length) { const t = textoDe(e); if (!q.every(w => t.includes(w))) return false; }
    return true;
}

/** Cuántos quedarían eligiendo `valor` en `campo`, sin tocar los demás filtros */
export const cuantosCon = <K extends keyof FiltrosTablon>(bolos: Event[], f: FiltrosTablon, c: Contexto, campo: K, valor: FiltrosTablon[K]) =>
    bolos.filter(e => pasa(e, { ...f, [campo]: valor }, c)).length;

export const cuantosFiltros = (f: FiltrosTablon) =>
    (Object.keys(SIN_FILTRAR) as (keyof FiltrosTablon)[]).filter(k => k === 'texto' ? f.texto.trim() !== '' : f[k] !== SIN_FILTRAR[k]).length;
