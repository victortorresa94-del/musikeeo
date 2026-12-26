// Vercel Serverless Function — los avisos de cada uno: sus aparatos, lo que no ha visto y lo que quiere que le llegue.
// POST /api/avisos con la sesión en Authorization y { accion }. Contesta siempre cómo queda todo:
//   hola { endpoint?, tocando?, correo? }              abre la app: lo que tenía pendiente ya lo ha visto. `correo`,
//                                                      el sello que traía el enlace de un correo: la dirección es suya
//   aparato { suscripcion, callado? }                  que suene en este móvil o en este ordenador
//   quitar { endpoint }                                que deje de sonar
//   ajustes { correo?, mensajes?, bolos?, comentarios? }
//   lista                                              cómo queda, sin dar nada por visto: ha llegado algo con la app
//                                                      delante, y puede que delante no haya nadie
//   visto                                              ha mirado la lista de «Avisos»
//   borrar                                             ha borrado su cuenta
// /api/avisos?baja=<ficha>.<sello>   «No quiero estos correos», sin tener que entrar (va en cada correo)
// /api/avisos?salud=<sello>          mira que todo esté puesto en este despliegue. No dice ningún secreto. `detras`:
//                                    la última vez que /api/avisar?salud= llegó al final de su espera

import { cambiar, clavesPush, esBuzon, escribirA, hayAvisos, igual, leerFicha, llamar, nombreDeFicha, nueva, sello, vaciar, type Ajustes, type Aparato, type Ficha } from './_avisos.js';
import { correo, paginaSuelta } from './_correos.js';
import { quienEs, type Cuenta } from './_firestore.js';
import { MINUTO, cabecera, espera, type Cabeceras } from './_topes.js';

export const config = { maxDuration: 30 };

const WEB = 'https://www.musikeeo.com';
/** Lo más que se calla un móvil sin volver a decirlo: un bolo largo. Si se cierra a mitad, a las cuatro horas suena */
const CALLADO = 4 * 60 * MINUTO;
const MAX_APARATOS = 10;

interface Peticion { method?: string; headers?: Cabeceras; query?: Record<string, string | string[] | undefined>; body?: unknown }
interface Respuesta { status(code: number): Respuesta; json(body: unknown): unknown; send(body: string): unknown; setHeader(name: string, value: string): unknown }
const uno = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? '';

/** Desde qué dirección usa la app: ahí tiene que abrirse al tocar la notificación */
function origenDe(c?: Cabeceras) {
    const de = cabecera(c, 'x-forwarded-host') || cabecera(c, 'host') || '';
    return /^([\w-]+\.)*(musikeeo\.com|vercel\.app)$/.test(de) ? `https://${de}` : /^localhost(:\d+)?$/.test(de) ? `http://${de}` : WEB;
}

/** Lo que diga su cuenta de Google o de correo manda sobre lo apuntado */
function alDia(f: Ficha | null, yo: Cuenta): Ficha {
    if (!f) return nueva({ uid: yo.uid, correo: yo.correo, correoOk: yo.verificado });
    const correoOk = yo.verificado || (f.correo === yo.correo && f.correoOk);
    return f.correo === yo.correo && f.correoOk === correoOk ? f : { ...f, correo: yo.correo, correoOk };
}

function hola(f: Ficha, nombre: string, b: Record<string, unknown>): Ficha {
    const ahora = Date.now(), hasta = b.tocando === true ? ahora + CALLADO : 0;
    const confirma = typeof b.correo === 'string' && !f.correoOk && igual(b.correo, sello('correo', `${nombre} ${f.correo}`));
    const calla = f.aparatos.some(a => a.endpoint === b.endpoint && (hasta || a.silencio));
    // Casi siempre no hay nada que apuntar: se ahorra escribir en cada apertura
    if (!confirma && !calla && !f.sinAbrir.length && ahora - f.abierta < MINUTO) return f;
    return { ...f, correoOk: f.correoOk || confirma, abierta: ahora, sinAbrir: [], aparatos: calla ? f.aparatos.map(a => a.endpoint === b.endpoint ? { ...a, silencio: hasta } : a) : f.aparatos };
}

function deSuscripcion(x: unknown, origen: string): Aparato | null {
    const { endpoint, keys } = (x ?? {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }, { p256dh, auth } = keys ?? {};
    const clave = (v: unknown, de: number, a: number): v is string => typeof v === 'string' && v.length >= de && v.length <= a && /^[\w+/=-]+$/.test(v);
    return esBuzon(endpoint) && clave(p256dh, 80, 100) && clave(auth, 16, 40) ? { endpoint, p256dh, auth, origen, desde: Date.now(), ...(process.env.VERCEL_ENV === 'preview' && { prueba: true }) } : null;
}

const deAjustes = (b: Record<string, unknown>): Partial<Ajustes> => Object.fromEntries((['correo', 'mensajes', 'bolos', 'comentarios'] as const).filter(k => typeof b[k] === 'boolean').map(k => [k, b[k]]));

const comoQueda = (f: Ficha, endpoint: unknown) => ({ ajustes: f.ajustes, lista: f.lista, vistoEl: f.vistoEl, aqui: f.aparatos.some(a => a.endpoint === endpoint), aparatos: f.aparatos.length, correoOk: f.correoOk, clave: clavesPush().publicKey });

/** El botón está en una página nuestra porque hay correos que abren solos los enlaces para mirarlos. Gmail y
 *  Mail tienen además el suyo, que manda directamente el POST (RFC 8058) */
async function baja(req: Peticion, res: Respuesta, de: string) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    const [nombre, firma = ''] = de.split('.');
    if (!igual(firma, sello('baja', nombre))) return res.status(404).send(paginaSuelta('Este enlace no vale', '<p>Puede que se haya cortado al copiarlo. En Ajustes también puedes quitar los correos.</p><a class="boton" href="/panel/ajustes">Ir a Ajustes</a>'));
    if (req.method !== 'POST') return res.status(200).send(paginaSuelta('¿Dejamos de escribirte?', '<p>No te llegará ningún correo cuando te escriban, te propongan un trato o se apunten a tu bolo.</p><form method="post"><button>No quiero estos correos</button></form>'));
    await cambiar(nombre, f => f && f.ajustes.correo ? { ...f, ajustes: { ...f.ajustes, correo: false } } : f);
    return res.status(200).send(paginaSuelta('Hecho', '<p>Ya no te mandamos estos correos. Si cambias de idea, los vuelves a encender en Ajustes.</p><a class="boton" href="/app">Ir a Musikeeo</a>'));
}

/** La cuenta de este servidor entra, guarda y lee; y sale un correo a un buzón de mentira de Resend */
async function salud() {
    const nombre = nombreDeFicha('salud'), ahora = Date.now();
    await cambiar(nombre, f => ({ ...(f ?? nueva({ uid: 'salud', correo: '', correoOk: false })), abierta: ahora }));
    const suya = await leerFicha(nombre);
    const sale = await escribirA('delivered@resend.dev', correo({ asunto: 'Prueba de los avisos', previo: '', titulo: 'Prueba de los avisos', parrafo: 'Si esto ha salido, los correos funcionan.', boton: { texto: 'Abrir Musikeeo', a: WEB }, motivo: 'Es una prueba.', baja: WEB }), { id: `salud-${ahora}`, baja: WEB });
    return { donde: process.env.VERCEL_ENV ?? 'local', ficha: suya?.abierta === ahora, detras: suya?.vistoEl, correo: sale, clave: clavesPush().publicKey };
}

export default async function handler(req: Peticion, res: Respuesta) {
    res.setHeader('Cache-Control', 'no-store');
    if (!hayAvisos()) return res.status(503).json({ error: 'Sin avisos' });
    try {
        if (uno(req.query?.baja)) return await baja(req, res, uno(req.query?.baja));
        if (uno(req.query?.salud)) return igual(uno(req.query?.salud), sello('salud', 'mira')) && !espera('salud', 6, 10 * MINUTO) ? res.status(200).json(await salud()) : res.status(404).json({ error: 'No hay nada aquí' });
        if (req.method !== 'POST') return res.status(405).json({ error: 'Solo POST' });
        const yo = await quienEs(cabecera(req.headers, 'authorization')?.replace(/^Bearer /, '') ?? '');
        if (!yo) return res.status(401).json({ error: 'Hay que entrar' });
        if (espera(`avisos:${yo.uid}`, 90, 10 * MINUTO)) return res.status(429).json({ error: 'Demasiadas veces seguidas' });

        const b = (req.body ?? {}) as Record<string, unknown>, nombre = nombreDeFicha(yo.uid), ahora = Date.now();
        const queda = async (como: (f: Ficha) => Ficha, endpoint = b.endpoint) => comoQueda((await cambiar(nombre, f => como(alDia(f, yo))))!, endpoint);
        switch (b.accion) {
            case 'hola': return res.status(200).json(await queda(f => hola(f, nombre, b)));
            case 'ajustes': return res.status(200).json(await queda(f => ({ ...f, ajustes: { ...f.ajustes, ...deAjustes(b) } })));
            case 'lista': return res.status(200).json(await queda(f => f));
            case 'visto': return res.status(200).json(await queda(f => f.lista.some(x => x.cuando > f.vistoEl) ? { ...f, vistoEl: ahora } : f));
            case 'quitar': return res.status(200).json(await queda(f => ({ ...f, aparatos: f.aparatos.filter(a => a.endpoint !== b.endpoint) })));
            case 'borrar': await vaciar(nombre); return res.status(200).json({ borrado: true });
            case 'aparato': {
                const suyo = deSuscripcion(b.suscripcion, origenDe(req.headers));
                if (!suyo) return res.status(400).json({ error: 'Este navegador no se puede avisar' });
                // Primero que suene: si no puede, no se apunta un aparato que no va a sonar nunca
                if (b.callado !== true && !(await llamar([suyo], { titulo: 'Avisos encendidos', texto: 'Así te llegará lo que pase en Musikeeo.', a: '/messages?ver=avisos', hilo: 'prueba', globo: 0 })).bien) return res.status(502).json({ error: 'No ha sonado' });
                return res.status(200).json(await queda(f => ({ ...f, aparatos: [suyo, ...f.aparatos.filter(a => a.endpoint !== suyo.endpoint)].slice(0, MAX_APARATOS) }), suyo.endpoint));
            }
            default: return res.status(400).json({ error: 'No sé qué hacer con eso' });
        }
    } catch (e) {
        console.error('avisos:', e instanceof Error ? e.message.slice(0, 200) : 'desconocido');
        return res.status(502).json({ error: 'No ha podido ser' });
    }
}
