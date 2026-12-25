// Lo que un bolo cuenta de más (el sonido, el viaje, dónde se toca) y cómo se lee. Se guarda en `detalles`.
import type { DetallesBolo } from '../types';

/** Lo que pedían los bolos de antes en sus etiquetas (los de ahora lo dicen en `falta` y `pide`) */
export const TODAS_NECESIDADES: string[] = ['Banda', 'Cantante', 'DJ', 'Música para ceremonia', 'Técnico de sonido', 'Sonido y luces', 'Solista', 'Mariachi', 'Jazz Trío', 'Orquesta', 'Otro'];
export const ETIQUETA_NEGOCIABLE = 'Negociable';

/** 1500 → «1.500» (es-ES no agrupa los de cuatro cifras) */
export const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// `pastilla` es lo que elige quien publica; `texto`, lo que lee el músico en la ficha del bolo
export const SONIDO_BOLO: { valor: NonNullable<DetallesBolo['sonido']>; pastilla: string; texto: string }[] = [
    { valor: 'incluido', pastilla: 'Equipo y técnico', texto: 'Equipo y técnico incluidos' },
    { valor: 'sin_tecnico', pastilla: 'Equipo, sin técnico', texto: 'Hay equipo, pero sin técnico' },
    { valor: 'lo_trae_la_banda', pastilla: 'Lo trae el artista', texto: 'Lo trae el artista' },
];

export const DESPLAZAMIENTO_BOLO: { valor: NonNullable<DetallesBolo['desplazamiento']>; pastilla: string; texto: string }[] = [
    { valor: 'incluido', pastilla: 'Incluido', texto: 'Incluido en el precio' },
    { valor: 'aparte', pastilla: 'Se paga aparte', texto: 'Se paga aparte' },
    { valor: 'no_aplica', pastilla: 'No aplica', texto: 'No aplica' },
];

export const ESPACIO_BOLO: { valor: NonNullable<DetallesBolo['espacio']>; pastilla: string; texto: string }[] = [
    { valor: 'interior', pastilla: 'Interior', texto: 'Interior' },
    { valor: 'exterior', pastilla: 'Exterior', texto: 'Exterior' },
];

const TEXTOS_DETALLE = ['formato', 'duracion', 'repertorio', 'escenario', 'parking', 'comida', 'pago', 'lugar'] as const;

/** `detalles` con solo lo que está relleno y bien formado (Firestore no admite undefined).
 *  Sin nada, undefined: entonces el bolo se guarda sin `detalles` */
export function limpiaDetalles(d?: DetallesBolo | null): DetallesBolo | undefined {
    if (!d || typeof d !== 'object') return undefined;
    const out: DetallesBolo = {};
    for (const k of TEXTOS_DETALLE) {
        const v = typeof d[k] === 'string' ? d[k]!.trim() : '';
        if (v) out[k] = v;
    }
    if (typeof d.llegada === 'string' && /^\d{2}:\d{2}$/.test(d.llegada)) out.llegada = d.llegada;
    if (typeof d.cierra === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.cierra)) out.cierra = d.cierra;
    const invitados = Math.round(Number(d.invitados));
    if (Number.isFinite(invitados) && invitados > 0) out.invitados = invitados;
    const sonido = SONIDO_BOLO.find(o => o.valor === d.sonido);
    if (sonido) out.sonido = sonido.valor;
    const desplazamiento = DESPLAZAMIENTO_BOLO.find(o => o.valor === d.desplazamiento);
    if (desplazamiento) out.desplazamiento = desplazamiento.valor;
    const espacio = ESPACIO_BOLO.find(o => o.valor === d.espacio);
    if (espacio) out.espacio = espacio.valor;
    return Object.keys(out).length ? out : undefined;
}
