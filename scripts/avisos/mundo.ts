// Un Firebase, un Resend y unos móviles de mentira para probar los avisos sin salir a internet, con un
// reloj que se adelanta a mano: esperar cuatro minutos no tarda nada. Se importa ANTES que api/avisar.
import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { mock } from 'node:test';

process.env.AVISOS_SECRETO = 'un-secreto-de-prueba-con-mas-de-32-letras';
process.env.AVISOS_CORREO = 're_uno Musikeeo <avisos@musikeeo.com> | re_dos Musikeeo <avisos@reserva.es>';
mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.parse('2026-12-26T10:00:00Z') });
/** Deja que acabe todo lo que esté a medias y no espere al reloj */
export const calma = async () => { for (let i = 0; i < 40; i++) await new Promise(ok => { setImmediate(ok); }); };
export async function avanza(segundos: number) { for (let i = 0; i < segundos * 2; i++) { mock.timers.tick(500); await calma(); } }
/** De golpe, cuando no queda nada a medias */
export const salta = (horas: number) => { mock.timers.tick(horas * 3_600_000); };

// Lo que se deja para después de contestar
const pendientes: Promise<unknown>[] = [];
(globalThis as Record<symbol, unknown>)[Symbol.for('@vercel/request-context')] = { get: () => ({ waitUntil: (p: Promise<unknown>) => { pendientes.push(p); } }) };

// ——— Firestore ———
type Valor = Record<string, unknown>;
interface Guardado { fields: Record<string, Valor>; createTime: string; updateTime: string }
export const docs = new Map<string, Guardado>();
const BASE = 'projects/musikeeo-8e766/databases/(default)/documents/';
let escrituras = 0;
const hora = () => new Date(Date.now()).toISOString().replace('Z', `${String(++escrituras).padStart(6, '0')}Z`);
const aValor = (v: unknown): Valor => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) }
    : Array.isArray(v) ? { arrayValue: { values: v.map(aValor) } } : v ? { mapValue: { fields: aCampos(v as Record<string, unknown>) } } : { nullValue: null };
const aCampos = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, aValor(v)]));
const deValor = (v: Valor): unknown => 'integerValue' in v ? Number(v.integerValue) : 'arrayValue' in v ? ((v.arrayValue as { values?: Valor[] }).values ?? []).map(deValor) : 'mapValue' in v ? deCampos((v.mapValue as { fields?: Record<string, Valor> }).fields ?? {}) : Object.values(v)[0];
const deCampos = (f: Record<string, Valor>) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, deValor(v)]));
export const pon = (ruta: string, campos: Record<string, unknown>) => { const antes = docs.get(ruta); docs.set(ruta, { fields: { ...antes?.fields, ...aCampos(campos) }, createTime: antes?.createTime ?? hora(), updateTime: hora() }); };
export const mira = (ruta: string) => { const d = docs.get(ruta); return d ? deCampos(d.fields) : undefined; };

function firestore(url: URL, op?: RequestInit) {
    const ruta = decodeURIComponent(url.pathname.slice('/v1/'.length + BASE.length)), crudo = (r: string) => ({ name: BASE + r, ...docs.get(r)! });
    if (ruta.endsWith(':runQuery')) {
        const { from, orderBy, limit } = JSON.parse(String(op?.body)).structuredQuery, bajo = `${ruta.slice(0, -':runQuery'.length)}/${from[0].collectionId}/`, campo = orderBy[0].field.fieldPath;
        const salen = [...docs.keys()].filter(k => k.startsWith(bajo) && !k.slice(bajo.length).includes('/')).sort((x, y) => Number(mira(y)![campo]) - Number(mira(x)![campo])).slice(0, limit);
        return Response.json(salen.length ? salen.map(r => ({ document: crudo(r) })) : [{}]);
    }
    if (url.pathname.endsWith('/documents:commit')) {
        const [{ update, currentDocument: { exists, updateTime } }] = JSON.parse(String(op?.body)).writes, cual = update.name.slice(BASE.length), ya = docs.get(cual);
        if (exists === false && ya) return Response.json({ error: { status: 'ALREADY_EXISTS' } }, { status: 409 });
        if (updateTime && ya?.updateTime !== updateTime) return Response.json({ error: { status: 'FAILED_PRECONDITION' } }, { status: 400 });
        docs.set(cual, { fields: update.fields, createTime: ya?.createTime ?? hora(), updateTime: hora() });
        return Response.json({ writeResults: [{ updateTime: docs.get(cual)!.updateTime }] });
    }
    return docs.has(ruta) ? Response.json(crudo(ruta)) : Response.json({ error: { status: 'NOT_FOUND' } }, { status: 404 });
}

// ——— Las cuentas. La sesión de «marta» es «sesion-marta» ———
export const gente: Record<string, { email: string; emailVerified: boolean }> = {};
let robot: { email: string; password: string } | null = null;
function cuentas(que: string, b: Record<string, string>) {
    const mal = (message: string) => Response.json({ error: { message } }, { status: 400 });
    if (que === 'lookup') { const uid = b.idToken.replace(/^sesion-/, ''), c = gente[uid]; return c ? Response.json({ users: [{ localId: uid, ...c }] }) : mal('INVALID_ID_TOKEN'); }
    const entra = () => Response.json({ localId: 'robot', idToken: 'sesion-robot', expiresIn: '3600' });
    if (que === 'signUp') { assert.equal(robot, null, 'la cuenta de los avisos se hace una vez'); robot = { email: b.email, password: b.password }; return entra(); }
    assert.equal(que, 'signInWithPassword');
    return robot?.email === b.email && robot.password === b.password ? entra() : mal('INVALID_LOGIN_CREDENTIALS');
}

// ——— Los móviles: abren el sobre con su llave, como hace el navegador ———
export interface Sonido { web_push: number; app_badge: number; notification: { title: string; body: string; navigate: string; tag: string; icon: string; app_badge: string } }
export interface Movil { suscripcion: { endpoint: string; keys: { p256dh: string; auth: string } }; suena: Sonido[]; /** Lo que contesta su buzón */ estado: number }
const moviles = new Map<string, Movil & { abre: (sobre: Buffer) => string }>();
export function movil(nombre: string): Movil {
    const curva = createECDH('prime256v1'), publica = curva.generateKeys(), auth = randomBytes(16), endpoint = `https://fcm.googleapis.com/fcm/send/${nombre}`;
    const abre = (sobre: Buffer) => {   // RFC 8291
        const sal = sobre.subarray(0, 16), suya = sobre.subarray(21, 21 + sobre[20]), dentro = sobre.subarray(21 + sobre[20]);
        const saca = (clave: Buffer, s: Buffer, para: Buffer, n: number) => Buffer.from(hkdfSync('sha256', clave, s, para, n));
        const ikm = saca(curva.computeSecret(suya), auth, Buffer.concat([Buffer.from('WebPush: info\0'), publica, suya]), 32);
        const d = createDecipheriv('aes-128-gcm', saca(ikm, sal, Buffer.from('Content-Encoding: aes128gcm\0'), 16), saca(ikm, sal, Buffer.from('Content-Encoding: nonce\0'), 12));
        d.setAuthTag(dentro.subarray(-16));
        const claro = Buffer.concat([d.update(dentro.subarray(0, -16)), d.final()]);
        return claro.subarray(0, claro.lastIndexOf(2)).toString('utf8');
    };
    const m = { suscripcion: { endpoint, keys: { p256dh: publica.toString('base64url'), auth: auth.toString('base64url') } }, suena: [] as Sonido[], estado: 201, abre };
    moviles.set(endpoint, m);
    return m;
}
function suena(url: string, op?: RequestInit) {
    const m = moviles.get(url), c = new Headers(op?.headers);
    assert.ok(m, `un buzón que no es de nadie: ${url}`);
    // La firma: sin ella (o con otra clave) el buzón de verdad contesta 403
    const [, t, k] = c.get('authorization')!.match(/^vapid t=([^,]+), ?k=(.+)$/)!, [cabeza, cuerpo, firma] = t.split('.'), publica = Buffer.from(k, 'base64url');
    const llave = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: publica.subarray(1, 33).toString('base64url'), y: publica.subarray(33).toString('base64url') }, format: 'jwk' });
    assert.ok(verify('sha256', Buffer.from(`${cabeza}.${cuerpo}`), { key: llave, dsaEncoding: 'ieee-p1363' }, Buffer.from(firma, 'base64url')));
    assert.equal(JSON.parse(Buffer.from(cuerpo, 'base64url').toString()).aud, new URL(url).origin);
    assert.equal(c.get('content-encoding'), 'aes128gcm');
    if (m.estado < 300) m.suena.push(JSON.parse(m.abre(Buffer.from(op!.body as Uint8Array))) as Sonido);
    return new Response(null, { status: m.estado });
}

// ——— Resend ———
export interface Recibido { from: string; to: string[]; subject: string; html: string; text: string; headers: Record<string, string>; reply_to: string; clave: string }
export const correos: Recibido[] = [];
/** Los dominios que aún no están verificados. Lo que contesta Resend de verdad con una clave que solo vale para uno así */
export const sinVerificar = new Set<string>();
/** Que Resend falle con este estado las próximas veces */
export const fallos: number[] = [];
const enviados = new Set<string>();
function resend(op?: RequestInit) {
    const b = JSON.parse(String(op?.body)) as Recibido, c = new Headers(op?.headers), id = c.get('idempotency-key')!;
    if (fallos.length) return Response.json({ message: 'no' }, { status: fallos.shift() });
    if ([...sinVerificar].some(d => b.from.includes(`@${d}>`))) return Response.json({ message: 'The associated domain with your API key is not verified. Please, create a new API key with full access or with a verified domain.', statusCode: 400 }, { status: 400 });
    if (!enviados.has(id)) { enviados.add(id); correos.push({ ...b, clave: c.get('authorization')!.replace('Bearer ', '') }); }
    return Response.json({ id: 'x' });
}

globalThis.fetch = (async (a: string, op?: RequestInit) => {
    const url = new URL(a);
    if (url.hostname === 'firestore.googleapis.com') return firestore(url, op);
    if (url.hostname === 'identitytoolkit.googleapis.com') return cuentas(url.pathname.split(':')[1], JSON.parse(String(op?.body)));
    if (url.hostname === 'api.resend.com') return resend(op);
    return suena(a, op);
}) as typeof fetch;
/** Lo que se apunta en el registro de errores */
export const registro: string[] = [];
console.error = (...x: unknown[]) => { registro.push(x.join(' ')); };

// ——— Llamar a las funciones como las llama la app ———
interface Peticion { method?: string; headers?: Record<string, string>; query?: Record<string, string>; body?: unknown }
export type Funcion = (req: Peticion, res: never) => Promise<unknown>;
export async function llama(f: unknown, req: Peticion) {
    const sale = { estado: 0, cuerpo: {} as Record<string, unknown>, texto: '' };
    const res = { status(n: number) { sale.estado = n; return res; }, json(b: Record<string, unknown>) { sale.cuerpo = b; return res; }, send(t: string) { sale.texto = t; return res; }, setHeader() { /* da igual */ } };
    await (f as Funcion)(req, res as never);
    return sale;
}
export const como = (f: unknown, uid: string, body: unknown) => llama(f, { method: 'POST', headers: { authorization: `Bearer sesion-${uid}`, host: 'www.musikeeo.com' }, body });
/** Que acabe del todo lo que se quedó haciendo después de contestar */
export async function acaba() { await avanza(300); await Promise.all(pendientes.splice(0)); }

let bien = 0;
export const prueba = async (que: string, f: () => Promise<void>) => { try { await f(); bien++; console.log('✓', que); } catch (e) { console.log('✗', que, '\n', e); process.exitCode = 1; } };
export const van = () => bien;
