import type { PropuestaBolo } from '../types';
import { taparContacto } from './fuga';

// Textos de una propuesta de bolo del chat (sin React)
export const fechaLarga = (f: string) => new Date(`${f}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
export const euros = (n: number) => `${n.toLocaleString('es-ES')} €`;

const cuandoDe = (p: PropuestaBolo) => `${fechaLarga(p.fecha).replace(',', '')}${p.hora ? `, ${p.hora}` : ''}`;
/** «Sáb 31 oct, 21:00. La Fragua. 600 €»: el trato en una línea */
export function resumenPropuesta(p: PropuestaBolo): string {
    const cuando = cuandoDe(p);
    return [cuando.charAt(0).toUpperCase() + cuando.slice(1), p.sitio === 'Por decir' ? '' : p.sitio, p.cache ? euros(p.cache) : 'Gratis'].filter(Boolean).join('. ');
}
/** «sáb 31 oct, 21:00, 600 €»: lo mismo donde no cabe el sitio. `sinDia`: el día ya se ve al lado */
export const enTira = (p: PropuestaBolo, sinDia = false) => [sinDia ? p.hora : cuandoDe(p), p.cache ? euros(p.cache).replace(' ', '\u00a0') : 'gratis'].filter(Boolean).join(', ');

/** La propuesta con teléfonos y emails tapados en sitio, duración y notas (antes de aceptarse) */
export function taparPropuesta(p: PropuestaBolo): PropuestaBolo {
    const t = (v: string) => taparContacto(v).texto;
    const out: PropuestaBolo = { ...p, sitio: t(p.sitio) };
    if (p.que) out.que = t(p.que);
    if (p.duracion) out.duracion = t(p.duracion);
    if (p.notas) out.notas = t(p.notas);
    return out;
}
