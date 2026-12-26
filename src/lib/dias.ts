// Los días, contados como los cuenta la gente: «Hoy», «El sábado», «El 3 de enero», «este finde».
// Sin React ni Firebase (scripts/dias/dias.test.ts).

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

/** Hace cuánto llegó algo, como en los mensajes: «14:05» si es de hoy, «ayer», «lun» o «12 sep» */
export function haceNada(ts: number, hoy: Date): string {
    const d = new Date(ts), n = -diasHasta(hoy, enTexto(d));
    if (n <= 0) return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    return n === 1 ? 'ayer' : d.toLocaleDateString('es-ES', n < 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' });
}

/** ¿Cae en el fin de semana que viene (o en este, si ya es viernes)? Viernes, sábado y domingo */
export function esEsteFinde(hoy: Date, s: string): boolean {
    const n = diasHasta(hoy, s);
    const w = hoy.getDay();                         // 0 domingo … 6 sábado
    const alDomingo = (7 - w) % 7;
    const alViernes = Math.max(0, alDomingo - 2);
    return n >= alViernes && n <= alDomingo;
}
