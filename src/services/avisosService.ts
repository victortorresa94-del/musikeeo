// Los avisos de esta cuenta en este aparato: encenderlos, apagarlos, decir que ya se ha visto y pedir que
// se avise a otro. A quién le suena, qué dice y cuándo sale un correo lo decide el servidor (api/avisar.ts).
// Cómo va todo, en docs/AVISOS.md. Sin servidor (npm run dev, o un despliegue sin el secreto) no hay
// avisos: `estadoAvisos().queda` es null y la app no los enseña.

import type { User as Cuenta } from 'firebase/auth';
import { waitForPendingWrites } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { aBytes, apuntar, mismaClave, porAvisar, quePuede, tachar, tocaDecirlo, type AjustesAvisos, type Datos, type Queda } from '../lib/avisos';
import { esAppInstalada } from '../lib/directo';

// ——— Lo que dijo el servidor la última vez. Se guarda, para enseñarlo al momento al abrir ———
const GUARDADO = (uid: string) => `musikeeo-avisos-v1:${uid}`;
/** La dirección con la que se apuntó este aparato para esta persona. Se queda al cerrar la sesión: si vuelve, vuelve a sonar */
const AQUI = (uid: string) => `musikeeo-avisos-aqui:${uid}`;
const lee = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const escribe = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

interface Estado { uid: string; queda: Queda | null }
let estado: Estado = { uid: '', queda: null };
/** Interruptores tocados que el servidor aún no ha confirmado */
let encima: Partial<AjustesAvisos> = {};
const oyentes = new Set<() => void>();
export const oirAvisos = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const estadoAvisos = () => estado;
const pon = (uid: string, queda: Queda | null) => { estado = { uid, queda: queda && { ...queda, ajustes: { ...queda.ajustes, ...encima } } }; oyentes.forEach(f => f()); };

const conTope = <T>(p: Promise<T>, ms: number) => new Promise<T>((ok, mal) => { const t = window.setTimeout(() => mal(new Error('Tarda demasiado')), ms); p.then(ok, mal).finally(() => window.clearTimeout(t)); });
const suscripcion = async () => (await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription()) ?? undefined;

/** Quien está borrando su cuenta: que nada de lo que toque mientras tanto le vuelva a abrir la ficha */
let borrada = '';
/** Una llamada detrás de otra: si se cruzaran, la respuesta vieja pisaría a la nueva */
let cola: Promise<unknown> = Promise.resolve();
/** Contesta el estado HTTP; 0 si no se ha llegado al servidor */
function pide(accion: string, datos: Record<string, unknown> = {}): Promise<number> {
    const va = cola.then(async () => {
        const quien = auth.currentUser;
        if (!quien || quien.uid === borrada) return 0;
        const [sesion, s] = await Promise.all([quien.getIdToken(), suscripcion()]);
        // Con una rayita la red no falla, se queda colgada: a los 25 s pasa la siguiente
        const r = await conTope(fetch('/api/avisos', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion}` }, body: JSON.stringify({ accion, endpoint: s?.endpoint, ...datos }) }), 25_000);
        const dice = r.headers.get('content-type')?.includes('json') ? await r.json() as Queda : null;
        if (estado.uid !== quien.uid || auth.currentUser?.uid !== quien.uid) return r.status;
        if (r.ok && dice?.ajustes) { escribe(GUARDADO(quien.uid), JSON.stringify(dice)); pon(quien.uid, dice); }
        else if (r.status === 503 || r.status === 404 || r.status === 405) pon(quien.uid, null);
        return r.status;
    }).catch(() => 0);
    cola = va;
    return va;
}

// ——— Este aparato ———
export const puedeAvisar = () => quePuede({
    ua: navigator.userAgent, plataforma: navigator.platform, dedos: navigator.maxTouchPoints, instalada: esAppInstalada(),
    tieneTodo: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, permiso: 'Notification' in window ? Notification.permission : undefined,
});
export const encendidoAqui = (uid = estado.uid) => !!uid && lee(AQUI(uid)) !== null && puedeAvisar() === 'si' && Notification.permission === 'granted';

/** Quien las recibe es el service worker. Recién publicada una versión puede estar aún bajándose, y el de
 *  antes no sabría qué hacer con ellas */
async function registro() {
    const r = await navigator.serviceWorker.ready, nuevo = r.installing ?? r.waiting;
    if (nuevo) await new Promise<void>(ok => { const mira = () => { if (nuevo.state === 'activated' || nuevo.state === 'redundant') ok(); }; nuevo.addEventListener('statechange', mira); mira(); });
    return r;
}
async function suscribe(uid: string, callado: boolean) {
    const clave = aBytes(estado.queda!.clave), { pushManager } = await conTope(registro(), 30_000), antes = await pushManager.getSubscription();
    if (antes && (antes.endpoint !== lee(AQUI(uid)) || !mismaClave(antes.options.applicationServerKey, clave))) await antes.unsubscribe();
    const s = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
    if (await pide('aparato', { suscripcion: s.toJSON(), callado }) === 200) { escribe(AQUI(uid), s.endpoint); pon(uid, estado.queda); return true; }
    if (!callado) await s.unsubscribe();
    return false;
}

/** Pide permiso, lo apunta y suena una de prueba. El permiso va lo primero: el iPhone solo lo pide si es lo
 *  primero que pasa al tocar el botón */
export async function encender(): Promise<'si' | 'no' | 'bloqueado' | 'mal'> {
    const permiso = await Notification.requestPermission();
    if (permiso !== 'granted') { pon(estado.uid, estado.queda); return permiso === 'denied' ? 'bloqueado' : 'no'; }
    try { return await suscribe(estado.uid, false) ? 'si' : 'mal'; } catch (e) { console.error('No se han podido encender los avisos:', e); return 'mal'; }
}
export async function apagar() {
    const { uid, queda } = estado, s = await suscripcion();
    escribe(AQUI(uid), null);
    pon(uid, queda);
    await s?.unsubscribe();
    if (s) await pide('quitar', { endpoint: s.endpoint });
}

/** Al abrir la app: si el navegador ha tirado la dirección, o el servidor ya no la tiene, se apunta otra vez
 *  sin que suene. Y si la que hay es de otra cuenta que entró aquí antes, se quita */
async function repara(uid: string) {
    if (tocan || !estado.queda || puedeAvisar() !== 'si') return;
    const s = await suscripcion(), aqui = lee(AQUI(uid));
    if (aqui === null) await s?.unsubscribe();
    else if (Notification.permission === 'granted' && !(s && s.endpoint === aqui && estado.queda.aqui && mismaClave(s.options.applicationServerKey, aBytes(estado.queda.clave)))) await suscribe(uid, true);
}

// ——— Que ya se ha visto ———
let dicho = 0, tocan = 0;
/** Está usando la app: lo que tuviera pendiente ya lo ve aquí. Si está tocando, además, este aparato no suena */
export function hola(mas: { correo?: string } = {}) {
    dicho = Date.now();
    return pide('hola', tocan ? { ...mas, tocando: true } : { ...mas });
}
/** Ha llegado algo con la app delante: se enseña, pero no se da por visto. Puede que delante no haya nadie */
export const refrescar = () => pide('lista');
/** `ultimo`: cuándo ha llegado lo último que tiene sin ver */
export function sigueAqui(ultimo = 0) { if (estado.queda && !tocan && document.visibilityState === 'visible' && tocaDecirlo(Date.now(), dicho, ultimo)) void hola(); }
/** Se está tocando con este aparato: que no suene. Devuelve cómo acabar */
export function enSilencio() {
    if (++tocan === 1 && encendidoAqui()) void hola();
    return () => { if (--tocan === 0 && encendidoAqui()) void hola(); };
}

/** Entra alguien (o se abre la app con la sesión puesta). Devuelve cómo dejar de estar pendiente */
export function empezar(uid: string) {
    let queda: Queda | null = null;
    try { queda = JSON.parse(lee(GUARDADO(uid)) || 'null') as Queda | null; } catch { /* se pide otra vez */ }
    encima = {};
    pon(uid, queda);
    void hola().then(() => estado.uid === uid ? repara(uid) : undefined).catch(e => console.warn('Los avisos de este aparato:', e)).then(() => repasa(uid));
    // Vuelve a la app, o vuelve la cobertura: lo que cambió mientras no estaba
    const vuelve = () => { if (document.visibilityState === 'visible') { limpiaIcono(); if (Date.now() - dicho > 20_000) void hola(); } };
    const hayRed = () => { void hola(); void repasa(uid); };
    limpiaIcono();
    document.addEventListener('visibilitychange', vuelve);
    window.addEventListener('online', hayRed);
    return () => { document.removeEventListener('visibilitychange', vuelve); window.removeEventListener('online', hayRed); if (estado.uid === uid) pon('', null); };
}
/** El número del icono */
const limpiaIcono = () => { void navigator.clearAppBadge?.().catch(() => { /* aquí no se puede */ }); };

export const avisosVistos = () => pide('visto');
/** false si no se ha podido guardar: el interruptor vuelve a como estaba */
export async function ajustar(que: keyof AjustesAvisos, si: boolean) {
    const { uid, queda } = estado, antes = queda?.ajustes[que];
    encima = { ...encima, [que]: si };
    pon(uid, queda);
    const bien = await pide('ajustes', { [que]: si }) === 200;
    if (encima[que] === si) { encima = { ...encima }; delete encima[que]; }
    if (!bien && estado.uid === uid && estado.queda) pon(uid, { ...estado.queda, ajustes: { ...estado.queda.ajustes, [que]: antes ?? !si } });
    return bien;
}

/** Al cerrar la sesión, con la sesión todavía puesta. Sin red no se espera: el móvil deja de sonar igual */
export async function despedirse() {
    escribe(GUARDADO(estado.uid), null);
    const s = await suscripcion().catch(() => undefined);
    if (s) await conTope(Promise.all([s.unsubscribe(), pide('quitar', { endpoint: s.endpoint })]), 3000).catch(() => { /* el buzón ya no existe */ });
}
/** Al borrar la cuenta: ni aparatos, ni correo, ni lista */
export async function borrarAvisos() {
    const s = await suscripcion().catch(() => undefined);
    await s?.unsubscribe().catch(() => false);
    const r = await pide('borrar');
    if (r >= 500 && r !== 503) throw new Error(`No se han borrado los avisos (${r})`);
    borrada = estado.uid;
}
/** Para «Descargar mis datos» */
export const misAvisos = () => estado.queda && { ajustes: estado.queda.ajustes, aparatos: estado.queda.aparatos, avisos: estado.queda.lista };

// ——— Que le llegue al otro ———
/** La sesión con la que se pide. El servidor espera unos minutos antes de mandar el correo y mira con ella
 *  si ya lo ha leído: si va a caducar antes, se pide otra */
async function sesionConRato(quien: Cuenta) {
    const { token, expirationTime } = await quien.getIdTokenResult();
    return Date.parse(expirationTime) - Date.now() > 6 * 60_000 ? token : quien.getIdToken(true);
}
/** No frena nada ni enseña fallos: si no se puede, lo verá al abrir la app */
async function manda(uid: string, d: Datos) {
    const quien = auth.currentUser;
    if (quien?.uid !== uid || !tachar(uid, d)) return;
    const r = await sesionConRato(quien)
        .then(sesion => fetch('/api/avisar', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion}` }, body: JSON.stringify(d) }))
        .then(x => x.status, () => 0);
    // Otra vez será, si no ha escrito nada más mientras tanto
    if ((!r || r === 502) && !porAvisar(uid).some(x => x.que === 'mensaje' && d.que === 'mensaje' && x.chat === d.chat)) apuntar(uid, d);
}
/** Escribe algo y, cuando ha llegado al servidor, pide que se avise al otro */
export async function yAvisar<T>(d: Datos, escribirlo: () => Promise<T>): Promise<T> {
    const uid = auth.currentUser?.uid;
    if (uid) apuntar(uid, d);
    try {
        const r = await escribirlo();
        if (uid) void manda(uid, d);
        return r;
    } catch (e) { if (uid) tachar(uid, d); throw e; }
}
/** Lo que se escribió sin cobertura y ha salido más tarde */
async function repasa(uid: string) {
    if (!porAvisar(uid).length) return;
    try { await waitForPendingWrites(db); } catch { return; } // ha cambiado de cuenta
    for (const d of porAvisar(uid)) await manda(uid, d);
}
