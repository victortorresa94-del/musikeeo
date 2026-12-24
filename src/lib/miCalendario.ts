// Tu calendario de pared: qué días quieres tocar y cuáles no puedes. Lo lee quien abre tu ficha (lib/hojas).
// Sin React ni Firebase (scripts/muro/miCalendario.test.ts).
import type { DayAvailability } from '../types';
import { dia, diasHasta, enTexto } from './portada';

/** Con qué rotulador se marca */
export type Marca = 'si' | 'no';
export interface DiaMes { fecha: string; n: number; pasado: boolean }
export interface Mes { clave: string; nombre: string; anio: number; /** En qué columna cae el día 1: lunes, 0 */ empieza: number; dias: DiaMes[] }

const columna = (d: Date) => (d.getDay() + 6) % 7;
export function mesesDesde(hoy: Date, cuantos: number): Mes[] {
    return Array.from({ length: cuantos }, (_, i) => {
        const uno = new Date(hoy.getFullYear(), hoy.getMonth() + i, 1, 12), ultimo = new Date(uno.getFullYear(), uno.getMonth() + 1, 0, 12).getDate();
        // Del mes en el que se está, desde esta semana: las que ya pasaron no sirven para nada
        const desde = i ? 1 : Math.max(1, hoy.getDate() - columna(hoy)), primero = new Date(uno.getFullYear(), uno.getMonth(), desde, 12);
        return {
            clave: enTexto(uno).slice(0, 7), nombre: uno.toLocaleDateString('es-ES', { month: 'long' }), anio: uno.getFullYear(), empieza: columna(primero),
            dias: Array.from({ length: ultimo - desde + 1 }, (_, k) => { const n = desde + k, fecha = enTexto(new Date(uno.getFullYear(), uno.getMonth(), n, 12)); return { fecha, n, pasado: diasHasta(hoy, fecha) < 0 }; }),
        };
    });
}
/** Los lunes (0), los sábados (5)… de un mes que aún no han pasado */
export const losDe = (m: Mes, semana: number) => m.dias.filter((_, i) => (m.empieza + i) % 7 === semana).filter(d => !d.pasado).map(d => d.fecha);

const deEstado = (s: DayAvailability['status']): Marca | undefined => s === 'available' ? 'si' : s === 'occupied' || s === 'blocked' ? 'no' : undefined;
export const marcasDe = (av: DayAvailability[] = []): Map<string, Marca> => new Map(av.flatMap(a => { const m = deEstado(a.status); return m ? [[a.date.slice(0, 10), m] as const] : []; }));

/** Marca o borra unos días. Lo que ya pasó se tira, para que no crezca para siempre. De un bolo tuyo
 *  solo se dice que no puedes, nunca cuál es */
export function marcar(av: DayAvailability[] = [], fechas: string[], marca: Marca | null, hoy: Date): DayAvailability[] {
    const toca = new Set(fechas), quedan = av.filter(a => !toca.has(a.date.slice(0, 10)) && diasHasta(hoy, a.date) >= 0).map(a => ({ date: a.date.slice(0, 10), status: a.status }));
    return [...quedan, ...(marca ? [...toca].map(date => ({ date, status: marca === 'si' ? 'available' as const : 'blocked' as const })) : [])].sort((a, b) => a.date.localeCompare(b.date));
}
/** Tus fechas que en tu calendario aún salen como si estuvieras libre */
export const sinTachar = (tuyas: string[], marcas: ReadonlyMap<string, Marca>) => [...new Set(tuyas)].filter(f => marcas.get(f) !== 'no').sort();

export const comoSeLee = (fecha: string, marca?: Marca, bolo?: string) => [dia(fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }), bolo && `tienes ${bolo}`, marca === 'si' ? 'quieres tocar' : marca === 'no' ? 'no puedes' : 'sin marcar'].filter(Boolean).join(', ');
