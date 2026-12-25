// El trato: lo que se va acordando en una conversación. Se rellena solo con lo que pone el papel del
// que se habla y con lo que se va diciendo («el sábado a las nueve», «600 €»), y cuando los dos están
// de acuerdo queda hecho. Sin React ni Firebase (scripts/mensajes/trato.test.ts).
import type { ChatMessage, Event, Listing, PropuestaBolo, Sobre } from '../types';
import { ciudadCorta, norm } from '../components/bolos/tablon';
import { dia, diasHasta, enTexto } from './dias';
import { fechaLarga } from './propuesta';
import { conPuntos, mayuscula, segun, sinBusca } from './texto';

export type { Sobre };
/** El trato mientras se escribe: todo es texto hasta que se propone */
export interface Borrador { que: string; fecha: string; hora: string; sitio: string; cache: string; duracion: string; notas: string }
export const EN_BLANCO: Borrador = { que: '', fecha: '', hora: '', sitio: '', cache: '', duracion: '', notas: '' };
export type Campo = keyof Borrador;
type Leido = Partial<Pick<Borrador, 'fecha' | 'hora' | 'cache'>>;

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const HORAS: Record<string, number> = { una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
const mas = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dos = (n: number) => String(n).padStart(2, '0');
/** Sin campos vacíos: Firestore no admite `undefined` */
const limpio = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T;

// ─── Lo que se va diciendo ───────────────────────────────────────────────────
/** «el sábado», «26 de diciembre», «26/12», «Nochevieja», «mañana»: contado desde el día en que se
 *  escribió. Lo que no está claro («por la mañana», «ya te digo») no se lee */
export function leerFecha(texto: string, desde: Date): string {
    const t = ` ${norm(texto).replace(/[^a-z0-9ñ/]+/g, ' ')} `, hoy = dia(enTexto(desde));
    const proxima = (d: number, m: number) => { const x = new Date(hoy.getFullYear(), m, d, 12); if (x < hoy) x.setFullYear(x.getFullYear() + 1); return x.getMonth() === m && x.getDate() === d ? enTexto(x) : ''; };
    let m = t.match(/ (\d{1,2})\/(\d{1,2})(?:\/\d{2,4})? /);
    if (m) return proxima(+m[1], +m[2] - 1);
    m = t.match(new RegExp(` (\\d{1,2})(?: de)? (${MESES.join('|')})[a-z]* `));
    if (m) return proxima(+m[1], MESES.indexOf(m[2]));
    if (/ (nochevieja|fin de ano) /.test(t)) return proxima(31, 11);
    m = t.match(new RegExp(` (?:el|este|proximo) (${DIAS.join('|')})(?: dia)?(?: (\\d{1,2}) )?`));
    if (m) {
        const cerca = mas(hoy, (DIAS.indexOf(m[1]) - hoy.getDay() + 7) % 7);
        if (!m[2]) return enTexto(cerca);
        // «el sábado 9»: el primer día 9 que cae en sábado
        for (let i = 0; i < 10; i++) { const d = mas(cerca, i * 7); if (d.getDate() === +m[2]) return enTexto(d); }
        return '';
    }
    if (/ pasado manana /.test(t)) return enTexto(mas(hoy, 2));
    if (/ manana /.test(t) && !/ (la|de|por la|esta) manana /.test(t)) return enTexto(mas(hoy, 1));
    if (/ (hoy|esta noche|esta tarde) /.test(t)) return enTexto(hoy);
    return '';
}

/** «a las 9 y media», «21:30», «a las nueve de la noche», «21h» → «21:30». Sin decir si es por la
 *  mañana, se toma la tarde: es cuando se toca */
export function leerHora(texto: string): string {
    const t = norm(texto);
    const pon = (h: number, m: number, cola = '') => {
        const manana = /^\s*(?:h\s*)?(?:de|por) la manana/.test(cola), hora = h < 12 && !manana && h > 0 ? h + 12 : h;
        return hora < 24 && m < 60 ? `${dos(hora)}:${dos(m)}` : '';
    };
    let m = t.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)(?!\s*(?:€|euros?|\d))(.{0,16})/);
    if (m) return m[1].length > 1 || +m[1] > 11 ? pon(+m[1], +m[2], +m[1] < 12 ? ' de la manana' : '') : pon(+m[1], +m[2], m[3]);
    m = t.match(new RegExp(`\\b(?:a|sobre|hacia|desde) las? (\\d{1,2}|${Object.keys(HORAS).join('|')})\\b(?!\\s*(?:€|euros))( y media| y cuarto| menos cuarto)?(.{0,16})`));
    if (m) {
        const h = HORAS[m[1]] ?? +m[1], y = m[2]?.trim();
        if (h > 23) return '';
        return y === 'menos cuarto' ? pon(h === 1 ? 12 : h - 1, 45, h === 1 ? ' de la manana' : m[3]) : pon(h, y === 'y media' ? 30 : y === 'y cuarto' ? 15 : 0, m[3]);
    }
    m = t.match(/\b(1[2-9]|2[0-3])\s?h\b/);
    return m ? pon(+m[1], 0) : '';
}

/** «600 €», «1.200 euros», «600 pavos» → «600» */
export function leerPrecio(texto: string): string {
    const m = texto.match(/(?:^|[^\d.,])(\d{1,3}(?:[.\s]\d{3})+|\d{2,5})(?:,\d{1,2})?\s?(?:€|euros?\b|eur\b|pavos\b)/i);
    return m ? String(Number(m[1].replace(/[.\s]/g, ''))) : '';
}

/** Lo último que se ha dicho de cada cosa, de atrás adelante */
export function leerCharla(mensajes: Pick<ChatMessage, 'text' | 'timestamp' | 'tipo'>[]): Leido {
    const l: Leido = {};
    for (const m of [...mensajes].reverse()) {
        if (m.tipo && m.tipo !== 'texto') continue;
        l.cache ??= leerPrecio(m.text) || undefined;
        l.hora ??= leerHora(m.text) || undefined;
        l.fecha ??= leerFecha(m.text, new Date(m.timestamp)) || undefined;
        if (l.cache && l.hora && l.fecha) break;
    }
    return limpio(l);
}

// ─── De qué se habla ─────────────────────────────────────────────────────────
export const sobreBolo = (e: Event): Sobre => limpio({
    clase: 'bolo' as const, id: e.id, titulo: sinBusca(e.title),
    fecha: e.sinDia ? undefined : e.date.slice(0, 10), hora: !e.sinDia && e.date.length > 10 && !e.date.includes('T00:00') ? e.date.slice(11, 16) : undefined,
    sitio: [e.detalles?.lugar, ciudadCorta(e.location)].filter(Boolean).join(', '), precio: e.price || undefined,
});
export const sobreAnuncio = (l: Listing, fecha?: string): Sobre => limpio({
    clase: 'anuncio' as const, id: l.id, titulo: l.title.replace(/\s+/g, ' ').trim(), fecha, sitio: ciudadCorta(l.userLocation), precio: l.type === 'prestamo' ? 0 : l.price || undefined,
});
/** Una fecha suelta: «Bajista para el sábado». Solo si dice algo */
export const sobreFecha = (s: Omit<Sobre, 'clase' | 'id'>): Sobre | undefined => s.titulo && (s.fecha || s.precio !== undefined) ? limpio({ clase: 'fecha' as const, ...s }) : undefined;
const DE_QUE = ['clase', 'id', 'titulo', 'fecha', 'hora', 'sitio', 'precio'] as const;
export const mismoSobre = (a?: Sobre, b?: Sobre) => a === b || (!!a && !!b && (!!a.id && a.id === b.id && a.fecha === b.fecha || DE_QUE.every(c => (a[c] ?? null) === (b[c] ?? null))));
/** Lo que se ha dicho de lo que se habla ahora. Lo de antes, con su trato, queda arriba pero ya no manda */
export const deAhora = (mensajes: ChatMessage[], sobre?: Sobre) => sobre?.desde ? mensajes.filter(m => m.timestamp >= sobre.desde! || m.tipo === 'apuntado') : mensajes;
/** Con lo que dijo al apuntarse al bolo, en su sitio: la conversación empieza por ahí, aunque se abriera después */
export function conApuntado(mensajes: ChatMessage[], a?: { applicantId: string; status: string; message?: string; createdAt: { seconds: number } | null } | null): ChatMessage[] {
    if (!a?.createdAt?.seconds) return mensajes;
    const suyo: ChatMessage = { id: 'apuntado', tipo: 'apuntado', senderId: a.applicantId, text: a.message?.trim() ?? '', timestamp: a.createdAt.seconds * 1000, aceptada: a.status === 'accepted' };
    return [...mensajes, suyo].sort((x, y) => x.timestamp - y.timestamp);
}

/** El trato que se ve antes de tocarlo: el papel manda en el día y el sitio; lo hablado, en el precio */
export function borradorDe(sobre: Sobre | undefined, dicho: Leido, hoy: Date): Borrador {
    const vale = (f?: string) => f && diasHasta(hoy, f) >= 0 ? f : '';
    return {
        ...EN_BLANCO, que: sobre?.titulo ?? '', sitio: sobre?.sitio ?? '',
        fecha: vale(sobre?.fecha) || vale(dicho.fecha), hora: sobre?.hora || dicho.hora || '',
        cache: dicho.cache || (sobre?.precio !== undefined ? String(sobre.precio) : ''),
    };
}
export const deEquipo = (sobre?: Sobre) => sobre?.clase === 'anuncio';

const MAX = { que: 90, sitio: 120, duracion: 60, notas: 300, cache: 100_000 };
export const importeDe = (s: string) => Number(s.replace(/\./g, '').replace(',', '.') || NaN);

/** Lo que falta por decir para poder proponerlo, o '' */
export function queFalta(b: Borrador, equipo: boolean, hoy: Date): Campo | '' {
    if (!b.fecha || diasHasta(hoy, b.fecha) < 0) return 'fecha';
    if (!equipo && b.sitio.trim().length < 2) return 'sitio';
    const n = importeDe(b.cache);
    return Number.isFinite(n) && n <= MAX.cache && (equipo ? n >= 0 : n > 0) ? '' : 'cache';
}
export const aPropuesta = (b: Borrador, equipo: boolean): PropuestaBolo => limpio({
    fecha: b.fecha, sitio: b.sitio.trim().slice(0, MAX.sitio) || 'Por decir', cache: Math.round(importeDe(b.cache) * 100) / 100,
    hora: b.hora || undefined, que: b.que.trim().slice(0, MAX.que) || undefined, duracion: b.duracion.trim().slice(0, MAX.duracion) || undefined, notas: b.notas.trim().slice(0, MAX.notas) || undefined,
    ...(equipo ? { clase: 'equipo' as const } : {}),
});
/** Lo que ya está hablado, si da para un trato. Hace falta que la otra persona haya dicho algo */
export function loHablado(sobre: Sobre | undefined, mensajes: ChatMessage[], yo: string, hoy: Date): PropuestaBolo | null {
    if (!mensajes.some(m => m.senderId !== yo)) return null;
    const b = borradorDe(sobre, leerCharla(mensajes), hoy), equipo = deEquipo(sobre);
    return queFalta(b, equipo, hoy) ? null : aPropuesta(b, equipo);
}
export const aBorrador = (p: PropuestaBolo): Borrador => ({ que: p.que ?? '', fecha: p.fecha, hora: p.hora ?? '', sitio: p.sitio === 'Por decir' ? '' : p.sitio, cache: String(p.cache).replace('.', ','), duracion: p.duracion ?? '', notas: p.notas ?? '' });

// ─── Cómo va ─────────────────────────────────────────────────────────────────
export type Estado = 'nada' | 'espera-mia' | 'espera-suya' | 'hecho' | 'no';
/** La última propuesta y su respuesta. Nadie cierra su propia propuesta: cuenta la primera
 *  respuesta de la otra persona */
export function comoVa(mensajes: ChatMessage[], yo: string): { estado: Estado; propuesta?: ChatMessage; respuesta?: ChatMessage } {
    const propuesta = [...mensajes].reverse().find(m => m.tipo === 'propuesta' && m.propuesta);
    if (!propuesta) return { estado: 'nada' };
    const respuesta = mensajes.find(m => m.tipo === 'respuesta' && m.propuestaId === propuesta.id && m.senderId !== propuesta.senderId);
    return { propuesta, respuesta, estado: respuesta ? respuesta.aceptada ? 'hecho' : 'no' : propuesta.senderId === yo ? 'espera-suya' : 'espera-mia' };
}
export interface PasoTrato { id: 'enviado' | 'contesta' | 'trato' | 'dia'; dice: string; hecho: boolean }
/** Cómo va lo que se ha pedido, paso a paso, como un pedido: enviado, contesta, trato hecho y el día */
export function pasosDe(mensajes: ChatMessage[], yo: string, el: string, sobre: Sobre | undefined, hoy: Date): PasoTrato[] {
    const primero = mensajes[0], lo = primero?.senderId === yo, seApunta = primero?.tipo === 'apuntado', si = seApunta && !!primero.aceptada, contestado = si || !!primero && mensajes.some(m => m.senderId !== primero.senderId);
    const { estado, propuesta } = comoVa(mensajes, yo), hecho = estado === 'hecho', equipo = propuesta?.propuesta?.clase === 'equipo' || deEquipo(sobre), fecha = (hecho && propuesta?.propuesta?.fecha) || sobre?.fecha;
    const cuando = fecha ? dia(fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '') : '';
    return [
        { id: 'enviado', dice: !primero ? 'Escríbele' : lo ? seApunta ? 'Te has apuntado' : 'Enviado' : `${el} ${seApunta ? 'se' : 'te'} ${segun(el, 'ha', 'han')} ${seApunta ? 'apuntado' : 'escrito'}`, hecho: !!primero },
        { id: 'contesta', dice: si ? lo ? `${el} te ${segun(el, 'ha', 'han')} dicho que sí` : 'Le has dicho que sí' : contestado ? lo ? `${el} ${segun(el, 'ha', 'han')} contestado` : 'Has contestado' : !primero || lo ? `Que ${segun(el, 'conteste', 'contesten')} ${el}` : 'Te toca contestar', hecho: contestado },
        { id: 'trato', dice: hecho ? 'Trato hecho' : estado === 'espera-mia' ? `${el} te ${segun(el, 'propone', 'proponen')} un trato` : estado === 'espera-suya' ? `Que ${el} ${segun(el, 'acepte', 'acepten')} el trato` : 'Cerrar día, sitio y precio', hecho },
        { id: 'dia', dice: equipo ? cuando ? `Recogerlo el ${cuando}` : 'Recogerlo' : cuando ? `El bolo, ${cuando}` : 'El día del bolo', hecho: hecho && !!fecha && diasHasta(hoy, fecha) < 0 },
    ];
}
/** ¿Se ha cerrado algún trato? Desde entonces ya se pueden pasar el teléfono */
export const huboTrato = (mensajes: ChatMessage[]) => mensajes.some(r => r.tipo === 'respuesta' && r.aceptada && mensajes.some(p => p.id === r.propuestaId && p.senderId !== r.senderId));

// ─── A quién le toca ─────────────────────────────────────────────────────────
export type Turno = 'toca' | 'hablando' | 'hecho';
export interface ConUltimo { lastMessage?: { text: string; senderId: string; timestamp: number; tipo?: string }; contactoLibre?: boolean; tratoEl?: number; sobre?: Sobre }
/** ¿Está cerrado lo que se habla ahora? Un trato de algo de antes no cuenta */
const cerrado = (c: ConUltimo) => !!c.contactoLibre && (!c.sobre?.desde || (c.tratoEl ?? 0) >= c.sobre.desde);
/** Te toca si la otra persona ha dicho algo que no has visto, te ha preguntado algo o te ha propuesto
 *  un trato. Un «perfecto, gracias» ya leído no pide nada */
export function turnoDe(c: ConUltimo, yo: string, sinLeer: boolean): Turno {
    const u = c.lastMessage;
    if (u && u.senderId !== yo && (sinLeer || u.tipo === 'propuesta' || /^Propuesta de bolo/.test(u.text) || u.text.includes('?'))) return 'toca';
    return cerrado(c) ? 'hecho' : 'hablando';
}

// ─── Lo que está en marcha ───────────────────────────────────────────────────
export interface Conversacion extends ConUltimo { id: string; participants: string[]; updatedAt: number; /** Cuándo habló cada uno por última vez */ dijo?: Record<string, number>; /** Lo que se acordó */ trato?: PropuestaBolo }
export interface EnMarcha {
    chat: string; otro: string;
    /** Lo has pedido tú */
    mio: boolean;
    estado: 'propone' | 'dice' | 'no' | 'espera' | 'hecho';
    que: string; fecha?: string; precio?: number; equipo: boolean;
    /** De los cuatro pasos (pedido, respuesta, trato y el día), por cuál va */
    va: 1 | 2 | 3 | 4;
}
const UN_MES = 30 * 86_400_000;
/** ¿Espera algo de ti? */
export const teToca = (x: EnMarcha) => x.estado !== 'espera' && (x.estado !== 'hecho' || x.va === 4);
/** Lo que has pedido o te han pedido y aún está por llegar, para verlo al entrar como se ve un pedido:
 *  primero lo que espera algo de ti. `apuntados`, los días que ya tienes en tus bolos: ahí ya se ven */
export function enMarcha(chats: Conversacion[], yo: string, hoy: Date, apuntados: string[] = []): EnMarcha[] {
    return [...chats].sort((a, b) => b.updatedAt - a.updatedAt).flatMap((c): EnMarcha[] => {
        const { sobre: s, lastMessage: u } = c, hecho = cerrado(c), t = hecho ? c.trato : undefined, fecha = t?.fecha ?? s?.fecha;
        if (!s?.de || !u || (fecha && diasHasta(hoy, fecha) < 0) || (hecho && fecha ? apuntados.includes(fecha) : hoy.getTime() - c.updatedAt > UN_MES)) return [];
        const suya = u.senderId !== yo, no = !hecho && u.tipo === 'respuesta';
        if (no && !suya) return [];        // has dicho que no: ya no está en marcha
        const pedido = c.participants.find(p => p !== s.de) ?? '', contestado = u.senderId === pedido || (c.dijo?.[pedido] ?? 0) >= (s.desde ?? 1);
        return [{
            chat: c.id, otro: c.participants.find(p => p !== yo) ?? '', mio: s.de === yo, equipo: t ? t.clase === 'equipo' : deEquipo(s),
            estado: hecho ? 'hecho' : !suya ? 'espera' : no ? 'no' : u.tipo === 'propuesta' ? 'propone' : 'dice',
            que: t?.que || s.titulo, fecha, precio: t?.cache ?? s.precio, va: hecho ? fecha && !diasHasta(hoy, fecha) ? 4 : 3 : contestado ? 2 : 1,
        }];
    }).sort((a, b) => Number(teToca(b)) - Number(teToca(a)));
}

// ─── Lo que se pregunta siempre ──────────────────────────────────────────────
type Pregunta = [dice: string, /** Con esto ya dicho, sobra */ dicha?: RegExp];
const PIDE_EQUIPO: Pregunta[] = [['¿Sigue disponible?', /disponible/], ['¿Dónde se recoge?', /recog/], ['¿Funciona todo bien?', /funciona/]];
const DEJA_EQUIPO: Pregunta[] = [['¿Para qué día lo necesitas?', /que dia/], ['¿Cuándo pasas a recogerlo?', /recog/], ['¿Hasta cuándo lo quieres?', /hasta cuando/]];
const PIDE: Pregunta[] = [['¿Tienes libre ese día?', /\blibres?\b/], ['¿Cuánto cobras?', /cobr|presupuesto|precio/], ['¿Llevas tu propio equipo?', /equipo|sonido/], ['¿A qué hora puedes llegar?', /que hora/], ['¿Tienes algún vídeo en directo?', /video/]];
const VA: Pregunta[] = [['¿Qué equipo hay en el sitio?', /equipo|sonido/], ['¿A qué hora se monta?', /se monta|que hora/], ['¿Cuánto rato hay que tocar?', /rato|pases/], ['¿Se cobra ese mismo día?', /cobra/]];

/** Tres preguntas a mano para no quedarse en blanco: según de qué va y de quién es el papel.
 *  `esMio`: el bolo o el anuncio es tuyo, o eres quien ha pedido */
export function preguntasDe(sobre: Sobre | undefined, esMio: boolean | undefined, conmigo: 'musician' | 'organizer' | 'provider', dichas: string[]): string[] {
    const ya = dichas.map(norm);
    const pide = esMio || (esMio === undefined && conmigo === 'organizer');
    const lista: Pregunta[] = sobre?.clase === 'anuncio' ? esMio ? DEJA_EQUIPO : PIDE_EQUIPO
        : pide ? PIDE.filter(([p]) => !(p === '¿Cuánto cobras?' && sobre?.precio !== undefined) && !(p === '¿Tienes libre ese día?' && sobre?.clase === 'bolo'))
            : [...(sobre && !sobre.sitio ? [['¿Dónde es?', /donde/] as Pregunta] : []), ...VA.map((p): Pregunta => conmigo === 'provider' && p[0].includes('rato') ? ['¿Cuántos músicos son?', /cuantos/] : p)];
    return lista.filter(([p, dicha]) => !ya.some(d => d.includes(norm(p)) || dicha?.test(d))).map(([p]) => p).slice(0, 3);
}

/** «600 €», «Gratis» */
export const dinero = (n: number) => n === 0 ? 'Gratis' : `${n % 1 ? n.toLocaleString('es-ES', { minimumFractionDigits: 2 }) : conPuntos(n)} €`;
/** Lo acordado, en filas: cuándo, dónde y cuánto */
export const filasDeTrato = (p: PropuestaBolo) => [
    { etiqueta: 'Cuándo', valor: mayuscula(`${fechaLarga(p.fecha).replace(',', '')}${p.hora ? `, ${p.hora}` : ''}`) },
    ...(p.sitio && p.sitio !== 'Por decir' ? [{ etiqueta: 'Dónde', valor: p.sitio }] : []),
    { etiqueta: 'Precio', valor: dinero(p.cache) },
    ...(p.duracion ? [{ etiqueta: 'Duración', valor: p.duracion }] : []),
    ...(p.notas ? [{ etiqueta: 'Notas', valor: p.notas }] : []),
];
