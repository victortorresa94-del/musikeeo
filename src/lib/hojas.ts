// Las hojas del calendario de una ficha («¿Para cuándo?»): los días por los que tiene sentido
// preguntar. Sin React ni Firebase (scripts/muro/hojas.test.ts).
import type { Cita } from './agenda';
import { dia, diasHasta, enTexto } from './dias';

export interface Hoja {
    /** AAAA-MM-DD */
    fecha: string;
    /** Lo que tienes tú ese día: «Boda en Sitges» */
    tuya?: string;
    /** Lo que ha marcado en su calendario */
    estado?: 'libre' | 'ocupado';
}

const mas = (hoy: Date, n: number) => { const d = dia(enTexto(hoy)); d.setDate(d.getDate() + n); return d; };

/** Primero lo que se ha pedido en el muro y tus fechas; luego los días que tiene libres y, para
 *  completar, los sábados que vienen. Por orden de calendario */
export function hojasPara({ hoy, pedidos = [], citas = [], estados, max = 6 }: {
    hoy: Date; pedidos?: string[]; citas?: Pick<Cita, 'fecha' | 'titulo' | 'tipo'>[]; estados?: ReadonlyMap<string, string>; max?: number;
}): Hoja[] {
    const vale = (f: string) => { const n = diasHasta(hoy, f); return n >= 0 && n < 370; };
    const finde = (f: string) => [5, 6].includes(dia(f).getDay());
    const tuyas = new Map(citas.filter(c => c.tipo !== 'tarea' && vale(c.fecha)).map(c => [c.fecha, c.titulo]));
    const libres = [...estados ?? []].filter(([f, e]) => e === 'available' && vale(f) && diasHasta(hoy, f) < 90).map(([f]) => f).sort();
    const sabados = Array.from({ length: 10 }, (_, i) => enTexto(mas(hoy, (6 - hoy.getDay() + 7) % 7 + i * 7)));
    const salen = new Set<string>();
    const mete = (fs: string[], cuantas: number) => { let n = 0; for (const f of fs) { if (salen.size >= max || n >= cuantas) return; if (!salen.has(f)) { salen.add(f); n++; } } };
    mete(pedidos.filter(vale), 3);
    mete([...tuyas.keys()].sort(), 2);
    mete([...libres.filter(finde), ...libres.filter(f => !finde(f))], 3);
    mete(sabados, max);
    return [...salen].sort().map(fecha => {
        const e = estados?.get(fecha);
        return { fecha, ...(tuyas.has(fecha) ? { tuya: tuyas.get(fecha) } : {}), ...(e === 'available' ? { estado: 'libre' as const } : e === 'occupied' || e === 'blocked' ? { estado: 'ocupado' as const } : {}) };
    });
}

/** «el sábado 2 de enero», para el botón y el mensaje */
export const elDiaDe = (fecha: string, corto = false) => {
    const d = dia(fecha);
    return `el ${d.toLocaleDateString('es-ES', { weekday: 'long' })} ${d.getDate()}${corto ? '' : ` de ${d.toLocaleDateString('es-ES', { month: 'long' })}`}`;
};
