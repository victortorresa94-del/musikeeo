// Los bolos por fechas: en qué grupo cae cada uno y los próximos findes. Sin React ni Firebase
// (scripts/bolos/tablon.test.ts).
import { fechaDe, mesCorto } from '../components/bolos/tablon';
import { dia, diasHasta, enTexto, esEsteFinde } from './dias';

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
