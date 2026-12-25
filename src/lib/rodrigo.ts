// Rodrigo: lo que se le pide y lo que contesta. El modelo escribe texto y, entre corchetes, lo que ha
// visto en el muro o lo que deja escrito; aquí se lee. De lo que encuentra solo vale el enlace: lo demás
// se pinta con lo que hay guardado de verdad, así no puede colar a nadie que no exista.
// Sin React ni Firebase (scripts/rodrigo/rodrigo.test.ts).
import type { ListingCondition, ListingType, RentalUnit } from '../types';
import { norm } from '../components/bolos/tablon';
import { BORRADORES, CATEGORIAS, categoriaDe, decirMotivo, EN_BLANCO, ESTADOS, leerPide, otroColor, TRATOS, type Borrador, type BorradorEquipo } from './colgar';
import { faltaDe } from '../config/faltas';
import { decirCuando, FRASE_VACIA, leerFrase, type Frase } from './frase';
import { comoSeDice, palabrasPara } from './miFicha';
import { componer, type DatosMuro, type Pieza } from './muro';
import { mayuscula, minuscula } from './texto';

export interface Hallazgo { a: string; porque: string }
/** Lo que Rodrigo escribe de un músico, para su ficha */
export interface FichaEscrita { nombre: string; que: string[]; estilos: string[]; ciudad: string; bio: string; desde: number | null }
export type Preparado = { clase: 'bolo' | 'grupo'; b: Borrador } | { clase: 'equipo'; b: BorradorEquipo } | { clase: 'ficha'; f: FichaEscrita };
export interface Respuesta { texto: string; hallazgos: Hallazgo[]; preparado?: Preparado }

const ETIQUETAS = 'ARTISTA|T[EÉ]CNICO|SALA|BOLO|EQUIPO', TODAS = `${ETIQUETAS}|PUBLISH_EVENT|CREAR_ANUNCIO|CREAR_PERFIL`;
const bloques = (t: string, etiqueta: string) => [...t.matchAll(new RegExp(`\\[(${etiqueta})\\]([\\s\\S]*?)\\[\\/(?:${etiqueta})\\]`, 'g'))].map(m => m[2]);
/** Lo que pone detrás de «Título:», aunque venga en negrita o con un guion delante. Vacío, si no lo dice */
function campo(bloque: string, ...nombres: string[]): string {
    for (const n of nombres) {
        const v = new RegExp(`^[ \\t]*[-•*]*[ \\t]*\\**${n}\\**[ \\t]*:\\**[ \\t]*(.*)$`, 'im').exec(bloque)?.[1].replace(/\*+/g, '').trim() ?? '';
        if (v && !/^(vac[ií]o|ninguno|sin (fecha|hora|precio)|a consultar|n\/?a|-+)\.?$/i.test(v) && !/^\{.*\}$/.test(v)) return v;
    }
    return '';
}
const enLista = (v: string) => v.split(/,| y /).map(x => x.trim()).filter(Boolean);
const cifra = (v: string) => { const n = Number(v.replace(/\.(?=\d{3})/g, '').replace(/,\d+$/, '').replace(/[^\d]/g, '')); return n > 0 ? n : null; };
const deEstos = <T extends string>(v: string, hay: readonly T[], si: T): T => { const k = norm(v).replace(/\s+/g, '_'); return hay.find(x => k.startsWith(x)) ?? si; };

const DE_MI_GRUPO = /\b(grupo|banda|proyecto|ensay|gira|grabar)/;

/** Un bolo o un «se busca», en la misma frase que se rellena a mano (lib/colgar) */
function boloDe(bloque: string, hoy: Date): Preparado {
    const titulo = campo(bloque, 'Título'), busca = campo(bloque, 'Busca') || titulo.replace(/ (para|en) .*$/i, ''), motivo = decirMotivo(campo(bloque, 'Para') || (/boda/i.test(titulo) ? 'una boda' : ''));
    const clase = DE_MI_GRUPO.test(norm(motivo)) ? 'grupo' : 'bolo', fecha = campo(bloque, 'Fecha').slice(0, 10), hora = campo(bloque, 'Hora');
    const dia = /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : '', leido = leerPide(busca, hoy, [], clase);
    return { clase, b: {
        ...EN_BLANCO, falta: leido.falta ?? '', pide: leido.pide ?? busca, motivo: motivo || (clase === 'grupo' ? 'mi grupo' : 'un concierto'), titulo,
        dia, hora: dia && /^\d{1,2}:\d{2}/.test(hora) ? hora.padStart(5, '0').slice(0, 5) : '', sinDia: !dia && clase === 'grupo', donde: campo(bloque, 'Ubicación', 'Ciudad'),
        precio: cifra(campo(bloque, 'Presupuesto', 'Caché')) ?? (clase === 'grupo' ? 0 : null), cuenta: campo(bloque, 'Descripción'),
    } };
}
function equipoDe(bloque: string): Preparado {
    const cosa = campo(bloque, 'Título'), trato = deEstos<ListingType>(campo(bloque, 'Tipo'), TRATOS.map(t => t.id), 'venta'), dicha = deEstos(campo(bloque, 'Categoría'), CATEGORIAS.map(c => c.id), 'otros');
    return { clase: 'equipo', b: {
        ...BORRADORES.equipo, trato, cosa, categoria: dicha === 'otros' ? categoriaDe(cosa) : dicha, precio: trato === 'prestamo' ? 0 : cifra(campo(bloque, 'Precio')), unidad: deEstos<RentalUnit>(campo(bloque, 'Unidad'), ['dia', 'semana', 'total'], 'dia'),
        donde: campo(bloque, 'Ciudad'), estado: deEstos<ListingCondition>(campo(bloque, 'Estado'), ['como_nuevo', ...ESTADOS.map(e => e.id)], 'bueno'), cuenta: campo(bloque, 'Descripción'), urge: /^(s[ií]|true|urgente)/i.test(campo(bloque, 'Urgente')),
    } };
}
function fichaDe(bloque: string): Preparado {
    // Lo que toca, con las mismas palabras que se rodean en la ficha: así se le encuentra luego
    const hay = palabrasPara('musico', []), que = enLista(campo(bloque, 'Qué toca', 'Formato')).map(x => { const k = norm(x).replace(/^(un|una) /, ''); return hay.find(p => norm(p.guarda) === k || norm(p.dice).replace(/^una /, '') === k)?.guarda ?? x.toLowerCase(); });
    return { clase: 'ficha', f: { nombre: campo(bloque, 'Nombre artístico', 'Nombre'), que, estilos: enLista(campo(bloque, 'Estilos', 'Géneros')).map(comoSeDice), ciudad: campo(bloque, 'Ciudad'), bio: campo(bloque, 'Bio'), desde: cifra(campo(bloque, 'Precio desde')) } };
}

/** De lo que escribe el modelo, a lo que se enseña */
export function leerRespuesta(crudo: string, hoy: Date): Respuesta {
    const hallazgos = [...new Map(bloques(crudo, ETIQUETAS).flatMap((b): [string, Hallazgo][] => {
        const a = /\/(artist|profile|eventos|market)\/[\w-]+/.exec(campo(b, 'Link', 'Enlace') || b)?.[0];
        return a ? [[a, { a, porque: campo(b, 'Por qué encaja').replace(/[.\s]+$/, '') }]] : [];
    })).values()].slice(0, 4);
    const [bolo] = bloques(crudo, 'PUBLISH_EVENT'), [equipo] = bloques(crudo, 'CREAR_ANUNCIO'), [ficha] = bloques(crudo, 'CREAR_PERFIL');
    const texto = crudo.replace(new RegExp(`\\[(${TODAS})\\][\\s\\S]*?\\[\\/(?:${TODAS})\\]`, 'g'), '')
        // Un bloque a medias (se acabó el sitio) no se enseña
        .replace(new RegExp(`\\[(${TODAS})\\][\\s\\S]*$`), '')
        .replace(/\*\*|__|^#+ /gm, '').replace(/^[ \t]*[-*•] /gm, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    return { texto, hallazgos, ...(bolo ? { preparado: boloDe(bolo, hoy) } : equipo ? { preparado: equipoDe(equipo) } : ficha ? { preparado: fichaDe(ficha) } : {}) };
}

// ─── La conversación ─────────────────────────────────────────────────────────
export interface Turno {
    id: string; mio: boolean; texto: string;
    /** Tal como lo escribió el modelo: es lo que se le recuerda, para que sepa a quién enseñó */
    crudo?: string;
    hallazgos?: Hallazgo[]; preparado?: Preparado;
    /** De qué iba, para titularlo y para preguntar */
    frase?: Frase; titulo?: string;
    /** No ha podido contestar: lo que sale es lo que hay en el muro, sin él */
    solo?: boolean;
    /** Lo que dejó escrito ya está colgado: dónde */
    colgado?: string;
}

/** El papel de lo que deja escrito: si lo vuelve a escribir, el mismo; si es otra cosa, de otro color */
export function conPapel(p: Preparado, antes: Turno[]): Preparado {
    if (p.clase !== 'bolo' && p.clase !== 'grupo') return p;
    const u = [...antes].reverse().find(t => t.preparado?.clase === 'bolo' || t.preparado?.clase === 'grupo'), color = u?.preparado && 'b' in u.preparado && 'color' in u.preparado.b ? u.preparado.b.color : '';
    return { ...p, b: { ...p.b, color: (!u?.colgado && color) || otroColor(color) } };
}

/** Lo hablado que se le manda: lo último, sin pasarse de lo que admite /api/chat */
export function loDicho(turnos: Pick<Turno, 'mio' | 'texto' | 'crudo' | 'solo'>[], { cuantos = 18, letras = 5400 } = {}): { role: 'user' | 'assistant'; content: string }[] {
    const sale: { role: 'user' | 'assistant'; content: string }[] = [];
    let van = 0;
    for (const t of [...turnos].reverse()) {
        const content = t.crudo || t.texto;
        if (t.solo || !content) continue;
        if (sale.length >= cuantos || (van += content.length) > letras) break;
        sale.unshift({ role: t.mio ? 'user' : 'assistant', content });
    }
    // Se empieza por lo que dijo la persona
    while (sale[0]?.role === 'assistant') sale.shift();
    return sale;
}

/** De qué se está hablando: lo último que se ha pedido, con el día y el sitio que se han ido diciendo */
export function fraseDe(dichos: string[], hoy: Date, ciudades: string[]): Frase {
    // «Y ahora un DJ» no es un DJ para hoy
    return dichos.map(t => leerFrase(t.replace(/^\W*(y\s+)?ahora\b/i, ''), hoy, ciudades)).reduce((va, f) => {
        // Una petición nueva con su propio sitio o su día empieza de cero
        if (f.falta && (f.cuando || f.donde)) return f;
        return { falta: f.falta || va.falta, cuando: f.cuando || va.cuando, donde: f.donde || va.donde, q: f.falta ? f.q : va.q };
    }, FRASE_VACIA);
}

/** Con qué se titula lo que ha encontrado: «Bandas para el 12 de junio en Sitges» o lo que se le pidió */
export function tituloDe(pedido: string, f: Frase, hoy: Date): string {
    const que = faltaDe(f.falta), cuando = decirCuando(f.cuando, hoy);
    if (que) return [mayuscula(que.varios), cuando && `para ${cuando}`, f.donde && `en ${f.donde}`].filter(Boolean).join(' ');
    const t = pedido.trim().replace(/\s+/g, ' ').replace(/^(hola|buenas|oye|ey)[,!. ]+/i, '').replace(/[.!?]+$/, '');
    return `«${t.length <= 54 ? t : `${t.slice(0, 52).replace(/\s+\S*$/, '')}…`}»`;
}

const rutaDe = (p: Pieza) => p.tipo === 'bolo' || p.tipo === 'nota' ? `/eventos/${p.e.id}` : p.tipo === 'gente' ? p.g.a : p.tipo === 'anuncio' ? `/market/${p.l.id}` : p.tipo === 'sala' ? `/profile/${p.s.uid}` : '';
/** Cuando él no puede contestar (sin red, o ha hablado demasiado): lo que hay en el muro para lo que se ha pedido */
export function sinEl(f: Frase, d: DatosMuro, hoy: Date, muchas = false): Pick<Turno, 'texto' | 'hallazgos'> {
    const van = !f.falta ? [] : componer(f, d, hoy).secciones.filter(s => /^(suy[ao]s|fuera|lejos|otros|sin)$/.test(s.id)).flatMap(s => s.piezas).filter(p => p.tipo !== 'invita').slice(0, 3);
    const que = faltaDe(f.falta), no = muchas ? 'Dame un minuto, que has preguntado mucho seguido.' : 'Ahora mismo no puedo contestarte.';
    return {
        texto: van.length ? `${no} Mientras, esto es lo que hay en el muro.` : que && !muchas ? `${no} Y en el muro aún no hay ${minuscula(que.varios)}: cuelga tú lo que buscas y que te escriban.` : muchas ? no : `${no} Prueba otra vez en un rato.`,
        hallazgos: van.map(p => ({ a: rutaDe(p), porque: '' })),
    };
}

/** Lo que está escrito en la pared, lo último arriba. De lo que dejó escrito, solo la última versión */
export function enLaPared(turnos: Turno[]): Turno[] {
    const ya = new Set<string>();
    return [...turnos].reverse().filter(t => {
        if (!t.preparado || t.colgado) return !!t.preparado || !!t.hallazgos?.length;
        const clase = t.preparado.clase === 'grupo' ? 'bolo' : t.preparado.clase;
        if (ya.has(clase)) return false;
        ya.add(clase);
        return true;
    });
}
