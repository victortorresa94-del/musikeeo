// Colgar algo en el muro: la frase que se rellena («Busco una banda para una boda el sábado 2 en Sitges
// y pago 1.500 €») y lo que sale de ella. La leen la pantalla de colgar y el cartel de la web, que deja
// aquí lo escrito. Sin React ni Firebase (scripts/muro/colgar.test.ts).
import type { DetallesBolo, Event, Listing, ListingCategory, ListingCondition, ListingType, RentalUnit } from '../types';
import type { Papel } from '../types/cancionero';
import { FALTAS, faltaDe, faltaDePapel, type Falta } from '../config/faltas';
import { ciudadCorta, norm, palabras, raiz } from '../components/bolos/tablon';
import { PAPELES_COLOR, type ColorPapel } from './carteles';
import { papelDe } from './escenario';
import { leerFrase } from './frase';
import { dia, diasHasta, enTexto } from './portada';
import { mayuscula, minuscula } from './texto';

export type Clase = 'bolo' | 'grupo' | 'equipo';

/** Un bolo o un «se busca». Lo que aún no se ha dicho va vacío (el precio, `null`) */
export interface Borrador {
    /** El id de config/faltas, si se reconoce, y cómo lo ha dicho: «una banda de rumba» */
    falta: string; pide: string;
    /** Para qué es: «una boda», «mi grupo de rumba» */
    motivo: string;
    /** AAAA-MM-DD, HH:MM; `sinDia`: aún no hay fecha o da igual */
    dia: string; hora: string; sinDia: boolean;
    donde: string;
    /** 0: se habla */
    precio: number | null; negociable: boolean;
    /** Si no se escribe, sale solo de la frase */
    titulo: string;
    cuenta: string; detalles: DetallesBolo; color: ColorPapel | '';
}
/** Equipo que se vende, se alquila o se presta */
export interface BorradorEquipo {
    trato: ListingType; cosa: string; categoria: ListingCategory | '';
    precio: number | null; unidad: RentalUnit; donde: string;
    estado: ListingCondition; cuenta: string; urge: boolean;
}
export interface Borradores { bolo: Borrador; grupo: Borrador; equipo: BorradorEquipo }

export const EN_BLANCO: Borrador = { falta: '', pide: '', motivo: '', dia: '', hora: '', sinDia: false, donde: '', precio: null, negociable: false, titulo: '', cuenta: '', detalles: {}, color: '' };
export const BORRADORES: Borradores = {
    bolo: EN_BLANCO,
    grupo: { ...EN_BLANCO, motivo: 'mi grupo', sinDia: true, precio: 0 },
    equipo: { trato: 'venta', cosa: '', categoria: '', precio: null, unidad: 'dia', donde: '', estado: 'bueno', cuenta: '', urge: false },
};

/** El color con el que sale un cartel nuevo: cada vez uno, para que la pared no sea toda igual */
export function otroColor(antes?: ColorPapel | '', n = Math.random()): ColorPapel {
    const hay = (Object.keys(PAPELES_COLOR) as ColorPapel[]).filter(c => c !== antes && c !== 'crema');
    return hay[Math.floor(n * hay.length)];
}

// ─── Guardado a medias ───────────────────────────────────────────────────────
const CLAVE = 'musikeeo-colgar-v1';
export function leerBorradores(): Borradores {
    try {
        const g = JSON.parse(localStorage.getItem(CLAVE) || '{}');
        return { bolo: { ...BORRADORES.bolo, ...g.bolo }, grupo: { ...BORRADORES.grupo, ...g.grupo }, equipo: { ...BORRADORES.equipo, ...g.equipo } };
    } catch { return BORRADORES; }
}
export function guardarBorradores(b: Borradores) {
    try { localStorage.setItem(CLAVE, JSON.stringify(b)); } catch { /* sin almacenamiento: vive mientras no se cierre */ }
}

// ─── Lo que se escribe a mano ────────────────────────────────────────────────
const ARTICULO = /^(un|una|unos|unas|el|la|los|las|mi|mis|nuestro|nuestra|algo de) /i;
export const sinArticulo = (s: string) => s.trim().replace(ARTICULO, '');
/** «banda de rumba» → «una banda de rumba»; «altavoces» y «guitarra y cajón» se quedan igual */
function conArticulo(s: string, que?: Falta): string {
    if (ARTICULO.test(s) || / y /.test(s)) return minuscula(s);
    const suyo = que && /^(un|una) /.exec(que.nombre)?.[1], w = norm(s.split(' ')[0]);
    if (suyo) return `${suyo} ${minuscula(s)}`;
    if (/s$/.test(w)) return minuscula(s);
    return `${/(cion|sion|dad|tad|umbre|noche|voz)$|a$/.test(w) && !/(ema|ama|dia|mapa)$/.test(w) ? 'una' : 'un'} ${minuscula(s)}`;
}
/** «Inauguración» → «una inauguración»; «mi bar», «Nochevieja», «grabar un disco» y «esta noche» se quedan igual */
export function decirMotivo(t: string): string {
    const s = t.trim().replace(/\s+/g, ' ').replace(/^para /i, '');
    if (!s || /^(nochevieja|san |sant |navidad|reyes|carnaval)/i.test(s)) return s;
    const verbo = /^[a-zñ]{2,}(ar|er|ir)(se)?\b/.test(norm(s)) && !/^(taller|hogar|lugar|altar|bazar|alquiler|mujer)\b/.test(norm(s));
    return verbo || /^(est[eao]s? |hoy|mañana|dentro de)/i.test(s) ? minuscula(s) : conArticulo(s);
}

/** Para una boda, «guitarra» es quien la toca */
const QUIEN_LO_TOCA: Record<string, string> = { guitarra: 'guitarrista', teclado: 'teclista', bateria: 'baterista', cuerdas: 'violinista' };
/** «bajista el sábado en Girona» → qué se busca y, si lo dice, qué día y dónde */
export function leerPide(texto: string, hoy: Date, ciudades: string[] = [], clase: Clase = 'grupo'): Partial<Borrador> {
    const t = texto.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '').replace(/^(se busca|busco|buscamos|necesito|necesitamos|me falta|nos falta|quiero) /i, '');
    if (!t) return {};
    const f = leerFrase(t, hoy, ciudades), falta = (clase === 'bolo' && QUIEN_LO_TOCA[f.falta]) || f.falta, que = faltaDe(falta), conDia = /^\d{4}-\d{2}-\d{2}$/.test(f.cuando);
    // Con el día o el sitio dentro, se queda solo lo que se pide
    const pide = conDia || f.donde ? [que?.nombre, f.q].filter(Boolean).join(' ') || t : t;
    return { falta, pide: conArticulo(pide, f.falta === falta ? que : undefined), ...(conDia ? { dia: f.cuando, sinDia: false } : {}), ...(f.donde ? { donde: f.donde } : {}) };
}

/** Para qué suele ser, y así sale en la frase */
export const MOTIVOS: Record<'bolo' | 'grupo', string[]> = {
    bolo: ['una boda', 'un cumpleaños', 'mi bar', 'una cena de empresa', 'la fiesta mayor', 'un concierto', 'un restaurante', 'un hotel', 'un festival', 'una jam'],
    grupo: ['mi grupo', 'un bolo', 'una gira', 'grabar un disco', 'un proyecto nuevo', 'ensayar', 'una jam', 'esta noche'],
};
const TIPOS: [Event['type'], RegExp][] = [
    ['Boda / Social', /boda|ceremonia|comunion|bautizo|pedida/], ['Jam', /\bjam\b/], ['Festival', /festival|fiesta mayor|fiestas de|feria|plaza|verbena|carpa/],
    ['Residencia / Bar', /\bbar\b|restaurante|hotel|terraza|vermut|chiringuito|\bpub\b|cafe|masia|bodega/], ['Gig', /concierto|\bsala\b|gira|teatro|bolo|club/],
    ['Evento Privado', /cumple|empresa|cena|aniversario|privad|fiesta|despedida|jubilacion/],
];
const tipoDe = (motivo: string): Event['type'] => TIPOS.find(([, re]) => re.test(norm(motivo)))?.[0] ?? 'Otro';

const etiquetaDe = (f: Falta) => mayuscula(f.papel ? papelDe(f.papel).quien : sinArticulo(f.nombre));
const HUECAS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'para', 'con', 'que', 'en', 'un', 'una', 'y', 'o', 'a', 'mi', 'algo', 'buen', 'buena', 'toque', 'cante', 'sepa']);
/** Por qué palabras se encontrará: lo que se busca y lo que lo acompaña («rumba») */
function etiquetasDe(b: Borrador): string[] {
    const f = faltaDe(b.falta), suyas = new Set(f ? [f.nombre, f.id, f.varios, ...(f.dicho || []), ...(f.palabras || []), ...(f.papel ? papelDe(f.papel).palabras : [])].flatMap(palabras).flatMap(w => [w, raiz(w)]) : []);
    const resto = sinArticulo(b.pide).split(/[\s,]+/).filter(w => w.length > 2 && !HUECAS.has(norm(w)) && !suyas.has(norm(w)) && !suyas.has(raiz(norm(w))));
    // «Algo de alquiler» no dice qué es: manda lo que se ha escrito
    const suelta = !f || f.id === 'alquiler' || f.id === 'equipo';
    return [...new Set([suelta ? mayuscula(sinArticulo(b.pide)) : etiquetaDe(f), ...(suelta ? [] : resto.map(mayuscula)), ...(b.negociable && b.precio ? ['Negociable'] : [])])].filter(Boolean);
}

/** El titular que sale solo: «Banda de rumba para boda en Sitges», «Bajista para grupo de rumba» */
export function tituloDe(b: Borrador, clase: 'bolo' | 'grupo'): string {
    if (!b.pide) return '';
    const motivo = sinArticulo(b.motivo), ciudad = ciudadCorta(b.donde);
    return mayuscula([sinArticulo(b.pide), motivo && motivo !== 'grupo' && !(clase === 'grupo' && b.motivo === 'esta noche') && `para ${motivo}`, clase === 'bolo' && ciudad && `en ${ciudad}`].filter(Boolean).join(' '));
}

// ─── Lo que falta por decir ──────────────────────────────────────────────────
export type Hueco = 'que' | 'motivo' | 'cuando' | 'donde' | 'cuanto';
export function faltaDecir(b: Borradores, clase: Clase): Hueco[] {
    const x = b[clase], f: Hueco[] = [];
    if (clase === 'equipo') {
        const e = b.equipo;
        if (!e.cosa.trim()) f.push('que');
        if (e.trato !== 'prestamo' && e.precio === null) f.push('cuanto');
    } else {
        const e = b[clase];
        if (!e.pide.trim()) f.push('que');
        if (!e.motivo.trim()) f.push('motivo');
        if (!e.dia && !e.sinDia) f.push('cuando');
    }
    if (!x.donde.trim()) f.push('donde');
    if (clase === 'bolo' && b.bolo.precio === null) f.push('cuanto');
    return f;
}

// ─── De la frase al papel ────────────────────────────────────────────────────
/** Cuánto sigue colgado lo que no tiene fecha */
const DIAS_COLGADO = 60;
export type DeQuien = { uid: string; nombre: string };

/** El bolo (o el «se busca») tal como se guarda: solo con lo que se ha dicho, que Firestore no quiere `undefined` */
export function eventoDe(b: Borrador, clase: 'bolo' | 'grupo', de: DeQuien, hoy: Date): Omit<Event, 'id'> {
    const hasta = new Date(hoy); hasta.setDate(hasta.getDate() + DIAS_COLGADO);
    const suelto = b.sinDia || !b.dia, detalles = Object.keys(b.detalles).length ? { detalles: b.detalles } : {};
    return {
        title: (b.titulo.trim() || tituloDe(b, clase)).slice(0, 120), description: b.cuenta.trim(),
        date: suelto ? enTexto(hasta) : `${b.dia}${b.hora ? `T${b.hora}` : ''}`, location: b.donde.trim(), type: tipoDe(b.motivo),
        organizerId: de.uid, organizerName: de.nombre, tags: etiquetasDe(b),
        ...(b.precio ? { price: b.precio } : {}), ...detalles,
        ...(clase === 'grupo' ? { para: 'grupo' as const } : {}), ...(suelto ? { sinDia: true as const } : {}),
        ...(b.falta ? { falta: b.falta } : {}), ...(b.pide ? { pide: b.pide } : {}), ...(b.motivo ? { motivo: b.motivo } : {}), ...(b.color ? { papel: b.color } : {}),
    };
}
/** De vuelta a la frase, para retocarlo */
export function borradorDe(e: Event, falta?: string): Borrador {
    const con = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/.exec(e.date || '');
    const b: Borrador = {
        ...EN_BLANCO, falta: e.falta ?? falta ?? '', pide: e.pide ?? faltaDe(e.falta ?? falta)?.nombre ?? '', motivo: e.motivo ?? (e.para === 'grupo' ? 'mi grupo' : MOTIVO_DE[norm(e.type || '')] ?? 'un bolo'),
        dia: e.sinDia ? '' : (e.date || '').slice(0, 10), hora: e.sinDia ? '' : con?.[1] ?? '', sinDia: !!e.sinDia, donde: e.location || '', precio: e.price || 0,
        negociable: (e.tags || []).some(t => norm(t) === 'negociable'), cuenta: e.description || '', detalles: e.detalles ?? {}, color: e.papel ?? '',
    };
    return { ...b, titulo: e.title === tituloDe(b, e.para ?? 'bolo') ? '' : e.title };
}
const MOTIVO_DE: Record<string, string> = { 'boda / social': 'una boda', 'evento privado': 'una fiesta', 'residencia / bar': 'un bar', festival: 'un festival', jam: 'una jam', gig: 'un concierto', session: 'una sesión' };

// ─── El equipo ───────────────────────────────────────────────────────────────
export const TRATOS: { id: ListingType; verbo: string; que: string }[] = [
    { id: 'venta', verbo: 'Vendo', que: 'Se lo queda para siempre' }, { id: 'alquiler', verbo: 'Alquilo', que: 'Lo usa unos días y te lo devuelve' }, { id: 'prestamo', verbo: 'Presto', que: 'Gratis, entre músicos' },
];
export const LAPSOS: { id: RentalUnit; nombre: string }[] = [{ id: 'dia', nombre: 'Al día' }, { id: 'semana', nombre: 'A la semana' }, { id: 'total', nombre: 'En total' }];
export const ESTADOS: { id: ListingCondition; nombre: string }[] = [{ id: 'nuevo', nombre: 'Nuevo' }, { id: 'como_nuevo', nombre: 'Como nuevo' }, { id: 'bueno', nombre: 'En buen estado' }, { id: 'aceptable', nombre: 'Con batalla' }];
export const CATEGORIAS: { id: ListingCategory; nombre: string; palabras: string[] }[] = [
    { id: 'pa_sonido', nombre: 'Altavoces y sonido', palabras: ['altavoz', 'altavoces', 'pa', 'mesa', 'ampli', 'amplificador', 'monitor', 'monitores', 'subgrave', 'subwoofer', 'etapa', 'marshall', 'vox', 'yamaha dxr', 'qsc', 'jbl', 'in ear', 'cabezal', 'pantalla'] },
    { id: 'bajos', nombre: 'Bajos', palabras: ['bajo', 'precision', 'jazz bass', 'contrabajo', 'music man'] },
    { id: 'guitarras', nombre: 'Guitarras', palabras: ['guitarra', 'telecaster', 'stratocaster', 'strato', 'tele', 'les paul', 'gibson', 'fender', 'ibanez', 'taylor', 'martin', 'ukelele', 'alhambra', 'acustica', 'española', 'flamenca'] },
    { id: 'teclados', nombre: 'Teclados', palabras: ['teclado', 'piano', 'sinte', 'sintetizador', 'nord', 'korg', 'roland', 'moog', 'organo', 'acordeon', 'controlador'] },
    { id: 'bateria', nombre: 'Batería y percusión', palabras: ['bateria', 'platos', 'plato', 'caja', 'bombo', 'cajon', 'congas', 'bongos', 'charles', 'zildjian', 'pedal de bombo'] },
    { id: 'cuerdas', nombre: 'Violines y cuerda', palabras: ['violin', 'viola', 'chelo', 'violonchelo', 'arco'] },
    { id: 'viento', nombre: 'Viento', palabras: ['saxo', 'saxofon', 'trompeta', 'flauta', 'clarinete', 'trombon', 'armonica'] },
    { id: 'recording', nombre: 'Micros y grabación', palabras: ['micro', 'microfono', 'interfaz', 'tarjeta de sonido', 'shure', 'neumann', 'grabadora', 'previo', 'focusrite'] },
    { id: 'iluminacion', nombre: 'Luces', palabras: ['luces', 'foco', 'focos', 'led', 'laser', 'humo'] },
    { id: 'accesorios', nombre: 'Accesorios', palabras: ['cable', 'correa', 'funda', 'soporte', 'atril', 'pedal', 'pedalera', 'pua', 'cuerdas', 'cejilla', 'pie de micro', 'estuche', 'banqueta'] },
    { id: 'partituras', nombre: 'Partituras', palabras: ['partitura', 'partituras', 'libro', 'metodo'] },
    { id: 'otros', nombre: 'Otra cosa', palabras: [] },
];
// Una marca o un apellido no dicen qué es si ya hay una palabra que sí («ampli Fender»)
const MARCAS = new Set(['fender', 'gibson', 'yamaha dxr', 'roland', 'korg', 'vox', 'marshall', 'ibanez', 'martin', 'taylor', 'shure', 'nord', 'acustica', 'espanola', 'flamenca']);
/** «Fender Telecaster 2015» → guitarras. Manda lo que se dice primero: una funda de guitarra es una funda */
export function categoriaDe(cosa: string): ListingCategory {
    const t = ` ${palabras(cosa).map(raiz).join(' ')} `;
    return CATEGORIAS.flatMap(c => c.palabras.map(p => ({ id: c.id, p: norm(p), en: t.indexOf(` ${palabras(p).map(raiz).join(' ')} `) }))).filter(x => x.en >= 0)
        .sort((a, b) => Number(MARCAS.has(a.p)) - Number(MARCAS.has(b.p)) || a.en - b.en || b.p.length - a.p.length)[0]?.id ?? 'otros';
}

export function anuncioDe(b: BorradorEquipo, de: DeQuien & { foto?: string | null }, fotos: string[], ahora = new Date().toISOString()): Omit<Listing, 'id' | 'priceUnit' | 'userAvatar'> & { priceUnit: RentalUnit | null; userAvatar: string | null } {
    return {
        userId: de.uid, userName: de.nombre, userAvatar: de.foto || null, userLocation: b.donde.trim(),
        title: b.cosa.trim().replace(/\s+/g, ' ').slice(0, 80), description: b.cuenta.trim().slice(0, 600), category: b.categoria || categoriaDe(b.cosa), condition: b.estado,
        type: b.trato, price: b.trato === 'prestamo' ? 0 : b.precio ?? 0, priceUnit: b.trato === 'alquiler' ? b.unidad : null,
        urgent: b.urge, available: true, images: fotos, views: 0, createdAt: ahora, updatedAt: ahora,
    };
}

// ─── Lo que llega de otra pantalla ───────────────────────────────────────────
/** /publicar?para=grupo&falta=bajista&dia=2027-01-02&donde=Girona (el muro, el escenario),
 *  /publicar?pide=una banda de rumba&motivo=una boda&donde=Sitges o /market/create?cosa=mi ampli (la web) */
export function conParametros(b: Borradores, clase: Clase, p: URLSearchParams, hoy: Date): Borradores {
    const de = (k: string) => (p.get(k) ?? '').trim().slice(0, 80), donde = de('donde');
    if (clase === 'equipo') {
        const cosa = de('cosa'), trato = TRATOS.find(t => t.id === de('trato'))?.id;
        const cambio: Partial<BorradorEquipo> = { ...(cosa ? { cosa: mayuscula(sinArticulo(cosa)), categoria: '' } : {}), ...(trato ? { trato } : {}), ...(donde ? { donde } : {}) };
        return Object.keys(cambio).length ? { ...b, equipo: { ...b.equipo, ...cambio } } : b;
    }
    const papel = de('papel'), que = faltaDe(de('falta')) ?? (papel ? faltaDePapel(papel as Papel) : undefined), d = de('dia'), motivo = decirMotivo(de('motivo'));
    const cambio: Partial<Borrador> = {
        ...(de('pide') ? { ...leerPide(de('pide'), hoy, [], clase), ...(que ? { falta: que.id } : {}), titulo: '' } : que ? { falta: que.id, pide: que.nombre, titulo: '' } : {}),
        ...(motivo ? { motivo, ...(motivo === 'esta noche' ? { dia: enTexto(hoy), sinDia: false } : {}) } : {}),
        ...(/^\d{4}-\d{2}-\d{2}$/.test(d) && diasHasta(hoy, d) >= 0 ? { dia: d, sinDia: false } : {}), ...(donde ? { donde } : {}),
        ...(de('color') in PAPELES_COLOR ? { color: de('color') as ColorPapel } : {}),
    };
    return Object.keys(cambio).length ? { ...b, [clase]: { ...b[clase], ...cambio } } : b;
}

/** Lo que ha preparado Rodrigo en el chat */
export function deRodrigo(d: { title?: string; date?: string; time?: string; location?: string; description?: string; type?: string; genres?: string[]; budget?: string }, hoy: Date): Borrador {
    const f = leerPide([...(d.genres || []).slice(0, 1), d.title].filter(Boolean).join(' '), hoy), que = faltaDe(f.falta) ?? FALTAS[0], fecha = (d.date || '').slice(0, 10), tipo = norm(d.type || '');
    return {
        ...EN_BLANCO, falta: que.id, pide: que.nombre, motivo: MOTIVO_DE[tipo] ?? (/boda/.test(norm(d.title || '')) ? 'una boda' : 'un concierto'), titulo: (d.title || '').trim(),
        dia: /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : '', hora: /^\d{1,2}:\d{2}/.test(d.time || '') ? d.time!.padStart(5, '0').slice(0, 5) : '', donde: d.location || '',
        precio: Number(String(d.budget || '').replace(/[^\d]/g, '')) || null, cuenta: d.description || '',
    };
}

/** «el sábado 2 de enero, 21:00», para el hueco de la frase */
export function decirDia(b: Pick<Borrador, 'dia' | 'hora' | 'sinDia'>, hoy: Date): string {
    if (!b.dia) return b.sinDia ? 'cuando sea' : '';
    const n = diasHasta(hoy, b.dia), d = dia(b.dia), semana = d.toLocaleDateString('es-ES', { weekday: 'long' }), lejos = n > 40;
    const que = n === 0 ? 'hoy' : n === 1 ? 'mañana' : b.dia.endsWith('-12-31') ? 'en Nochevieja' : `el ${lejos ? '' : `${semana} `}${d.getDate()}${lejos || d.getMonth() !== hoy.getMonth() ? ` de ${d.toLocaleDateString('es-ES', { month: 'long' })}` : ''}`;
    return `${que}${b.hora ? `, a las ${b.hora}` : ''}`;
}
