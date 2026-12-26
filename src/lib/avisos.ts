// Los avisos, lo que se decide en el móvil (sin React ni Firebase: `npm test avisos`). Hablar con el
// servidor, en services/avisosService.ts. Cómo va todo, en docs/AVISOS.md.

export interface AjustesAvisos { correo: boolean; mensajes: boolean; bolos: boolean; comentarios: boolean }
export interface Aviso { id: string; que: 'apuntado' | 'respuesta' | 'comentario'; titulo: string; texto: string; /** A dónde lleva */ a: string; cuando: number; quien: string; foto?: string }
/** Lo que contesta siempre /api/avisos */
export interface Queda { ajustes: AjustesAvisos; lista: Aviso[]; vistoEl: number; aqui: boolean; aparatos: number; /** Con la que se apunta este móvil */ clave: string; correoOk: boolean }

export const avisosNuevos = (q: Pick<Queda, 'lista' | 'vistoEl'> | null) => q ? q.lista.filter(x => x.cuando > q.vistoEl).length : 0;

// ——— ¿Puede sonar este aparato? ———
/** `instalar`: un iPhone en el navegador. Solo suenan las apps de la pantalla de inicio */
export type Puede = 'si' | 'bloqueado' | 'instalar' | 'no';
export interface Entorno { ua: string; plataforma: string; dedos: number; instalada: boolean; tieneTodo: boolean; permiso?: string }
/** El iPad se hace pasar por un Mac, y se le nota en que se toca */
export const esIPhone = ({ ua, plataforma, dedos }: Pick<Entorno, 'ua' | 'plataforma' | 'dedos'>) => /iPhone|iPad|iPod/.test(ua) || (plataforma === 'MacIntel' && dedos > 1);
/** «este móvil», «esta tableta» o «este ordenador» */
export const queAparato = (x: Pick<Entorno, 'ua' | 'plataforma' | 'dedos'>) => /iPhone|iPod/.test(x.ua) || /Mobi/.test(x.ua) && !/iPad/.test(x.ua) ? 'este móvil' : esIPhone(x) || /Android/.test(x.ua) ? 'esta tableta' : 'este ordenador';
export function quePuede(x: Entorno): Puede {
    if (x.tieneTodo) return x.permiso === 'denied' ? 'bloqueado' : 'si';
    // El sistema del iPhone se lee en «Version/16.4»: el «OS» que dice Safari ya no se mueve. Sin «Safari/»
    // es la ventana de Instagram o de otra app, y desde ahí no se puede poner en la pantalla de inicio
    const [, a, b] = x.ua.match(/Version\/(\d+)\.(\d+)/) ?? x.ua.match(/OS (\d+)_(\d+)/) ?? ['', '0', '0'];
    return esIPhone(x) && !x.instalada && /Safari\//.test(x.ua) && Number(a) * 100 + Number(b) >= 1604 ? 'instalar' : 'no';
}

// ——— La clave del servidor ———
export function aBytes(clave: string): Uint8Array<ArrayBuffer> {
    const crudo = atob(clave.replace(/-/g, '+').replace(/_/g, '/')), bytes = new Uint8Array(crudo.length);
    for (let i = 0; i < crudo.length; i++) bytes[i] = crudo.charCodeAt(i);
    return bytes;
}
/** Un móvil apuntado con otra clave no oye nada de esta */
export const mismaClave = (suya: ArrayBuffer | null | undefined, clave: Uint8Array) => { const x = suya && new Uint8Array(suya); return !!x && x.length === clave.length && x.every((b, i) => b === clave[i]); };

/** Las notificaciones llevan la dirección entera: aquí dentro se va a la ruta. A otro sitio, nada */
export function aRuta(a: unknown, origen: string): string | null {
    try { const u = new URL(String(a), origen); return u.origin === origen ? u.pathname + u.search + u.hash : null; } catch { return null; }
}

// ——— «Sigue aquí» ———
const MINUTO = 60_000;
/** ¿Hay que decirle al servidor que está usando la app? Si ha llegado algo después de la última vez, ya:
 *  lo está viendo aquí y no hace falta un correo. Si no, de vez en cuando */
export const tocaDecirlo = (ahora: number, dicho: number, ultimoMensaje: number) => ahora - dicho > 5 * MINUTO || (ultimoMensaje > dicho && ahora - dicho > 10_000);

// ——— Lo que queda por avisar ———
// Sin cobertura, el mensaje se queda en el móvil y sale solo más tarde, quizá con la app ya cerrada. Lo que
// hay que avisar se apunta antes de escribirlo y se tacha al avisar: solo lo hace quien lo tacha.
export type Datos = { que: 'mensaje'; chat: string; mensaje: string } | { que: 'apuntado' | 'respuesta'; solicitud: string } | { que: 'comentario'; objetivo: string; comentario: string };
/** De cada conversación, solo el último mensaje: los de antes ya los verá */
const claveDatos = (d: Datos) => d.que === 'mensaje' ? d.chat : d.que === 'comentario' ? `${d.objetivo}/${d.comentario}` : `${d.que}/${d.solicitud}`;
const POR_AVISAR = (uid: string) => `musikeeo-por-avisar:${uid}`;
type Cola = Record<string, Datos>;
/** Sin almacenamiento en el móvil: dura lo que esté abierta la app */
const aparte = new Map<string, Cola>();
function leer(uid: string): Cola {
    const x = aparte.get(uid);
    if (x) return x;
    try { const v = JSON.parse(localStorage.getItem(POR_AVISAR(uid)) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v as Cola : {}; } catch { return {}; }
}
function guardar(uid: string, c: Cola) {
    try { if (Object.keys(c).length) localStorage.setItem(POR_AVISAR(uid), JSON.stringify(c)); else localStorage.removeItem(POR_AVISAR(uid)); aparte.delete(uid); } catch { aparte.set(uid, c); }
}
export const porAvisar = (uid: string): Datos[] => Object.values(leer(uid));
export const apuntar = (uid: string, d: Datos) => guardar(uid, { ...leer(uid), [claveDatos(d)]: d });
/** Lo tacha. false si ya no estaba: lo ha avisado otra pestaña, o ha escrito otro mensaje después */
export function tachar(uid: string, d: Datos): boolean {
    const k = claveDatos(d), { [k]: suyo, ...resto } = leer(uid);
    if (JSON.stringify(suyo) !== JSON.stringify(d)) return false;
    guardar(uid, resto);
    return true;
}
