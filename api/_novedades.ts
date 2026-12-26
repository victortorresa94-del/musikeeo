// Lo que ha pasado, contado para quien lo va a recibir. De lo que manda la app no se cree nada: es solo
// dónde mirar. Todo se lee de Firestore con la sesión de quien avisa (con sus reglas), y tiene que ser
// suyo y de ahora mismo. Los nombres y los textos los escribe la gente: en un correo van sin enlaces, y
// los teléfonos y correos tapados hasta que hay trato, igual que en la app.

import type { Aviso, Ficha, Que } from './_avisos.js';
import { sinEnlaces, type Contenido } from './_correos.js';
import { losUltimos, traer, type Doc, type Sesion } from './_firestore.js';
import { MINUTO } from './_topes.js';
import { dia } from '../src/lib/dias.js';
import { taparContacto } from '../src/lib/fuga.js';
import { conPuntos, mayuscula } from '../src/lib/texto.js';

export const WEB = 'https://www.musikeeo.com';

export interface Novedad {
    para: string; que: Que;
    /** Lo que comparten las cosas que van juntas: una conversación, un bolo */
    hilo: string;
    cuando: number;
    /** Dónde se ve, dentro de la app */
    a: string;
    titulo: string; texto: string; quien: { nombre: string; foto?: string };
    /** Con qué id se apunta en «Avisos». Un mensaje no: ya está en Mensajes */
    enLista?: string;
    /** ¿Lo ha leído ya? Lo que no es un mensaje se da por visto al abrir la app */
    visto?: () => Promise<boolean>;
    /** Lo que diría el correo. Sin él, no se manda */
    correo?: (f: Ficha) => Promise<Omit<Contenido, 'baja' | 'motivo'>>;
}

const texto = (v: unknown, max = 700) => typeof v === 'string' ? v.trim().slice(0, max) : '';
/** Un nombre o un título: en una línea, y corto */
const linea = (v: unknown, max = 80) => { const t = sinEnlaces(taparContacto(texto(v).replace(/\s+/g, ' ')).texto); return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t; };
const esFecha = (f: unknown): f is string => typeof f === 'string' && /^\d{4}-\d\d-\d\d/.test(f);
const conDia = (f: string, largo: 'long' | 'short') => dia(f).toLocaleDateString('es-ES', { weekday: largo, day: 'numeric', month: largo }).replace(',', '');
const euros = (n: unknown) => typeof n === 'number' && Number.isFinite(n) ? n > 0 ? `${conPuntos(n)} €` : 'Gratis' : '';
const deAhora = (cuando: number) => Date.now() - cuando < 10 * MINUTO;

/** Lo que hay en común entre un trato, lo que se pide y un bolo publicado */
interface Datos { que?: string; fecha?: string; hora?: string; sitio?: string; precio?: number }
const deTrato = (p?: Record<string, unknown>): Datos => ({ que: linea(p?.que ?? p?.titulo), fecha: esFecha(p?.fecha) ? p.fecha.slice(0, 10) : undefined, hora: linea(p?.hora, 5), sitio: p?.sitio === 'Por decir' ? '' : linea(p?.sitio), precio: (p?.cache ?? p?.precio) as number | undefined });
/** «600 €, sáb 14 feb a las 21:30, Sitges» */
const enUnaLinea = (d: Datos) => [euros(d.precio), d.fecha && conDia(d.fecha, 'short') + (d.hora ? ` a las ${d.hora}` : ''), d.sitio].filter(Boolean).join(', ');
const enFilas = (d: Datos) => ([['Qué', d.que ?? ''], ['Cuándo', d.fecha ? mayuscula(conDia(d.fecha, 'long')) + (d.hora ? `, ${d.hora}` : '') : ''], ['Dónde', d.sitio ?? ''], ['Precio', euros(d.precio)]] as [string, string][]).filter(([, v]) => v);

async function quienEs(s: Sesion) {
    const c = (await traer(s, 'publicProfiles', s.uid).catch(() => null))?.campos, foto = texto(c?.photoURL, 1000);
    return { nombre: linea(c?.displayName, 50) || 'Alguien de Musikeeo', foto: foto.startsWith('/') ? WEB + foto : foto.startsWith('https://') ? foto : undefined };
}

/** Le ha escrito, le propone un trato o le contesta a uno */
async function deMensaje(s: Sesion, chat: string, id: string): Promise<Novedad | null> {
    const c = (await traer(s, 'chats', chat))?.campos, gente = c?.participants;
    if (!c || !Array.isArray(gente) || gente.length !== 2 || !gente.includes(s.uid)) return null;
    const para = String(gente.find(p => p !== s.uid)), ultimos = () => losUltimos(s, ['chats', chat], 'messages', 'timestamp', 12);
    const lista = await ultimos(), m = lista.find(x => x.id === id), cuando = Number(m?.campos.timestamp);
    if (!m || m.campos.senderId !== s.uid || !deAhora(m.creado) || para === s.uid) return null;

    const quien = await quienEs(s), { nombre } = quien, tapa = (t: unknown) => c.contactoLibre ? texto(t) : taparContacto(texto(t)).texto;
    const { tipo, aceptada, propuestaId } = m.campos, trato = tipo === 'propuesta' ? m : tipo === 'respuesta' ? lista.find(x => x.id === propuestaId) ?? await traer(s, 'chats', chat, 'messages', String(propuestaId)) : null;
    const datos = trato && deTrato(trato.campos.propuesta as Record<string, unknown>);
    // Lo primero que le dice de algo es un pedido, y se dice de qué
    const sobre = c.sobre as { clase?: string; titulo?: string; fecha?: string; de?: string; desde?: number } | undefined, desde = Number(sobre?.desde);
    const pide = sobre?.de === s.uid && cuando >= desde && !lista.some(x => x.campos.senderId === s.uid && Number(x.campos.timestamp) >= desde && Number(x.campos.timestamp) < cuando);
    const titulo = tipo === 'propuesta' ? `${nombre} te propone un trato`
        : tipo === 'respuesta' ? aceptada ? `Trato hecho con ${nombre}` : `${nombre} no ha aceptado el trato`
            : !pide ? '' : sobre.clase !== 'fecha' ? `${nombre} te escribe por «${linea(sobre.titulo, 60)}»`
                : esFecha(sobre.fecha) ? `${nombre} te pide para el ${conDia(sobre.fecha, 'long')}` : `${nombre} te pide: ${linea(sobre.titulo, 60)}`;
    const a = `/messages?chat=${encodeURIComponent(chat)}`;
    /** Hasta qué mensaje ha leído. Lo apunta su app al abrir la conversación (chatService.marcarVisto) */
    const leido = (x?: Record<string, unknown>) => Number((x?.visto as Record<string, number> | undefined)?.[para] ?? 0);
    return {
        // Como WhatsApp: arriba quién, y debajo lo que dice
        para, que: 'mensaje', hilo: `chat_${chat}`, cuando: m.creado, a, quien, titulo: titulo || nombre, texto: (datos && enUnaLinea(datos)) || tapa(m.campos.text) || 'Te ha escrito',
        visto: async () => leido((await traer(s, 'chats', chat))?.campos) >= cuando,
        correo: async () => {
            // Todo lo que le ha dicho y no ha leído: puede haber escrito tres seguidos
            const chatAhora = (await traer(s, 'chats', chat))?.campos, hasta = Math.max(leido(chatAhora), Number((chatAhora?.dijo as Record<string, number> | undefined)?.[para] ?? 0));
            const dice = (await ultimos()).filter(x => x.campos.senderId === s.uid && Number(x.campos.timestamp) > hasta && x.campos.tipo !== 'propuesta' && x.campos.tipo !== 'respuesta')
                .sort((x, y) => Number(x.campos.timestamp) - Number(y.campos.timestamp)).map(x => sinEnlaces(tapa(x.campos.text))).filter(Boolean).slice(-4);
            const t = titulo || `${nombre} te ha escrito`;
            return {
                asunto: t, titulo: t, previo: (datos && enUnaLinea(datos)) || dice.at(-1) || '', quien, dice, filas: datos ? enFilas(datos) : pide ? enFilas(deTrato(c.sobre as Record<string, unknown>)) : undefined,
                boton: { texto: tipo === 'propuesta' ? 'Ver el trato' : tipo === 'respuesta' ? 'Abrir la conversación' : 'Contestar', a: WEB + a },
            };
        },
    };
}

/** Lo que dice un bolo de sí mismo */
function deBolo({ campos: b }: Doc): Datos {
    const cuando = !b.sinDia && esFecha(b.date) ? b.date : '', lugar = (b.detalles as { lugar?: string } | undefined)?.lugar;
    return { fecha: cuando.slice(0, 10), hora: cuando.includes('T') && !cuando.includes('T00:00') ? cuando.slice(11, 16) : '', sitio: [linea(lugar), linea(b.location).split(',')[0]].filter(Boolean).join(', '), precio: Number(b.price) || undefined };
}

/** Se ha apuntado a su bolo, o el del bolo le ha dicho que sí o que no */
async function deSolicitud(s: Sesion, id: string, que: 'apuntado' | 'respuesta'): Promise<Novedad | null> {
    const x = await traer(s, 'applications', id), c = x?.campos, bolo = c && await traer(s, 'events', texto(c.eventId) || '-');
    // De quién es el bolo lo dice el bolo. La solicitud la escribe quien se apunta: podría poner a cualquiera
    if (!c || !bolo || bolo.campos.organizerId !== c.organizerId || c.applicantId === c.organizerId || !deAhora(que === 'apuntado' ? x.creado : x.cambiado)) return null;
    const nombreBolo = `«${linea(bolo.campos.title, 60)}»`, a = `/eventos/${bolo.id}${que === 'apuntado' ? '#postulaciones' : ''}`, datos = deBolo(bolo), quien = await quienEs(s), { nombre } = quien;
    const comun = { que, hilo: `bolo_${bolo.id}`, a, quien, cuando: Date.now() };
    if (que === 'respuesta') {
        if (c.organizerId !== s.uid || (c.status !== 'accepted' && c.status !== 'rejected')) return null;
        const si = c.status === 'accepted', titulo = si ? `Estás dentro de ${nombreBolo}` : `Esta vez no ha sido: ${nombreBolo}`;
        return {
            ...comun, para: String(c.applicantId), enLista: `respuesta_${id}_${c.status}`, titulo, texto: si ? [`${nombre} te ha dicho que sí`, enUnaLinea(datos)].filter(Boolean).join('. ') : 'Hay más bolos abiertos en Musikeeo.',
            // Para un no, no se manda un correo
            correo: si ? async () => ({ asunto: titulo, titulo, previo: enUnaLinea(datos), quien: { ...quien, linea: 'Te ha dicho que sí' }, filas: enFilas(datos), boton: { texto: 'Ver el bolo', a: WEB + a } }) : undefined,
        };
    }
    if (c.applicantId !== s.uid || c.status !== 'pending') return null;
    const [uno, varios] = bolo.campos.para === 'grupo' ? ['ha contestado', 'han contestado'] : ['se ha apuntado', 'se han apuntado'];
    const dice = taparContacto(texto(c.message)).texto, titulo = `${nombre} ${uno} a ${nombreBolo}`;
    return {
        ...comun, para: String(c.organizerId), enLista: `apuntado_${id}`, titulo, texto: dice || 'Mira quién es y dile que sí o que no.',
        correo: async f => {
            const mas = f.lista.filter(y => y.que === 'apuntado' && y.a === a && y.cuando > f.abierta).length - 1, t = mas > 0 ? `${nombre} y ${mas} más ${varios} a ${nombreBolo}` : titulo;
            return { asunto: t, titulo: t, previo: dice || enUnaLinea(datos), quien, dice: dice ? [sinEnlaces(dice)] : undefined, filas: enFilas(datos), boton: { texto: mas > 0 ? 'Ver quiénes son' : 'Ver quién es', a: WEB + a } };
        },
    };
}

/** Ha comentado su vídeo o su foto. Suena y sale en la lista, pero no se manda un correo para eso */
async function deComentario(s: Sesion, objetivo: string, id: string): Promise<Novedad | null> {
    const [, tipo, ref] = objetivo.match(/^(post|artista)_(.+)$/) ?? [];
    if (!tipo) return null;
    const [c, suyo] = await Promise.all([traer(s, 'interacciones', objetivo, 'comentarios', id), traer(s, tipo === 'post' ? 'posts' : 'artists', ref)]);
    const para = tipo === 'post' ? suyo?.campos.authorId : suyo?.campos.userId, foto = suyo?.campos.mediaType === 'image', slug = texto(suyo?.campos.slug);
    if (!c || c.campos.autorId !== s.uid || !deAhora(c.creado) || typeof para !== 'string' || para === s.uid) return null;
    const quien = await quienEs(s);
    return {
        para, que: 'comentario', hilo: `comentarios_${objetivo}`, cuando: Date.now(), quien,
        // Con los comentarios abiertos (components/feed/Visor). El vídeo de un artista está en su ficha
        a: `${tipo === 'post' ? `/feed?${foto ? 'foto' : 'reel'}=${ref}` : `${slug ? `/artist/${encodeURIComponent(slug)}` : `/profile/${para}`}?reel=artista-${ref}`}&comentarios=1`,
        enLista: `comentario_${id}`, titulo: `${quien.nombre} ha comentado ${foto ? 'tu foto' : 'tu vídeo'}`, texto: taparContacto(texto(c.campos.texto)).texto,
    };
}

/** Lo que se le cuenta al otro, o null si no hay nada que contar */
export async function novedad(s: Sesion, b: Record<string, unknown>): Promise<Novedad | null> {
    const id = (k: string) => { const v = b[k]; return typeof v === 'string' && v.length <= 300 && !v.includes('/') ? v : ''; };
    if (b.que === 'mensaje' && id('chat') && id('mensaje')) return deMensaje(s, id('chat'), id('mensaje'));
    if ((b.que === 'apuntado' || b.que === 'respuesta') && id('solicitud')) return deSolicitud(s, id('solicitud'), b.que);
    if (b.que === 'comentario' && id('objetivo') && id('comentario')) return deComentario(s, id('objetivo'), id('comentario'));
    return null;
}
/** Cómo sale en la lista de «Avisos» */
export const deLista = (n: Novedad): Aviso | null => n.enLista ? { id: n.enLista, que: n.que, titulo: n.titulo, texto: n.texto.slice(0, 300), a: n.a, cuando: n.cuando, quien: n.quien.nombre, ...(n.quien.foto ? { foto: n.quien.foto } : {}) } : null;
