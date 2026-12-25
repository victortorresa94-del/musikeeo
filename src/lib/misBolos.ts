// Tus bolos, todos juntos y por orden: los que te apuntas tú, los repertorios con fecha, lo que has
// publicado y a lo que te has apuntado. Sin React ni Firebase, para poder probarlo
// (scripts/bolos/misBolos.test.ts).
import type { Event } from '../types';
import type { Bolo, HoraBolo, Repertorio } from '../types/cancionero';
import type { TipoParada } from './mundo/paradas';
import { horaDelNombre } from './bolos';
import { dia, diasHasta } from './dias';
import { sinBusca } from './texto';
import { ciudadCorta, norm, palabras, raiz } from '../components/bolos/tablon';

export type EstadoApuntado = 'pending' | 'accepted' | 'rejected';
export interface Fecha {
    /** «bolo_x», «set_x» (un repertorio con fecha) o «evento_x» */
    id: string;
    clase: 'bolo' | 'set' | 'publicado' | 'apuntado';
    dia: string;                // AAAA-MM-DD
    hora: string;               // «21:00», o ''
    titulo: string;             // «Boda en Sitges»
    lugar: string;              // «Masía Can Ribes, Sitges»
    ciudad: string;             // «Sitges»
    tipo: TipoParada;
    pasada: boolean;
    bolo?: Bolo;
    set?: Repertorio;
    evento?: Event;
    estado?: EstadoApuntado;    // en los bolos de otros: cómo va lo tuyo
}

const deMinutos = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const enMinutos = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + (b || 0); };
const esHora = (h?: string): h is string => /^\d{1,2}:\d{2}$/.test(h || '');

// ─── Qué sitio es ────────────────────────────────────────────────────────────
// Por orden: la primera regla que case decide (una boda en un hotel es una boda)
const SITIOS: [TipoParada, string[]][] = [
    ['boda', ['boda', 'ceremonia', 'novio', 'novia', 'masia', 'comunion', 'bautizo', 'enlace']],
    ['estudio', ['estudio', 'grabacion', 'grabar', 'disco', 'videoclip']],
    ['local', ['ensayo', 'ensayar', 'local']],
    ['plaza', ['festival', 'festa', 'plaza', 'placa', 'rambla', 'feria', 'verbena', 'barrio', 'ayuntamiento', 'ajuntament', 'patronal', 'romeria', 'carpa', 'nochevieja']],
    ['bar', ['bar', 'cafe', 'restaurante', 'terraza', 'vermut', 'hotel', 'sala', 'club', 'pub', 'chiringuito', 'bodega', 'residencia', 'jam', 'concierto']],
];
/** El dibujo de una fecha, por lo que pone en su título, su sitio y sus etiquetas */
export function sitioDe(...textos: (string | undefined)[]): TipoParada {
    const bolsa = new Set(palabras(textos.filter(Boolean).join(' ')).flatMap(w => [w, raiz(w)]));
    for (const [tipo, claves] of SITIOS) if (claves.some(c => bolsa.has(c) || bolsa.has(raiz(c)))) return tipo;
    return 'bar';
}

// ─── Cada cosa, a su fecha ───────────────────────────────────────────────────

/** La hora a la que se toca: la del primer set; si no, la del concierto del horario o la última escrita */
export function horaDeTocar(b: Bolo): string {
    const sets = (b.sets || []).map(s => s.hora).filter(esHora).sort((x, y) => enMinutos(x) - enMinutos(y));
    if (sets[0]) return sets[0];
    const horario = (b.horario || []).filter(h => esHora(h.hora));
    return (horario.find(h => /concierto|toca|empez|actua|show|pase/i.test(norm(h.que))) || horario[horario.length - 1])?.hora ?? '';
}

/** El pueblo de un bolo: «Masía Can Ribes, Sitges» → «Sitges»; si solo pone el sitio, lo que diga el
 *  título («Boda en Sitges»). Si no se sabe, '' (y no se dice que algo está cerca de una masía) */
export function pueblo(lugar?: string, direccion?: string, titulo?: string): string {
    const trozos = [lugar, direccion].filter(Boolean).join(', ').split(',').map(t => t.replace(/\b\d{5}\b/, '').trim()).filter(Boolean);
    const vale = trozos.filter(t => !/\d/.test(t) && !/^(espa[nñ]a|spain|catalunya|catalu[nñ]a|(c\/|calle|carrer|av|avda|avenida|avinguda|pla[cç]a|plaza|passeig|paseo|ctra|carretera)([\s.]|$))/i.test(t));
    if (trozos.length > 1 && vale.length) return vale[vale.length - 1];
    return (titulo || '').match(/ (?:en|a) ((?:(?:La |El |L'|Les |Los )?\p{Lu}[\p{L}'·-]+(?: (?:de|del|dels|d') ?)?)(?: ?\p{Lu}[\p{L}'·-]+){0,3})$/u)?.[1] ?? '';
}

export const deBolo = (b: Bolo, hoy: Date): Fecha => ({
    id: `bolo_${b.id}`, clase: 'bolo', dia: b.fecha.slice(0, 10), hora: horaDeTocar(b), titulo: b.titulo || 'Bolo',
    lugar: [b.lugar, b.direccion].filter(Boolean).join(', '), ciudad: pueblo(b.lugar, b.direccion, b.titulo), tipo: sitioDe(b.titulo, b.lugar, b.notas?.slice(0, 200)),
    pasada: diasHasta(hoy, b.fecha) < 0, bolo: b,
});

/** «Lady Jarana · Pallejà 12:30» → «Lady Jarana · Pallejà»: la hora va aparte */
const sinHora = (s: string) => s.replace(/[\s·,-]*\b([01]?\d|2[0-3])\s*[:h.]\s*[0-5]\d\s*h?\s*$/i, '').trim() || s;
export const deSet = (r: Repertorio, hoy: Date): Fecha => {
    const m = horaDelNombre(r.nombre);
    return {
        id: `set_${r.id}`, clase: 'set', dia: r.fecha.slice(0, 10), hora: m === null ? '' : deMinutos(m), titulo: m === null ? r.nombre : sinHora(r.nombre),
        lugar: '', ciudad: pueblo('', '', m === null ? r.nombre : sinHora(r.nombre)), tipo: sitioDe(r.nombre), pasada: diasHasta(hoy, r.fecha) < 0, set: r,
    };
};

export const deEvento = (e: Event, hoy: Date, mio: boolean, estado?: EstadoApuntado): Fecha => ({
    id: `evento_${e.id}`, clase: mio ? 'publicado' : 'apuntado', dia: e.date.slice(0, 10),
    hora: e.date.length > 10 ? e.date.slice(11, 16).replace(/^0/, '') : '', titulo: sinBusca(e.title),
    lugar: [e.detalles?.lugar, e.location].filter(Boolean).join(', '), ciudad: ciudadCorta(e.location),
    tipo: sitioDe(e.type, e.title, ...(e.tags || []), e.detalles?.lugar), pasada: diasHasta(hoy, e.date) < 0, evento: e, estado,
});

/** Los bolos abiertos que le van a esta persona: a un técnico, los de técnico; a un músico, los demás */
export function leEncaja(e: Event, modo?: string): boolean {
    const w = new Set(palabras([...(e.tags || []), e.title].join(' ')));
    const deTecnico = ['tecnico', 'tecnica', 'backline'].some(x => w.has(x));
    return modo === 'provider' ? deTecnico : !deTecnico;
}

// ─── Todas juntas ────────────────────────────────────────────────────────────
export interface Ingredientes {
    hoy: Date;
    bolos?: Bolo[];
    repertorios?: Repertorio[];
    publicados?: Event[];
    apuntados?: { evento: Event; estado: EstadoApuntado }[];
    yo?: string | null;
}
const conDia = (s?: string) => /^\d{4}-\d{2}-\d{2}/.test(s || '');

/** Tus fechas: las que vienen, por orden, y las que ya pasaron, la última primero */
export function tusFechas({ hoy, bolos = [], repertorios = [], publicados = [], apuntados = [], yo }: Ingredientes): { vienen: Fecha[]; pasadas: Fecha[] } {
    const enBolo = new Set(bolos.flatMap(b => (b.sets || []).map(s => s.repertorioId)));
    // Un bolo de otro que ya pasaste a los tuyos (mismo día y mismo nombre) no sale dos veces
    const tuyos = new Set(bolos.map(b => `${b.fecha.slice(0, 10)} ${norm(b.titulo).trim()}`));
    const mias: Fecha[] = [
        ...bolos.filter(b => conDia(b.fecha)).map(b => deBolo(b, hoy)),
        // Un repertorio con canciones y su fecha es un bolo aunque no se haya apuntado como tal
        ...repertorios.filter(r => conDia(r.fecha) && !enBolo.has(r.id) && r.canciones?.length && (diasHasta(hoy, r.fecha) > 0 || horaDelNombre(r.nombre) !== null)).map(r => deSet(r, hoy)),
        ...publicados.filter(e => conDia(e.date) && !e.sinDia).map(e => deEvento(e, hoy, true)),
        // Lo que se quedó sin contestar y ya pasó no fue un bolo tuyo
        ...apuntados.filter(a => conDia(a.evento.date) && !a.evento.sinDia && a.estado !== 'rejected' && a.evento.organizerId !== yo && ![a.evento.title, sinBusca(a.evento.title)].some(t => tuyos.has(`${a.evento.date.slice(0, 10)} ${norm(t).trim()}`)))
            .map(a => deEvento(a.evento, hoy, false, a.estado)).filter(f => !f.pasada || f.estado === 'accepted'),
    ];
    mias.sort((a, b) => a.dia.localeCompare(b.dia) || (a.hora ? enMinutos(a.hora) : 1440) - (b.hora ? enMinutos(b.hora) : 1440));
    return { vienen: mias.filter(f => !f.pasada), pasadas: mias.filter(f => f.pasada).reverse() };
}

/** Los bolos abiertos que te van y caen en un día en que no tienes nada, del más cercano al más lejano */
export function paraTusDiasLibres({ hoy, vienen, abiertos, yo, modo }: { hoy: Date; vienen: Fecha[]; abiertos: Event[]; yo?: string | null; modo?: string }): Event[] {
    const ocupados = new Set(vienen.map(f => f.dia));
    return abiertos.filter(e => conDia(e.date) && !e.sinDia && !e.cubierto && e.organizerId !== yo && diasHasta(hoy, e.date) >= 0 && !ocupados.has(e.date.slice(0, 10)) && leEncaja(e, modo))
        .sort((a, b) => a.date.localeCompare(b.date));
}

/** Los sets de una fecha, con la hora de cada uno */
export function setsDe(f: Fecha, repertorios: Repertorio[]): { r: Repertorio; hora: string }[] {
    if (f.set) return [{ r: f.set, hora: f.hora }];
    return (f.bolo?.sets ?? []).flatMap(s => { const r = repertorios.find(x => x.id === s.repertorioId); return r ? [{ r, hora: s.hora ?? '' }] : []; });
}

/** Dónde se ve: lo que has publicado y a lo que esperas respuesta, en su anuncio; lo demás, en su página */
export const paginaDe = (f: Fecha) => f.evento && (f.clase === 'publicado' || f.estado !== 'accepted') ? `/eventos/${f.evento.id}` : `/mis-bolos/${f.id}`;

// ─── Cómo se dice ────────────────────────────────────────────────────────────
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «Hoy», «Mañana», «Sábado» o «Sábado 9 de enero» */
export function diaDe(f: Fecha, hoy: Date): string {
    const n = diasHasta(hoy, f.dia), d = dia(f.dia);
    if (n === 0) return 'Hoy';
    if (n === 1) return 'Mañana';
    if (n === -1) return 'Ayer';
    const semana = mayuscula(d.toLocaleDateString('es-ES', { weekday: 'long' }));
    return n > 1 && n < 7 ? semana : `${semana} ${d.getDate()} de ${d.toLocaleDateString('es-ES', { month: 'long' })}`;
}
/** «Quedan 2 días», «Es mañana», «Fue ayer» */
export function faltan(f: Fecha, hoy: Date): string {
    const n = diasHasta(hoy, f.dia);
    if (n === 0) return 'Es hoy';
    if (n === 1) return 'Es mañana';
    if (n > 1) return `Quedan ${n} días`;
    return n === -1 ? 'Fue ayer' : `Hace ${-n} días`;
}

/** El horario de una fecha, por orden: lo que se escribió en el bolo y los sets con hora */
export function horarioDe(f: Fecha): HoraBolo[] {
    if (f.bolo) {
        const horas = [...(f.bolo.horario || [])].filter(h => h.que || h.hora);
        if (f.hora && !horas.some(h => h.hora === f.hora)) horas.push({ hora: f.hora, que: 'Concierto' });
        return horas.sort((a, b) => (esHora(a.hora) ? enMinutos(a.hora) : 0) - (esHora(b.hora) ? enMinutos(b.hora) : 0));
    }
    const llegada = f.evento?.detalles?.llegada;
    return [...(llegada && llegada.replace(/^0/, '') !== f.hora.replace(/^0/, '') ? [{ hora: llegada, que: 'Llegada' }] : []), ...(f.hora ? [{ hora: f.hora, que: 'Concierto' }] : [])];
}
