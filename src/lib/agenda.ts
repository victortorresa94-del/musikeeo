// Tu agenda: lo que tienes apuntado en el Cancionero. Sin React ni Firebase (scripts/dias/agenda.test.ts).
import type { Bolo, Repertorio, Tarea } from '../types/cancionero';
import { horaDelNombre } from './bolos';
import { diasHasta } from './dias';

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

/** Lo mismo, de lo guardado en este dispositivo */
export function leerAgenda(uid?: string | null, dias = 400): { citas: Cita[]; hay: boolean } {
    const leer = <T,>(que: string): T[] => {
        try { const v = JSON.parse(localStorage.getItem(`musikeeo-${que}-v1:${uid ?? 'invitado'}`) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
    };
    const bolos = leer<Bolo>('bolos'), repertorios = leer<Repertorio>('repertorios');
    return {
        citas: tuSemana({ bolos, repertorios, hoy: new Date(), dias }),
        hay: bolos.some(b => b.fecha) || repertorios.some(r => r.fecha && r.canciones?.length > 0),
    };
}
