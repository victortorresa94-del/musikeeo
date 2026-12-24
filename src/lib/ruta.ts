// La ruta: tus fechas puestas en una carretera. Cada bolo es una parada con su sitio, y entre medias
// los findes libres, con los bolos abiertos que caen ese día. Sin React ni Firebase, para poder
// probarla (scripts/ruta/ruta.test.ts). Nada se inventa: sin datos, la fecha sale libre y ya está.
import type { Event } from '../types';
import type { Bolo, HoraBolo, Repertorio } from '../types/cancionero';
import type { TipoParada } from './mundo/paradas';
import { horaDelNombre } from './bolos';
import { dia, diasHasta, enTexto } from './portada';
import { proximosFindes } from './tablonBolos';
import { ciudadCorta, norm, palabras, raiz } from '../components/bolos/tablon';

export type EstadoApuntado = 'pending' | 'accepted' | 'rejected';
export interface Fecha {
    /** «bolo_x», «set_x» (un repertorio con fecha), «evento_x» o «libre_2027-01-02» */
    id: string;
    clase: 'bolo' | 'set' | 'publicado' | 'apuntado' | 'libre';
    dia: string;                // AAAA-MM-DD
    hora: string;               // «21:00», o ''
    titulo: string;             // «Boda en Sitges», «Libre»
    lugar: string;              // «Masía Can Ribes, Sitges»
    ciudad: string;             // «Sitges»
    tipo: TipoParada;
    pasada: boolean;
    bolo?: Bolo;
    set?: Repertorio;
    evento?: Event;
    estado?: EstadoApuntado;    // en los bolos de otros: cómo va lo tuyo
    encajan: Event[];           // en las libres: los bolos abiertos de ese día
    senalada?: string;          // «Nochevieja»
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
const vacia = { encajan: [] as Event[] };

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
    ...vacia, id: `bolo_${b.id}`, clase: 'bolo', dia: b.fecha.slice(0, 10), hora: horaDeTocar(b), titulo: b.titulo || 'Bolo',
    lugar: [b.lugar, b.direccion].filter(Boolean).join(', '), ciudad: pueblo(b.lugar, b.direccion, b.titulo), tipo: sitioDe(b.titulo, b.lugar, b.notas?.slice(0, 200)),
    pasada: diasHasta(hoy, b.fecha) < 0, bolo: b,
});

/** «Lady Jarana · Pallejà 12:30» → «Lady Jarana · Pallejà»: la hora va aparte */
const sinHora = (s: string) => s.replace(/[\s·,-]*\b([01]?\d|2[0-3])\s*[:h.]\s*[0-5]\d\s*h?\s*$/i, '').trim() || s;
export const deSet = (r: Repertorio, hoy: Date): Fecha => {
    const m = horaDelNombre(r.nombre);
    return {
        ...vacia, id: `set_${r.id}`, clase: 'set', dia: r.fecha.slice(0, 10), hora: m === null ? '' : deMinutos(m), titulo: m === null ? r.nombre : sinHora(r.nombre),
        lugar: '', ciudad: pueblo('', '', m === null ? r.nombre : sinHora(r.nombre)), tipo: sitioDe(r.nombre), pasada: diasHasta(hoy, r.fecha) < 0, set: r,
    };
};

export const deEvento = (e: Event, hoy: Date, mio: boolean, estado?: EstadoApuntado): Fecha => ({
    ...vacia, id: `evento_${e.id}`, clase: mio ? 'publicado' : 'apuntado', dia: e.date.slice(0, 10),
    hora: e.date.length > 10 ? e.date.slice(11, 16).replace(/^0/, '') : '', titulo: e.title,
    lugar: [e.detalles?.lugar, e.location].filter(Boolean).join(', '), ciudad: ciudadCorta(e.location),
    tipo: sitioDe(e.type, e.title, ...(e.tags || []), e.detalles?.lugar), pasada: diasHasta(hoy, e.date) < 0, evento: e, estado,
});

/** Los bolos abiertos que le van a esta persona: a un técnico, los de técnico; a un músico, los demás */
export function leEncaja(e: Event, modo?: string): boolean {
    const w = new Set(palabras([...(e.tags || []), e.title].join(' ')));
    const deTecnico = ['tecnico', 'tecnica', 'backline'].some(x => w.has(x));
    return modo === 'provider' ? deTecnico : !deTecnico;
}

// ─── La carretera ────────────────────────────────────────────────────────────
export interface Ingredientes {
    hoy: Date;
    bolos?: Bolo[];
    repertorios?: Repertorio[];
    publicados?: Event[];
    apuntados?: { evento: Event; estado: EstadoApuntado }[];
    /** Los bolos abiertos de Musikeeo */
    abiertos?: Event[];
    yo?: string | null;
    modo?: string;
    /** Cuántas paradas como mucho, contando las que ya pasaron */
    tope?: number;
}

/** Tus fechas por orden: las dos últimas que ya pasaron, las que vienen y, entre medias, los findes libres */
export function tuRuta({ hoy, bolos = [], repertorios = [], publicados = [], apuntados = [], abiertos = [], yo, modo, tope = 12 }: Ingredientes): Fecha[] {
    const valida = (s?: string) => /^\d{4}-\d{2}-\d{2}/.test(s || '');
    const enBolo = new Set(bolos.flatMap(b => (b.sets || []).map(s => s.repertorioId)));
    // Un bolo de otro que ya pasaste a los tuyos (mismo día y mismo nombre) no sale dos veces
    const tuyos = new Set(bolos.map(b => `${b.fecha.slice(0, 10)} ${norm(b.titulo).trim()}`));
    const mias: Fecha[] = [
        ...bolos.filter(b => valida(b.fecha)).map(b => deBolo(b, hoy)),
        // Un repertorio con canciones y su fecha es un bolo aunque no se haya apuntado como tal
        ...repertorios.filter(r => valida(r.fecha) && !enBolo.has(r.id) && r.canciones?.length && (diasHasta(hoy, r.fecha) > 0 || horaDelNombre(r.nombre) !== null)).map(r => deSet(r, hoy)),
        ...publicados.filter(e => valida(e.date) && !e.sinDia).map(e => deEvento(e, hoy, true)),
        ...apuntados.filter(a => valida(a.evento.date) && !a.evento.sinDia && a.estado !== 'rejected' && a.evento.organizerId !== yo && !tuyos.has(`${a.evento.date.slice(0, 10)} ${norm(a.evento.title).trim()}`)).map(a => deEvento(a.evento, hoy, false, a.estado)),
    ];
    const orden = (a: Fecha, b: Fecha) => a.dia.localeCompare(b.dia) || (a.hora ? enMinutos(a.hora) : 1440) - (b.hora ? enMinutos(b.hora) : 1440);
    mias.sort(orden);
    const pasadas = mias.filter(f => f.pasada && diasHasta(hoy, f.dia) >= -60).slice(-2);
    const futuras = mias.filter(f => !f.pasada);

    const ocupados = new Set(futuras.map(f => f.dia));
    const buenos = abiertos.filter(e => valida(e.date) && !e.sinDia && e.organizerId !== yo && leEncaja(e, modo));
    const ese = (d: string) => buenos.filter(e => e.date.slice(0, 10) === d);
    const libres: Fecha[] = [];
    for (const f of proximosFindes(hoy, 6)) {
        for (const d of f.dias) {
            if (diasHasta(hoy, d) < 0 || ocupados.has(d)) continue;
            const encajan = ese(d);
            // El sábado (o la noche señalada) sale siempre; el viernes y el domingo, si hay algo ese día
            if (d !== f.clave && !encajan.length) continue;
            libres.push({ id: `libre_${d}`, clase: 'libre', dia: d, hora: '', titulo: 'Libre', lugar: '', ciudad: '', tipo: 'libre', pasada: false, encajan, senalada: d === f.clave ? f.senalado : undefined });
        }
    }
    // Lo tuyo entra siempre; las libres, las más cercanas hasta llenar
    const sitio = Math.max(3, tope - pasadas.length - futuras.length);
    return [...pasadas, ...[...futuras, ...libres.slice(0, sitio)].sort(orden)];
}

/** Dónde se para la furgoneta al abrir: en la primera fecha tuya que viene; sin ninguna, en la primera libre */
export function paradaDeHoy(ruta: Fecha[]): number {
    const mia = ruta.findIndex(f => !f.pasada && f.clase !== 'libre');
    if (mia >= 0) return mia;
    const conBolos = ruta.findIndex(f => f.clase === 'libre' && f.encajan.length > 0);
    return Math.max(0, conBolos >= 0 ? conBolos : ruta.findIndex(f => !f.pasada));
}

// ─── Cómo se dice ────────────────────────────────────────────────────────────
const sinPunto = (s: string) => s.replace('.', '');
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «SÁB 27» y, si no es de este mes ni del que viene, «SÁB 27 FEB» */
export function rotuloDe(f: Fecha, hoy: Date): string {
    const d = dia(f.dia), lejos = Math.abs((d.getFullYear() - hoy.getFullYear()) * 12 + d.getMonth() - hoy.getMonth()) > 0;
    return `${sinPunto(d.toLocaleDateString('es-ES', { weekday: 'short' }))} ${d.getDate()}${lejos ? ` ${sinPunto(d.toLocaleDateString('es-ES', { month: 'short' }))}` : ''}`.toUpperCase();
}
/** «Hoy», «Mañana», «Sábado» o «Sábado 9 de enero» */
export function diaDe(f: Fecha, hoy: Date): string {
    const n = diasHasta(hoy, f.dia), d = dia(f.dia);
    if (n === 0) return 'Hoy';
    if (n === 1) return 'Mañana';
    if (n === -1) return 'Ayer';
    const semana = mayuscula(d.toLocaleDateString('es-ES', { weekday: 'long' }));
    return n > 1 && n < 7 ? semana : `${semana} ${d.getDate()} de ${d.toLocaleDateString('es-ES', { month: 'long' })}`;
}
/** El titular de una fecha: «Sábado, Sitges», «Viernes 2 de enero, libre» */
export function titularDe(f: Fecha, hoy: Date): string {
    if (f.clase === 'libre') return `${f.senalada ?? diaDe(f, hoy)}, libre`;
    return `${diaDe(f, hoy)}, ${f.clase === 'bolo' || f.clase === 'set' ? f.titulo : f.ciudad || f.titulo}`;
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

/** ¿Es de noche? Con la hora a la que se pone el sol en Barcelona, mes a mes */
const SALE = [8.2, 7.7, 7.0, 7.3, 6.6, 6.3, 6.6, 7.0, 7.5, 8.0, 7.6, 8.1];
const PONE = [17.7, 18.3, 19.0, 20.4, 21.0, 21.4, 21.3, 20.8, 20.0, 19.1, 17.6, 17.4];
export function esDeNoche(d: Date): boolean {
    const h = d.getHours() + d.getMinutes() / 60, m = d.getMonth();
    return h < SALE[m] - 0.3 || h > PONE[m] + 0.4;
}

/** Para escribirlo en la dirección y volver */
export const hoyEnRuta = (d: Date) => enTexto(d);
