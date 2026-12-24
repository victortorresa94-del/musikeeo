// La portada del día (arriba del Feed): qué día es, qué tienes tú y qué hay de nuevo. Sin React
// ni Firebase, para poder probarla (scripts/feed/portada.test.ts). Nada se inventa: si no hay
// un dato, no hay frase.
import type { Bolo, Repertorio, Tarea } from '../types/cancionero';
import { horaDelNombre } from './bolos';

/** «2026-12-24», en la hora de quien mira */
export const enTexto = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** El día de un texto «2026-12-24» (o «2026-12-24T21:00»), a las 12 para que el cambio de hora no lo mueva */
export const dia = (s: string) => new Date(`${s.slice(0, 10)}T12:00:00`);
/** Cuántos días faltan para el día de un texto (0 = hoy, negativo = ya pasó) */
export const diasHasta = (hoy: Date, s: string) => Math.round((dia(s).getTime() - dia(enTexto(hoy)).getTime()) / 86_400_000);

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** «Jueves 24 de diciembre» (corto: «Jueves 24») */
export const diaLargo = (d: Date, corto = false) =>
    mayuscula(d.toLocaleDateString('es-ES', { weekday: 'long' })) + ` ${d.getDate()}` + (corto ? '' : ` de ${d.toLocaleDateString('es-ES', { month: 'long' })}`);

/** «Hoy», «Mañana», «El sábado» o «El 3 de enero» */
export function cuandoEs(hoy: Date, s: string): string {
    const n = diasHasta(hoy, s);
    if (n === 0) return 'Hoy';
    if (n === 1) return 'Mañana';
    const d = dia(s);
    if (n > 1 && n < 7) return `El ${d.toLocaleDateString('es-ES', { weekday: 'long' })}`;
    return `El ${d.getDate()} de ${d.toLocaleDateString('es-ES', { month: 'long' })}`;
}

// ─── Tu semana: lo que tienes apuntado en el Cancionero ──────────────────────

export interface Cita {
    clave: string;
    tipo: 'bolo' | 'repertorio' | 'tarea';
    fecha: string;          // AAAA-MM-DD
    hora: string;           // «12:30» o ''
    titulo: string;
    lugar?: string;
    a: string;              // a dónde lleva
    tocar?: string;         // el repertorio, listo para tocar
}

const esHora = (h?: string) => /^\d{1,2}:\d{2}$/.test(h || '');
/** «Lady Jarana · Pallejà 12:30» → «Lady Jarana · Pallejà» (la hora ya va aparte) */
const sinHora = (s: string) => s.replace(/[\s·,-]*\b([01]?\d|2[0-3])\s*[:h.]\s*[0-5]\d\s*h?\s*$/i, '').trim() || s;
const deMinutos = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const enMinutos = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };

/** Bolos, repertorios con fecha y tareas para un día, de hoy a dentro de `dias`, por orden */
export function tuSemana({ bolos = [], repertorios = [], tareas = [], hoy, dias = 13 }: {
    bolos?: Bolo[]; repertorios?: Repertorio[]; tareas?: Tarea[]; hoy: Date; dias?: number;
}): Cita[] {
    const cae = (s?: string) => { if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s)) return false; const n = diasHasta(hoy, s); return n >= 0 && n <= dias; };
    const citas: Cita[] = [];
    const enBolo = new Set<string>();
    for (const b of bolos) {
        if (!cae(b.fecha)) continue;
        b.sets?.forEach(s => enBolo.add(s.repertorioId));
        // La hora a la que se toca; si no está, la primera del horario
        const horas = (b.sets || []).map(s => s.hora).filter((h): h is string => esHora(h)).sort((x, y) => enMinutos(x) - enMinutos(y));
        const hora = horas[0] || (b.horario || []).map(h => h.hora).find(esHora) || '';
        citas.push({
            clave: `bolo_${b.id}`, tipo: 'bolo', fecha: b.fecha.slice(0, 10), hora, titulo: b.titulo || 'Bolo', lugar: b.lugar,
            a: `/cancionero/bolo/${b.id}`, tocar: b.sets?.[0] ? `/cancionero/repertorio/${b.sets[0].repertorioId}/tocar` : undefined,
        });
    }
    for (const r of repertorios) {
        if (!cae(r.fecha) || enBolo.has(r.id) || !r.canciones?.length) continue;
        const m = horaDelNombre(r.nombre);
        citas.push({
            clave: `rep_${r.id}`, tipo: 'repertorio', fecha: r.fecha.slice(0, 10), hora: m === null ? '' : deMinutos(m), titulo: m === null ? r.nombre : sinHora(r.nombre),
            a: `/cancionero/repertorio/${r.id}`, tocar: `/cancionero/repertorio/${r.id}/tocar`,
        });
    }
    for (const t of tareas) {
        if (t.hecha || !cae(t.para)) continue;
        citas.push({ clave: `tarea_${t.id}`, tipo: 'tarea', fecha: t.para!.slice(0, 10), hora: '', titulo: t.texto, lugar: t.repertorioNombre || t.boloTitulo, a: '/cancionero?ver=tareas' });
    }
    const peso = (c: Cita) => (c.hora ? enMinutos(c.hora) : c.tipo === 'tarea' ? 1440 : 1439);
    return citas.sort((a, b) => a.fecha.localeCompare(b.fecha) || peso(a) - peso(b));
}

// ─── La frase bajo la fecha ──────────────────────────────────────────────────

export interface Frase { texto: string; a?: string; tocar?: string }

/** Los días que un músico tiene marcados */
const SENALADOS: Record<string, string> = {
    '06-21': 'Hoy es el Día de la Música',
    '11-22': 'Hoy es Santa Cecilia, el día de los músicos',
};

const LETRAS = ['Cero', 'Un', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve'];
const cuantos = (n: number, uno: string, varios: string) => `${LETRAS[n] ?? n} ${n === 1 ? uno : varios}`;

/** ¿Cae en el fin de semana que viene (o en este, si ya es viernes)? Viernes, sábado y domingo */
export function esEsteFinde(hoy: Date, s: string): boolean {
    const n = diasHasta(hoy, s);
    const w = hoy.getDay();                         // 0 domingo … 6 sábado
    const alDomingo = (7 - w) % 7;
    const alViernes = Math.max(0, alDomingo - 2);
    return n >= alViernes && n <= alDomingo;
}

/** Lo tuyo primero; si no tienes nada, lo nuevo de verdad desde la última vez */
export function fraseDelDia({ hoy, citas = [], bolos = [], ultimaVisita }: {
    hoy: Date; citas?: Cita[]; bolos?: { date: string; createdAt?: string }[]; ultimaVisita?: number | null;
}): Frase {
    const mia = citas.find(c => c.tipo !== 'tarea' && diasHasta(hoy, c.fecha) < 7);
    if (mia) {
        const n = diasHasta(hoy, mia.fecha);
        return { texto: `${cuandoEs(hoy, mia.fecha)} tocas: ${mia.titulo}${mia.hora ? `, a las ${mia.hora}` : ''}`, a: mia.a, tocar: n === 0 ? mia.tocar : undefined };
    }
    const senalado = SENALADOS[enTexto(hoy).slice(5)];
    if (senalado) return { texto: senalado };
    if (ultimaVisita) {
        const nuevos = bolos.filter(b => new Date(b.createdAt || 0).getTime() > ultimaVisita).length;
        if (nuevos > 0) return { texto: cuantos(nuevos, 'bolo nuevo', 'bolos nuevos') + ' desde tu última visita', a: '/eventos' };
    }
    const finde = bolos.filter(b => esEsteFinde(hoy, b.date)).length;
    if (finde > 0) return { texto: cuantos(finde, 'bolo abierto', 'bolos abiertos') + ' este finde', a: '/eventos' };
    if (bolos.length > 0) return { texto: cuantos(bolos.length, 'bolo abierto', 'bolos abiertos') + ' en Musikeeo', a: '/eventos' };
    return { texto: 'Lo último en Musikeeo' };
}
