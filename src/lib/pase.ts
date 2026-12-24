// El día del bolo: qué fecha toca hoy, cuánto falta, por dónde vais en el horario y qué set abrir.
// Sin React ni Firebase (scripts/ruta/pase.test.ts).
import type { HoraBolo, Repertorio } from '../types/cancionero';
import { dia, diasHasta, enTexto } from './portada';
import type { Fecha } from './ruta';

const MADRUGADA = 5 * 60, NOCHE = 18 * 60, DURA = 120;
const esHora = (h?: string): h is string => /^\d{1,2}:\d{2}$/.test(h || '');
const enMinutos = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };

/** Minutos desde las 0:00 del día del bolo. A las 0:30 de la noche siguiente son 1.470 */
const minutosDe = (f: Pick<Fecha, 'dia'>, ahora: Date) => diasHasta(dia(f.dia), enTexto(ahora)) * 1440 + ahora.getHours() * 60 + ahora.getMinutes();
/** A qué minuto cae cada hora del horario: «0:30» en un bolo de noche es después de las 23:00 */
function minutosDelHorario(horario: HoraBolo[], toca: string): number[] {
    const deNoche = esHora(toca) && (enMinutos(toca) >= NOCHE || enMinutos(toca) < MADRUGADA);
    return horario.map(h => !esHora(h.hora) ? NaN : enMinutos(h.hora) + (deNoche && enMinutos(h.hora) < MADRUGADA ? 1440 : 0));
}

const vale = (f: Fecha) => f.clase === 'bolo' || f.clase === 'set' || (f.clase === 'apuntado' && f.estado === 'accepted');
/** ¿Es el día de este bolo? De madrugada sigue siéndolo el de anoche */
export function esElDia(f: Fecha, ahora: Date): boolean {
    if (!vale(f)) return false;
    if (f.dia === enTexto(ahora)) return true;
    const m = minutosDe(f, ahora);
    return m >= 1440 && m < 1440 + MADRUGADA && esHora(f.hora) && enMinutos(f.hora) >= NOCHE;
}
/** El bolo de hoy: si hay dos, el que no ha terminado. -1, hoy no tocas */
export function paseDeHoy(ruta: Fecha[], ahora: Date): number {
    const hoy = ruta.map((f, i) => ({ f, i })).filter(x => esElDia(x.f, ahora));
    if (!hoy.length) return -1;
    return (hoy.find(({ f }) => momentoDe(f, [], ahora).fase !== 'hecho') ?? hoy[hoy.length - 1]).i;
}

/** «3 h 20 min», «1 hora», «45 minutos» */
export function enPalabras(min: number): string {
    const h = Math.floor(min / 60), m = min % 60;
    if (!h) return m === 1 ? '1 minuto' : `${m} minutos`;
    if (!m) return h === 1 ? '1 hora' : `${h} horas`;
    return `${h} h ${m} min`;
}

export interface Momento { frase: string; fase: 'antes' | 'ya' | 'hecho' }
/** Cuánto falta. `tocas`, si subes tú al escenario; si no, empieza */
export function momentoDe(f: Fecha, horario: HoraBolo[], ahora: Date, tocas = true): Momento {
    if (!esHora(f.hora)) return { frase: tocas ? 'Hoy tocas' : 'Es hoy', fase: 'antes' };
    const empieza = enMinutos(f.hora) + (enMinutos(f.hora) < MADRUGADA && horario.some(h => esHora(h.hora) && enMinutos(h.hora) >= NOCHE) ? 1440 : 0), va = minutosDe(f, ahora);
    if (va < empieza) return { frase: `${tocas ? 'Tocas' : 'Empieza'} en ${enPalabras(empieza - va)}`, fase: 'antes' };
    // Hasta cuándo: lo que diga el concierto, el último set o, sin nada escrito, dos horas
    const finales = horario.filter(h => esHora(h.hasta)).map(h => enMinutos(h.hasta!)).map(m => m < empieza % 1440 ? m + 1440 : m), sets = (f.bolo?.sets ?? []).map(s => s.hora).filter(esHora).map(enMinutos);
    const acaba = finales.length ? Math.max(...finales) : Math.max(empieza, ...sets) + DURA;
    return va < acaba ? { frase: tocas ? 'Te toca' : 'Ya ha empezado', fase: 'ya' } : { frase: 'Bolo hecho', fase: 'hecho' };
}

/** Por dónde vais: la última hora del horario que ya ha llegado y la que viene. `ahora` es la que manda:
 *  la que viene si falta menos de media hora; si no, en la que estáis (-1, todavía ninguna) */
export function pasoDe(horario: HoraBolo[], f: Fecha, ahora: Date): { pasadas: boolean[]; ahora: number } {
    const min = minutosDelHorario(horario, f.hora), va = minutosDe(f, ahora);
    const viene = min.findIndex(m => m > va), ultima = min.reduce((u, m, i) => m <= va ? i : u, -1);
    const manda = viene >= 0 && (ultima < 0 || min[viene] - va <= 30) ? viene : ultima;
    return { pasadas: min.map((m, i) => m <= va && i !== manda), ahora: manda };
}

/** El set que toca ahora: el que ya ha empezado o el siguiente si queda menos de una hora */
export function setDeAhora<T extends { hora: string; r: Repertorio }>(sets: T[], f: Fecha, ahora: Date): number {
    const va = minutosDe(f, ahora);
    let i = 0;
    sets.forEach((s, n) => { if (esHora(s.hora) && enMinutos(s.hora) + (enMinutos(s.hora) < MADRUGADA && sets.length > 1 ? 1440 : 0) - 60 <= va) i = n; });
    return i;
}
