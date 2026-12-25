// Firestore por REST con la sesión de la persona (no con permisos de administrador): las reglas
// de firestore.rules se cumplen igual que en la app. Lo usa el conector de Claude (api/mcp.ts)

// La clave web de Firebase es pública (va en la app); el proyecto, el de producción
const CLAVE_WEB = process.env.VITE_FIREBASE_API_KEY || 'AIzaSyDTak4DoBdDDcQKqCS5bKVsDwAEYBs52RI';
const PROYECTO = process.env.VITE_FIREBASE_PROJECT_ID || 'musikeeo-8e766';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents`;

export interface Sesion { uid: string; idToken: string }

export class FalloFirestore extends Error {
    constructor(public estado: number, mensaje: string) { super(mensaje); }
}

// La «clave para Claude» es el token de refresco de la sesión de Firebase: se cambia por un
// token de una hora. Se recuerda unos minutos por instancia para no pedirlo en cada llamada
const sesiones = new Map<string, { sesion: Sesion; hasta: number }>();
export async function abrirSesion(clave: string): Promise<Sesion> {
    const ya = sesiones.get(clave);
    if (ya && ya.hasta > Date.now()) return ya.sesion;
    const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${CLAVE_WEB}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: clave }).toString(),
    });
    if (!r.ok) throw new FalloFirestore(401, 'La clave no vale (caducada o revocada). Genera otra en Musikeeo: Cancionero → ⋯ → Conectar con Claude.');
    const j = await r.json() as { id_token: string; user_id: string; expires_in: string };
    const sesion = { uid: j.user_id, idToken: j.id_token };
    sesiones.set(clave, { sesion, hasta: Date.now() + (Number(j.expires_in) - 300) * 1000 });
    return sesion;
}

// ——— Valores de Firestore ↔ JSON ———
type Valor = Record<string, unknown>;
export function aValor(v: unknown): Valor {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === 'string') return { stringValue: v };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(aValor) } };
    if (typeof v === 'object') return { mapValue: { fields: aCampos(v as Record<string, unknown>) } };
    return { stringValue: String(v) };
}
export const aCampos = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, aValor(v)]));
export function deValor(v: Valor): unknown {
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('nullValue' in v) return null;
    if ('timestampValue' in v) return v.timestampValue;
    if ('arrayValue' in v) return ((v.arrayValue as { values?: Valor[] }).values ?? []).map(deValor);
    if ('mapValue' in v) return deCampos((v.mapValue as { fields?: Record<string, Valor> }).fields ?? {});
    return null;
}
export const deCampos = (f: Record<string, Valor>) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, deValor(v)]));

interface DocCrudo { name: string; fields?: Record<string, Valor> }
const deDoc = (d: DocCrudo) => ({ id: d.name.split('/').pop()!, ...deCampos(d.fields ?? {}) }) as { id: string } & Record<string, unknown>;

async function pedir(s: Sesion, url: string, init: RequestInit = {}) {
    const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${s.idToken}`, 'Content-Type': 'application/json', ...init.headers } });
    if (r.status === 404) return null;
    if (!r.ok) {
        const t = await r.text();
        if (r.status === 403) throw new FalloFirestore(403, 'Firestore no deja hacerlo (reglas sin desplegar o un campo que no admiten). ' + t.slice(0, 300));
        throw new FalloFirestore(r.status, t.slice(0, 500));
    }
    return r.status === 204 ? {} : r.json();
}

const ruta = (s: Sesion, coleccion: string, id?: string) => `${BASE}/users/${s.uid}/${coleccion}${id ? `/${encodeURIComponent(id)}` : ''}`;

export async function listar(s: Sesion, coleccion: string) {
    const todos: ({ id: string } & Record<string, unknown>)[] = [];
    let token = '';
    for (let i = 0; i < 30; i++) {
        const j = await pedir(s, `${ruta(s, coleccion)}?pageSize=300${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`) as { documents?: DocCrudo[]; nextPageToken?: string } | null;
        todos.push(...(j?.documents ?? []).map(deDoc));
        if (!j?.nextPageToken) break;
        token = j.nextPageToken;
    }
    return todos;
}

export async function leer(s: Sesion, coleccion: string, id: string) {
    const j = await pedir(s, ruta(s, coleccion, id)) as DocCrudo | null;
    return j ? deDoc(j) : null;
}

// Escribe esos campos (los demás no se tocan; uno a null se quita). nuevo: falla si ya existe; si no, si no existe
export async function escribir(s: Sesion, coleccion: string, id: string, campos: Record<string, unknown>, nuevo: boolean) {
    const mascara = Object.keys(campos).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
    const url = `${ruta(s, coleccion, id)}?${nuevo ? '' : `${mascara}&`}currentDocument.exists=${!nuevo}`;
    const j = await pedir(s, url, { method: 'PATCH', body: JSON.stringify({ fields: aCampos(Object.fromEntries(Object.entries(campos).filter(([, v]) => v !== null))) }) }) as DocCrudo | null;
    if (!j) throw new FalloFirestore(404, `No existe ${coleccion}/${id}`);
    return deDoc(j);
}

export async function borrar(s: Sesion, coleccion: string, id: string) {
    await pedir(s, ruta(s, coleccion, id), { method: 'DELETE' });
}

// ——— Lo que ve cualquiera, sin sesión (lo usa api/enlace.ts) ———
const PRISA = 4000;   // quien pide la tarjeta de un enlace no espera mucho
export async function docPublico(coleccion: string, id: string) {
    const r = await fetch(`${BASE}/${coleccion}/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(PRISA) });
    return r.ok ? deDoc(await r.json() as DocCrudo) : null;
}
/** El primero que tenga ese valor en ese campo */
export async function buscarPublico(coleccion: string, campo: string, valor: string) {
    const structuredQuery = { from: [{ collectionId: coleccion }], where: { fieldFilter: { field: { fieldPath: campo }, op: 'EQUAL', value: aValor(valor) } }, limit: 1 };
    const r = await fetch(`${BASE}:runQuery`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery }), signal: AbortSignal.timeout(PRISA) });
    const [primero] = r.ok ? await r.json() as { document?: DocCrudo }[] : [];
    return primero?.document ? deDoc(primero.document) : null;
}
