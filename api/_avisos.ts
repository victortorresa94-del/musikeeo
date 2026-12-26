// Los avisos por dentro: qué se guarda de cada persona y cómo se llama a su móvil o se le escribe.
// Quién avisa y cuándo, en api/avisar.ts; lo que cada uno enciende y apaga, en api/avisos.ts.
//
// Este servidor no tiene llave de administrador de Firebase. Tiene una cuenta normal, la suya, y en ella
// guarda una ficha por persona (su correo, sus aparatos y lo que no ha visto). Van en la colección `chats`
// porque sus reglas ya dejan justo eso: un documento solo lo leen y lo cambian sus participantes, y aquí
// los dos son él. Ni salen en los mensajes de nadie ni los puede abrir nadie más.
// De un solo secreto (AVISOS_SECRETO) salen su correo, su contraseña, el nombre de cada ficha, los enlaces
// de baja y la clave con la que se firman las notificaciones. Cambiarlo es empezar de cero.

import { createECDH, createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
import { generateRequestDetails } from 'web-push';
import { FalloFirestore, entrarComo, poner, traer, type Sesion } from './_firestore.js';

const secreto = () => process.env.AVISOS_SECRETO?.trim() ?? '';
/** Sin el secreto no hay avisos, y la app ni los enseña */
export const hayAvisos = () => secreto().length >= 32;
const saca = (para: string) => Buffer.from(hkdfSync('sha256', secreto(), 'musikeeo-avisos', para, 32));
/** Un sello que solo sabe poner este servidor */
export const sello = (para: string, de: string) => createHmac('sha256', saca(para)).update(de).digest('base64url');
export const igual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const pausa = (ms: number) => new Promise<void>(ok => { setTimeout(ok, ms); });

// ——— La ficha de cada persona ———
export type Que = 'mensaje' | 'apuntado' | 'respuesta' | 'comentario';
export interface Ajustes { correo: boolean; mensajes: boolean; bolos: boolean; comentarios: boolean }
export interface Aparato { endpoint: string; p256dh: string; auth: string; origen: string; desde: number; /** No suena hasta esta hora: está tocando */ silencio?: number; /** Se encendió en un enlace de prueba de Vercel */ prueba?: boolean }
/** Lo que sale en «Avisos». Los mensajes no van aquí: ya tienen su sitio */
export interface Aviso { id: string; que: Que; titulo: string; texto: string; a: string; cuando: number; quien: string; foto?: string }
export interface Ficha {
    uid: string; correo: string;
    /** El correo es suyo seguro: lo ha confirmado. Mientras no, no se le manda nada que haya escrito otro */
    correoOk: boolean;
    ajustes: Ajustes; aparatos: Aparato[]; lista: Aviso[];
    /** Cuándo miró la lista, y cuándo abrió la app por última vez */
    vistoEl: number; abierta: number;
    /** De qué se le ha avisado desde que la abrió: el número del icono */
    sinAbrir: string[];
    /** El último correo de cada cosa: cuándo, y hasta qué contaba */
    correos: Record<string, { el: number; hasta: number }>;
    /** Cuántos ha recibido hoy, y cuántos les han llegado a otros por algo que ha hecho esta persona */
    hoy: { dia: string; n: number }; provoca: { dia: string; n: number };
}
const NUEVA: Ficha = { uid: '', correo: '', correoOk: false, ajustes: { correo: true, mensajes: true, bolos: true, comentarios: true }, aparatos: [], lista: [], vistoEl: 0, abierta: 0, sinAbrir: [], correos: {}, hoy: { dia: '', n: 0 }, provoca: { dia: '', n: 0 } };

let entrada: Promise<{ sesion: Sesion; hasta: number }> | undefined;
/** La sesión de este servidor. Dura una hora */
async function propia(): Promise<Sesion> {
    const ya = await entrada?.catch(() => undefined);
    if (ya && ya.hasta > Date.now()) return ya.sesion;
    entrada = entrarComo(`avisos-${saca('cuenta').toString('hex').slice(0, 20)}@musikeeo.com`, saca('contraseña').toString('base64url'));
    return (await entrada).sesion;
}
export const nombreDeFicha = (uid: string) => `avisos-${sello('ficha', uid)}`;

/** La ficha por su nombre (el de los enlaces de los correos). null, si no la hay o se ha borrado la cuenta */
async function abrir(nombre: string) {
    const s = await propia(), d = await traer(s, 'chats', nombre), quien = d?.campos.participants;
    if (d && !(Array.isArray(quien) && quien.length && quien.every(p => p === s.uid))) throw new Error('Esa ficha no es de este servidor');
    const c = d?.campos as Partial<Ficha> | undefined;
    return { s, version: d?.version, ficha: c?.uid ? { ...NUEVA, ...c, ajustes: { ...NUEVA.ajustes, ...c.ajustes } } : null };
}
export const leerFicha = async (nombre: string) => (await abrir(nombre)).ficha;

/** Cambia la ficha sin pisar lo que esté escribiendo otra llamada a la vez: si ha cambiado, se relee y se
 *  vuelve a hacer. Si `como` devuelve lo mismo que le llega (o null), no se escribe nada */
export async function cambiar(nombre: string, como: (f: Ficha | null) => Ficha | null): Promise<Ficha | null> {
    for (let i = 0; ; i++) {
        const { s, version, ficha } = await abrir(nombre), luego = como(ficha);
        if (!luego || luego === ficha) return ficha;
        try {
            await poner(s, ['chats', nombre], { ...luego, participants: [s.uid, s.uid], updatedAt: Date.now() }, version);
            return luego;
        } catch (e) {
            if (i >= 6 || !(e instanceof FalloFirestore) || ![400, 409, 429].includes(e.estado)) throw e;
            await pausa(60 * 2 ** i * (0.5 + Math.random()));
        }
    }
}
export const nueva = (de: Pick<Ficha, 'uid' | 'correo' | 'correoOk'>): Ficha => ({ ...NUEVA, ...de, vistoEl: Date.now(), abierta: Date.now() });
/** Al borrar la cuenta. Las reglas no dejan quitar el documento: se queda sin nada dentro */
export async function vaciar(nombre: string) {
    const { s, version } = await abrir(nombre);
    if (version) await poner(s, ['chats', nombre], { participants: [s.uid, s.uid], updatedAt: 0 }, version);
}

// ——— Las notificaciones ———
let claves: { publicKey: string; privateKey: string } | undefined;
/** El móvil se apunta con la pública, y desde entonces solo hace caso a lo que venga firmado con la otra */
export function clavesPush() {
    for (let i = 0; !claves; i++) {
        const curva = createECDH('prime256v1'), privada = saca(`push-${i}`);
        try { curva.setPrivateKey(privada); } catch { continue; } // una de cada cuatro mil millones no sirve
        claves = { publicKey: curva.getPublicKey('base64url'), privateKey: privada.toString('base64url') };
    }
    return claves;
}

// La dirección la manda el móvil: sin mirarla, se podría hacer que este servidor llamara a cualquier sitio.
// Son los buzones de Chrome, Safari, Firefox y Edge
const BUZONES = /(^|\.)(googleapis\.com|google\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
export function esBuzon(endpoint: unknown): endpoint is string {
    if (typeof endpoint !== 'string' || endpoint.length > 1000) return false;
    try {
        const u = new URL(endpoint);
        return u.protocol === 'https:' && !u.port && !u.username && BUZONES.test(u.hostname);
    } catch { return false; }
}

const corta = (t: string, max: number) => t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
export interface Llamada { titulo: string; texto: string; a: string; hilo: string; foto?: string; /** El número del icono */ globo: number }
/** Suena en esos aparatos. Dice en cuántos ha entrado y cuáles ya no existen (quitó la app o el permiso).
 *  Va como lo pide Apple (https://webkit.org/blog/16535): el iPhone lo enseña sin despertar a la app, y los
 *  demás lo leen en public/service-worker.js. Lo nuevo de un mismo hilo se pone encima de lo de antes */
export async function llamar(aparatos: Aparato[], x: Llamada) {
    const sinBuzon: string[] = [];
    let bien = 0;
    await Promise.all(aparatos.map(async ({ endpoint, p256dh, auth, origen }) => {
        try {
            const notification = { title: corta(x.titulo, 90), body: corta(x.texto, 240), navigate: origen + x.a, lang: 'es-ES', tag: x.hilo, icon: x.foto || `${origen}/icons/musikeeo-192.png`, silent: false, app_badge: String(x.globo) };
            const { body, headers } = generateRequestDetails({ endpoint, keys: { p256dh, auth } }, JSON.stringify({ web_push: 8030, app_badge: x.globo, notification }), {
                TTL: 3 * 24 * 3600, urgency: 'high', topic: sello('hilo', x.hilo).slice(0, 32), contentEncoding: 'aes128gcm', vapidDetails: { subject: 'https://www.musikeeo.com', ...clavesPush() },
            });
            const cabeceras = Object.fromEntries(Object.entries(headers).filter(([k]) => k !== 'Content-Length').map(([k, v]) => [k, String(v)]));
            const r = await fetch(endpoint, { method: 'POST', headers: cabeceras, body: new Uint8Array(body), signal: AbortSignal.timeout(8000) });
            if (r.ok) bien++;
            else if (r.status === 404 || r.status === 410) sinBuzon.push(endpoint);
            else console.error('avisos: notificación', new URL(endpoint).hostname, r.status, (await r.text().catch(() => '')).slice(0, 120));
        } catch (e) {
            console.error('avisos: notificación', e instanceof Error ? e.message : 'desconocido');
        }
    }));
    return { bien, sinBuzon };
}

// ——— Los correos ———
// AVISOS_CORREO: «re_clave Musikeeo <avisos@musikeeo.com>», y detrás de una barra los de reserva. Cada clave
// solo puede enviar, y solo desde su dominio. Mientras el primero no esté verificado, salen por el siguiente
const remitentes = () => (process.env.AVISOS_CORREO ?? '').split('|').flatMap(r => { const m = r.trim().match(/^(\S+)\s+(.+@.+)$/); return m ? [{ clave: m[1], de: m[2] }] : []; });
const cerrados = new Map<string, number>();
export interface Correo { asunto: string; html: string; texto: string }
/** Por qué remitente ha salido, o null. `id`: el mismo correo no sale dos veces aunque se pida dos. `baja`: el
 *  botón de baja del propio Gmail o Mail */
export async function escribirA(para: string, c: Correo, { id, baja }: { id: string; baja: string }): Promise<string | null> {
    for (const { clave, de } of remitentes()) {
        if ((cerrados.get(de) ?? 0) > Date.now()) continue;
        for (let i = 0; i < 3; i++) {
            const r = await fetch('https://api.resend.com/emails', {
                method: 'POST', signal: AbortSignal.timeout(10_000),
                headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json', 'User-Agent': 'musikeeo', 'Idempotency-Key': `${id}-${sello('remitente', de).slice(0, 8)}` },
                body: JSON.stringify({ from: de, to: [para], reply_to: 'hola@musikeeo.com', subject: c.asunto, html: c.html, text: c.texto, headers: { 'List-Unsubscribe': `<${baja}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }),
            }).catch(() => null);
            if (r?.ok) return de;
            if (r && r.status < 500 && r.status !== 429) {
                const dice = (await r.text().catch(() => '')).slice(0, 160);
                // Su dominio aún no está verificado (Resend contesta 400 o 403) o la clave ya no vale: ni se intenta en diez minutos
                if (r.status === 401 || r.status === 403 || /domain|api key/i.test(dice)) { cerrados.set(de, Date.now() + 10 * 60_000); console.info('avisos: remitente en espera', de, r.status); }
                else console.error('avisos: correo', r.status, dice);
                break;
            }
            await pausa(1000 * 2 ** i);
        }
    }
    console.error('avisos: el correo no ha salido por ningún remitente');
    return null;
}
