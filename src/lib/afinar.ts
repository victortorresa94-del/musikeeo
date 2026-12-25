// «Filtros»: lo que se puede apretar además de la búsqueda (precio, estilo, cuántos sois,
// estado…). Solo sale lo que existe de verdad en lo que hay publicado. La búsqueda ordena; esto sí esconde.
// Sin React ni Firebase (scripts/oferta/afinar.test.ts).
import type { Artist, Event, Listing, ListingCondition, ListingType } from '../types';
import type { ProviderConFoto } from '../services/explorarService';
import type { Falta } from '../config/faltas';
import { bolsaDe, casaChip, CHIPS_BOLO, norm, type ChipBolo } from '../components/bolos/tablon';
import { gentePara, type DatosOferta } from './oferta';

export type Formacion = 'solista' | 'duo' | '3-5' | '6+';
export type Extra = 'sonido' | 'viajan' | 'video';
export type Orden = 'encaja' | 'barato' | 'caro' | 'nuevo';

export interface Afinado {
    min: number | null; max: number | null;
    estilos: string[]; musicos: Formacion | null; extras: Extra[]; ideal: string[];
    servicios: string[]; trae: string[];
    tipo: ListingType | null; estado: ListingCondition[]; urge: boolean;
    clase: ChipBolo | null;
    orden: Orden;
}
export const SIN_AFINAR: Afinado = { min: null, max: null, estilos: [], musicos: null, extras: [], ideal: [], servicios: [], trae: [], tipo: null, estado: [], urge: false, clase: null, orden: 'encaja' };

export const FORMACIONES: { id: Formacion; nombre: string }[] = [{ id: 'solista', nombre: 'Uno' }, { id: 'duo', nombre: 'Dos' }, { id: '3-5', nombre: '3 a 5' }, { id: '6+', nombre: '6 o más' }];
export const EXTRAS: { id: Extra; nombre: string }[] = [{ id: 'sonido', nombre: 'Llevan su sonido' }, { id: 'viajan', nombre: 'Viajan fuera de su ciudad' }, { id: 'video', nombre: 'Con vídeo' }];
export const TIPOS: { id: ListingType; nombre: string }[] = [{ id: 'venta', nombre: 'Se vende' }, { id: 'alquiler', nombre: 'Se alquila' }, { id: 'prestamo', nombre: 'Se presta' }];
export const ESTADOS: { id: ListingCondition; nombre: string }[] = [{ id: 'nuevo', nombre: 'Nuevo' }, { id: 'como_nuevo', nombre: 'Como nuevo' }, { id: 'bueno', nombre: 'Bueno' }, { id: 'aceptable', nombre: 'Aceptable' }];
export const ORDENES: { id: Orden; nombre: string }[] = [{ id: 'encaja', nombre: 'Lo que más encaja' }, { id: 'barato', nombre: 'Más barato' }, { id: 'caro', nombre: 'Más caro' }, { id: 'nuevo', nombre: 'Lo último' }];
export const CLASES = CHIPS_BOLO.filter(c => c.id !== 'todos');

// ─── Lo que se sabe de cada artista ──────────────────────────────────────────
/** Llevan sonido: por etiqueta («equipo propio») o porque su ficha lo dice */
export function llevaSonido(a: Artist): boolean {
    if ((a.tags || []).some(t => /equipo propio|sonido propio|con sonido|pa propia/.test(norm(t)))) return true;
    const e = norm(a.ficha?.equipo || '');
    if (!e || /lo pone la sala|segun sala|no llev/.test(e)) return false;
    return /(sonido|equipo|\bpa\b)/.test(e) && /(llev|propi|incluid|traen|tienen)/.test(e);
}
export const viaja = (a: Artist) => !!a.ficha?.viaja || (a.tags || []).some(t => norm(t).startsWith('viaja'));
export const tieneVideo = (a: Artist) => !!a.clipUrl || (a.multimedia?.videos?.length ?? 0) > 0;
export function formacionDe(a: Artist): Formacion | null {
    const n = a.ficha?.musicos;
    return !n || n < 1 ? null : n === 1 ? 'solista' : n === 2 ? 'duo' : n <= 5 ? '3-5' : '6+';
}
const cumple = (a: Artist, e: Extra) => e === 'sonido' ? llevaSonido(a) : e === 'viajan' ? viaja(a) : tieneVideo(a);

// ─── Qué se puede afinar ─────────────────────────────────────────────────────
export interface Facetas {
    precios: number[]; estilos: string[]; formaciones: Formacion[]; extras: Extra[]; ideal: string[]; servicios: string[]; trae: string[];
    tipos: ListingType[]; estados: ListingCondition[]; urge: boolean; clases: ChipBolo[]; ordenes: Orden[];
}
const NADA: Facetas = { precios: [], estilos: [], formaciones: [], extras: [], ideal: [], servicios: [], trae: [], tipos: [], estados: [], urge: false, clases: [], ordenes: [] };

/** Los valores que más salen, con su forma original. Si todos dicen lo mismo, no hay nada que elegir */
function porFrecuencia(listas: (string[] | undefined)[], max = 12): string[] {
    const c = new Map<string, { v: string; n: number }>();
    for (const l of listas) for (const v of new Set((l || []).map(x => x.trim()).filter(Boolean))) { const k = norm(v), x = c.get(k); if (x) x.n++; else c.set(k, { v, n: 1 }); }
    return [...c.values()].filter(x => x.n < listas.length || listas.length === 1).sort((a, b) => b.n - a.n || a.v.localeCompare(b.v, 'es')).slice(0, max).map(x => x.v);
}
const algunos = <T,>(ids: T[], cosas: number, casan: (id: T) => number) => ids.filter(i => { const n = casan(i); return n > 0 && n < cosas; });
const precioAnuncio = (l: Listing) => l.type === 'prestamo' ? 0 : l.price;
const uidsDe = (f: Falta, d: DatosOferta) => new Set(gentePara(f, d).map(g => g.uid));
const anunciosDe = (f: Falta, d: DatosOferta) => d.anuncios.filter(l => (!f.mercado || f.mercado.includes(l.category)) && (!f.anuncio || f.anuncio.includes(l.type)));

export function facetasDe(f: Falta | undefined, d: DatosOferta): Facetas {
    if (!f || f.tipo === 'sala') return NADA;
    const ordenes = (precios: number[], fechas: (string | undefined)[]): Orden[] => ['encaja', ...(new Set(precios).size > 1 ? ['barato', 'caro'] as Orden[] : []), ...(fechas.filter(Boolean).length > 1 ? ['nuevo'] as Orden[] : [])];
    if (f.tipo === 'bolo') {
        const precios = d.bolos.map(e => e.price || 0).filter(n => n > 0), bolsas = d.bolos.map(bolsaDe);
        return { ...NADA, precios, clases: algunos(CLASES.map(c => c.id as ChipBolo), d.bolos.length, c => bolsas.filter(b => casaChip(b, c)).length) };
    }
    if (f.tipo === 'equipo') {
        const l = anunciosDe(f, d), precios = l.filter(x => x.type !== 'prestamo').map(x => x.price).filter(n => n > 0);
        return {
            ...NADA, precios, ordenes: ordenes(precios, l.map(x => x.createdAt)), urge: l.some(x => x.urgent) && l.some(x => !x.urgent),
            tipos: algunos(TIPOS.map(t => t.id), l.length, t => l.filter(x => x.type === t).length), estados: algunos(ESTADOS.map(e => e.id), l.length, e => l.filter(x => x.condition === e).length),
        };
    }
    const uids = uidsDe(f, d), a = d.artistas.filter(x => uids.has(x.userId)), t = f.papel === 'sonido' || f.id === 'estudio' ? d.tecnicos.filter(x => uids.has(x.userId)) : [];
    const precios = [...a, ...t].map(x => x.priceFrom || 0).filter(n => n > 0);
    return {
        ...NADA, precios, ordenes: ordenes(precios, [...a, ...t].map(x => x.createdAt)),
        estilos: porFrecuencia(a.map(x => x.genres)), ideal: porFrecuencia(a.map(x => x.ficha?.idealPara), 8), servicios: porFrecuencia(t.map(x => x.services)), trae: porFrecuencia(t.map(x => x.equipmentTypes), 8),
        formaciones: f.id === 'banda' || f.id === 'musico' ? algunos(FORMACIONES.map(x => x.id), a.length, x => a.filter(y => formacionDe(y) === x).length) : [],
        extras: algunos(EXTRAS.map(e => e.id), a.length, e => a.filter(x => cumple(x, e)).length),
    };
}
/** ¿Hay algo que afinar? Con menos de cuatro cosas, se ven todas de un vistazo */
export const sePuedeAfinar = (x: Facetas) => new Set(x.precios).size > 2 || [x.estilos, x.formaciones, x.extras, x.ideal, x.servicios, x.trae, x.tipos, x.estados, x.clases].some(l => l.length > 1);

// ─── Afinar ──────────────────────────────────────────────────────────────────
const contiene = (lista: string[] | undefined, v: string) => (lista || []).some(x => norm(x) === norm(v));
const enRango = (p: number | undefined, a: Afinado) => (a.min === null && a.max === null) || (!!p && (a.min === null || p >= a.min) && (a.max === null || p <= a.max));

function ordena<T>(l: T[], o: Orden, precio: (x: T) => number | undefined, alta: (x: T) => string | undefined): T[] {
    if (o === 'nuevo') return [...l].sort((x, y) => (alta(y) || '').localeCompare(alta(x) || ''));
    if (o !== 'barato' && o !== 'caro') return l;
    // Quien no dice precio, al final
    return [...l].sort((x, y) => { const a = precio(x), b = precio(y); return a == null || b == null ? Number(a == null) - Number(b == null) : o === 'barato' ? a - b : b - a; });
}

export function afinar(d: DatosOferta, a: Afinado, f: Falta | undefined): DatosOferta {
    if (!f || (a.orden === 'encaja' && !cuantosPuestos(a))) return d;
    const deArtista = (x: Artist) => enRango(x.priceFrom || undefined, a) && a.estilos.every(e => contiene(x.genres, e)) && (!a.musicos || formacionDe(x) === a.musicos) && a.extras.every(e => cumple(x, e)) && a.ideal.every(i => contiene(x.ficha?.idealPara, i));
    const deTecnico = (x: ProviderConFoto) => enRango(x.priceFrom || undefined, a) && a.servicios.every(s => contiene(x.services, s)) && a.trae.every(e => contiene(x.equipmentTypes, e));
    const deAnuncio = (l: Listing) => (!a.tipo || l.type === a.tipo) && (!a.estado.length || a.estado.includes(l.condition)) && (!a.urge || l.urgent) && ((a.min === null && a.max === null) || enRango(precioAnuncio(l) || (a.min === null ? 0.01 : 0), a));
    const deBolo = (e: Event) => enRango(e.price || undefined, a) && (!a.clase || casaChip(bolsaDe(e), a.clase));
    return {
        ...d,
        artistas: f.tipo === 'gente' ? ordena(d.artistas.filter(deArtista), a.orden, x => x.priceFrom || undefined, x => x.createdAt) : d.artistas,
        tecnicos: f.tipo === 'gente' ? ordena(d.tecnicos.filter(deTecnico), a.orden, x => x.priceFrom || undefined, x => x.createdAt) : d.tecnicos,
        anuncios: f.tipo === 'equipo' ? ordena(d.anuncios.filter(deAnuncio), a.orden, precioAnuncio, x => x.createdAt) : d.anuncios,
        bolos: f.tipo === 'bolo' ? d.bolos.filter(deBolo) : d.bolos,
    };
}

export const cuantosPuestos = (a: Afinado) => Number(a.min !== null || a.max !== null) + a.estilos.length + Number(!!a.musicos) + a.extras.length + a.ideal.length + a.servicios.length + a.trae.length + Number(!!a.tipo) + a.estado.length + Number(a.urge) + Number(!!a.clase);

// ─── En la dirección ─────────────────────────────────────────────────────────
const lista = (s: string | null) => (s || '').split(',').map(x => x.trim()).filter(Boolean);
const numero = (s: string | null) => { const n = Number(s); return s && Number.isFinite(n) && n >= 0 ? Math.round(n) : null; };
const uno = <T extends string>(s: string | null, de: { id: T }[]) => de.find(x => x.id === s)?.id ?? null;
export const leerAfinado = (p: URLSearchParams): Afinado => ({
    min: numero(p.get('min')), max: numero(p.get('max')), estilos: lista(p.get('estilo')), musicos: uno(p.get('sois'), FORMACIONES),
    extras: lista(p.get('extras')).flatMap(e => uno(e, EXTRAS) ?? []), ideal: lista(p.get('ideal')), servicios: lista(p.get('servicio')), trae: lista(p.get('trae')),
    tipo: uno(p.get('tipo'), TIPOS), estado: lista(p.get('estado')).flatMap(e => uno(e, ESTADOS) ?? []), urge: p.get('urge') === '1', clase: CLASES.find(c => c.id === p.get('clase'))?.id ?? null, orden: uno(p.get('orden'), ORDENES) ?? 'encaja',
});
export function escribirAfinado(a: Afinado, base?: URLSearchParams): URLSearchParams {
    const p = new URLSearchParams(base);
    const pon = (k: string, v: string | number | null | undefined) => { if (v || v === 0) p.set(k, String(v)); else p.delete(k); };
    pon('min', a.min); pon('max', a.max); pon('estilo', a.estilos.join(',')); pon('sois', a.musicos); pon('extras', a.extras.join(',')); pon('ideal', a.ideal.join(',')); pon('servicio', a.servicios.join(',')); pon('trae', a.trae.join(','));
    pon('tipo', a.tipo); pon('estado', a.estado.join(',')); pon('urge', a.urge ? 1 : null); pon('clase', a.clase); pon('orden', a.orden === 'encaja' ? null : a.orden);
    return p;
}
