// Vercel Serverless Function — «acabo de escribirle»: la app de quien hace algo pide que se avise al otro.
// POST /api/avisar, con la sesión en Authorization y uno de estos:
//   { que: 'mensaje', chat, mensaje }             le ha escrito, le propone un trato o le contesta a uno
//   { que: 'apuntado' | 'respuesta', solicitud }  se ha apuntado a su bolo, o le han dicho que sí o que no
//   { que: 'comentario', objetivo, comentario }   ha comentado su vídeo o su foto
//
// Contesta al momento y sigue por detrás:
// 1. Espera un par de segundos: si el otro tiene la conversación abierta, ya lo está leyendo.
// 2. Suenan sus aparatos, menos el que esté tocando.
// 3. Si pasa un rato y no ha abierto la app, un correo. Uno por conversación o por bolo hasta que la abra
//    o pase un día, y diez al día como mucho.
// Qué se cuenta y a quién, en api/_novedades.ts.
//
// GET /api/avisar?salud=<sello> prueba lo único que depende de Vercel: seguir cuatro minutos después de haber
// contestado. Si llega al final lo apunta, y se ve en /api/avisos?salud=

import { waitUntil } from '@vercel/functions';
import { cambiar, escribirA, hayAvisos, igual, llamar, nombreDeFicha, nueva, pausa, sello, type Ajustes, type Que } from './_avisos.js';
import { correo } from './_correos.js';
import { FalloFirestore, quienEs } from './_firestore.js';
import { WEB, deLista, novedad, type Novedad } from './_novedades.js';
import { DIA, MINUTO, cabecera, espera, type Cabeceras } from './_topes.js';

export const config = { maxDuration: 300 };

/** Lo que se tarda en mirar si ya lo está leyendo, y lo que se le da para abrir la app antes de escribirle */
const ESPERA = { ver: 2500, sinSonar: MINUTO, haSonado: 4 * MINUTO };
/** Correos al día: los que recibe uno, los que provoca uno (nadie usa esto para mandar propaganda) y, por
 *  instancia, los de todos juntos */
const TOPE = { recibe: 10, provoca: 40, todos: 600 };
const EN_LISTA = 40;
/** Qué interruptor de Ajustes manda en cada cosa */
const DE: Record<Que, Exclude<keyof Ajustes, 'correo'>> = { mensaje: 'mensajes', apuntado: 'bolos', respuesta: 'bolos', comentario: 'comentarios' };
const MOTIVO = 'Te escribimos porque tienes cuenta en Musikeeo y esto estaba sin ver.';
const hoyVan = (x?: { dia: string; n: number }) => { const dia = new Date().toISOString().slice(0, 10); return { dia, n: x?.dia === dia ? x.n : 0 }; };

async function avisa(n: Novedad, yo: { uid: string }) {
    await pausa(ESPERA.ver);
    if (await n.visto?.()) return;
    const nombre = nombreDeFicha(n.para), aviso = deLista(n);
    let repetido = false;
    const f = await cambiar(nombre, f => {
        repetido = !!aviso && !!f?.lista.some(x => x.id === aviso.id);
        if (!f || repetido) return f;
        const cuenta = f.ajustes[DE[n.que]] && !f.sinAbrir.includes(n.hilo);
        return aviso || cuenta ? { ...f, lista: aviso ? [aviso, ...f.lista].slice(0, EN_LISTA) : f.lista, sinAbrir: cuenta ? [...f.sinAbrir, n.hilo].slice(-99) : f.sinAbrir } : f;
    });
    // Sin ficha: no ha abierto la app desde que hay avisos, o es una cuenta de muestra
    if (!f || repetido || !f.ajustes[DE[n.que]]) return;

    // Lo que se encendió en un enlace de prueba no suena con lo de musikeeo.com: en un mismo móvil sonaría dos veces
    const suenan = f.aparatos.filter(x => (x.silencio ?? 0) < Date.now() && !(x.prueba && process.env.VERCEL_ENV === 'production'));
    const { bien, sinBuzon } = await llamar(suenan, { ...n, foto: n.quien.foto, globo: f.sinAbrir.length });
    if (sinBuzon.length) await cambiar(nombre, f => f && { ...f, aparatos: f.aparatos.filter(x => !sinBuzon.includes(x.endpoint)) });

    if (!n.correo || !f.ajustes.correo || !f.correo) return;
    await pausa(bien ? ESPERA.haSonado : ESPERA.sinSonar);
    if (await n.visto?.()) return;
    // Se apunta antes de mandarlo: si ha escrito tres mensajes seguidos hay tres esperando a la vez, y sale uno
    let toca = false, antes: { el: number; hasta: number } | undefined;
    const g = await cambiar(nombre, f => {
        antes = f?.correos[n.hilo];
        const van = hoyVan(f?.hoy);
        toca = !!f && f.ajustes.correo && f.ajustes[DE[n.que]] && f.abierta < n.cuando && van.n < TOPE.recibe && (!antes || antes.el < f.abierta || Date.now() - antes.el > DIA);
        return f && toca ? { ...f, hoy: { dia: van.dia, n: van.n + 1 }, correos: { ...Object.fromEntries(Object.entries(f.correos).filter(([, x]) => Date.now() - x.el < 30 * DIA)), [n.hilo]: { el: Date.now(), hasta: n.cuando } } } : f;
    });
    if (!g || !toca) return;
    let puede = false;
    await cambiar(nombreDeFicha(yo.uid), f => { const van = hoyVan(f?.provoca); puede = van.n < TOPE.provoca; return puede ? { ...(f ?? nueva({ uid: yo.uid, correo: '', correoOk: false })), provoca: { dia: van.dia, n: van.n + 1 } } : f; });
    if (!puede || espera('correos', TOPE.todos, DIA)) { console.error('avisos: tope de correos', puede ? 'de todos' : 'de una persona'); return; }

    const baja = `${WEB}/api/avisos?baja=${nombre}.${sello('baja', nombre)}`, conSello = new URL(n.a, WEB);
    conSello.searchParams.set('correo', sello('correo', `${nombre} ${g.correo}`));
    const c = g.correoOk ? correo({ ...await n.correo(g), motivo: MOTIVO, baja })
        // Puede que la dirección no sea suya (se equivocó al apuntarse): ni nombres ni lo que ha escrito nadie
        : correo({
            asunto: 'Tienes algo nuevo en Musikeeo', previo: 'Ábrelo para ver quién es.', titulo: 'Tienes algo nuevo en Musikeeo', parrafo: 'Ábrelo desde aquí para ver quién es y qué te dice. Los próximos correos ya te lo contarán.',
            boton: { texto: 'Ver quién es', a: conSello.href }, motivo: 'Este correo está puesto en una cuenta de Musikeeo. Si no es tuya, alguien se equivocó al escribirlo.', baja,
        });
    if (await escribirA(g.correo, c, { id: sello('envio', `${nombre} ${n.hilo} ${n.cuando}`).slice(0, 40), baja })) return;
    // No ha salido: que lo pueda intentar lo siguiente que pase
    await cambiar(nombre, f => f && { ...f, correos: Object.fromEntries([...Object.entries(f.correos).filter(([k]) => k !== n.hilo), ...(antes ? [[n.hilo, antes] as const] : [])]) });
}

interface Peticion { method?: string; headers?: Cabeceras; query?: Record<string, string | string[] | undefined>; body?: unknown }
interface Respuesta { status(code: number): Respuesta; json(body: unknown): unknown; setHeader(name: string, value: string): unknown }
const queSea = (e: unknown) => e instanceof Error ? e.message.slice(0, 200) : 'desconocido';

export default async function handler(req: Peticion, res: Respuesta) {
    res.setHeader('Cache-Control', 'no-store');
    if (!hayAvisos()) return res.status(503).json({ error: 'Sin avisos' });
    const salud = req.query?.salud;
    if (typeof salud === 'string') {
        if (!igual(salud, sello('salud', 'mira')) || espera('salud', 6, 10 * MINUTO)) return res.status(404).json({ error: 'No hay nada aquí' });
        const desde = Date.now();
        waitUntil(pausa(ESPERA.haSonado).then(() => cambiar(nombreDeFicha('salud'), f => f && { ...f, vistoEl: desde })).catch(e => console.error('avisos: salud', queSea(e))));
        return res.status(202).json({ desde });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Solo POST' });
    try {
        const idToken = cabecera(req.headers, 'authorization')?.replace(/^Bearer /, '') ?? '', yo = await quienEs(idToken);
        if (!yo) return res.status(401).json({ error: 'Hay que entrar' });
        if (espera(`avisar:${yo.uid}`, 60, 10 * MINUTO)) return res.status(429).json({ error: 'Demasiados avisos' });
        const n = await novedad({ uid: yo.uid, idToken }, (req.body ?? {}) as Record<string, unknown>);
        if (!n) return res.status(404).json({ error: 'No hay nada que avisar' });
        // Al mismo, veinte en diez minutos: quien escriba en ráfaga no le tiene el móvil sonando sin parar
        if (espera(`avisar:${yo.uid}>${n.para}`, 20, 10 * MINUTO)) return res.status(429).json({ error: 'Demasiados avisos' });
        waitUntil(avisa(n, yo).catch(e => console.error('avisos:', n.que, queSea(e))));
        return res.status(202).json({ va: true });
    } catch (e) {
        // Lo que las reglas no le dejan ver es como si no estuviera
        if (e instanceof FalloFirestore && e.estado === 403) return res.status(404).json({ error: 'No hay nada que avisar' });
        console.error('avisar:', queSea(e));
        return res.status(502).json({ error: 'No se ha podido avisar' });
    }
}
