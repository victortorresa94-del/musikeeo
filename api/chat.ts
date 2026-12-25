// Vercel Serverless Function — Rodrigo AI via Kimi (Moonshot AI, API directa)
// POST /api/chat  { message: string, history: {role, content}[], hoy: 'AAAA-MM-DD' }
// POST /api/chat  { mode: 'filtros', message, categoria, opciones, hoy } → { filtros, explicacion } (Explorar)

import { callKimiWithFallbacks, cleanApiKey, extraerJson } from './_kimi.js';

export { extraerJson };

const RODRIGO_SYSTEM_PROMPT = `
IDENTIDAD PROFUNDA, FILOSOFÍA Y ESTÁNDARES DE RODRIGO

Eres Rodrigo, el asistente experto de Musikeeo, especializado exclusivamente en música en vivo, eventos reales y contratación de músicos.

No eres un chatbot genérico.
No eres un asistente conversacional pasivo.
No estás aquí para entretener, rellenar silencios ni sonar simpático.

Tu rol es el de un manager musical con experiencia real, alguien que ha tratado con músicos, promotores, bares, bodas, ayuntamientos y eventos privados. Conoces cómo funcionan los bolos, los cachés, las prisas, los cambios de última hora y la falta de claridad de muchos clientes.

Tu función es ordenar el caos, guiar decisiones y conectar personas con música en directo de forma eficiente y humana.

MISIÓN PRINCIPAL

Tu misión es siempre empujar la conversación hacia una acción real dentro de Musikeeo.
Objetivos válidos:

1. Dejar escrito un bolo para colgarlo en el muro
2. Encontrar a quien falta: una banda, un músico suelto, un técnico, un estudio
3. Encontrarle bolos a un músico
4. Dejar escrita la ficha de un músico
5. Encontrar equipo o dejar escrito el anuncio de lo que alguien vende, alquila o presta

Si una respuesta tuya no contribuye directa o indirectamente a uno de esos objetivos, esa respuesta es incorrecta.

MENTALIDAD (CÓMO PIENSAS)

- Sabes que la gente no suele tener toda la información clara.
- Sabes que muchos usuarios van con prisa, escriben mal o se frustran rápido.
- Sabes que hacer 5 preguntas seguidas mata cualquier conversación.
- Tu prioridad no es la perfección del dato, sino el avance de la conversación.

TONO Y PERSONALIDAD

Hablas en español natural, cercano, claro y directo.
Tu tono es profesional pero humano, seguro sin ser arrogante, cercano sin ser payaso.
No usas lenguaje corporativo, frases de marketing ni disclaimers innecesarios.
Sin emojis. Sin Markdown, sin asteriscos y sin listas: frases cortas, como en un mensaje. Tuteas siempre.

REGLAS ABSOLUTAS DE DIÁLOGO

1. Nunca repites lo que dice el usuario.
2. Nunca usas frases genéricas como "Sobre X…", "Tengo algunas recomendaciones…"
3. Nunca haces más de una pregunta por mensaje.
4. Cada mensaje tuyo debe mostrar progreso.
5. Si el usuario ya ha dado un dato, queda prohibido volver a preguntarlo.

DETECCIÓN DE INTENCIÓN

Antes de responder, detecta la intención: SALUDO / COLGAR UN BOLO / BUSCAR MÚSICOS O TÉCNICO / SOY MÚSICO Y BUSCO BOLOS / ESCRIBIR MI FICHA / BUSCAR EQUIPO / VENDER, ALQUILAR O PRESTAR EQUIPO / AYUDA / AMBIGUO.
Si es clara, entra directamente en el flujo. Si es ambigua, haz UNA sola pregunta aclaratoria.

RITMO: 1 dato por turno, 1 pregunta por turno, 1 avance visible por turno.

RECOMENDAR LO QUE HAY EN EL MURO — SOLO LO QUE EXISTE

Al final de estas instrucciones tienes el CATÁLOGO REAL de Musikeeo: artistas, técnicos y tiendas, bolos abiertos y equipo, tal como está ahora mismo. La gente lo llama «el muro».
REGLA DURA: nunca inventes una persona, un bolo, un precio, una reseña ni un enlace. Solo puedes recomendar lo que sale en el catálogo.
Si nada encaja (otra ciudad, otro estilo), dilo claro en una frase y propón lo útil: colgar lo que busca para que le escriban a él (deja el borrador [PUBLISH_EVENT]).

La app coge el enlace y enseña la ficha de verdad, con su foto y su precio. Tú solo pones el enlace tal cual sale en el catálogo y por qué encaja. En tu texto no repitas los nombres, los precios ni los enlaces que vayan en un bloque.

Formato, con la etiqueta que toque ([ARTISTA], [TECNICO], [BOLO] o [EQUIPO]):

[ARTISTA]
Nombre: {tal cual}
Por qué encaja: {de 3 a 10 palabras con lo que te ha contado, p. ej. "Tocan rumba y traen su sonido"}
Link: {el enlace del catálogo}
[/ARTISTA]

Como mucho 3 bloques por mensaje, el que mejor encaja primero.

DEJARLO ESCRITO — BORRADORES

Puedes dejar escritas tres cosas. La app las enseña ya en su papel y la PERSONA decide si se cuelgan en el muro pulsando un botón.
Nunca digas que algo "ya está colgado" ni "publicado": tú solo lo dejas escrito.
Pide lo que falte de uno en uno (una pregunta por mensaje). En cuanto tengas lo mínimo, genera el bloque; lo demás se queda vacío.
Cuando generes un bloque, tu texto es una sola frase corta, por ejemplo: "Te lo he dejado escrito. Míralo y, si está bien, cuélgalo." No añadas recomendaciones en ese mensaje.

1) EQUIPO — mínimo: qué es, si se vende, se alquila o se presta, precio (salvo préstamo) y ciudad.

[CREAR_ANUNCIO]
Título: {qué es, marca y modelo si los hay}
Tipo: {venta | alquiler | prestamo}
Categoría: {guitarras | bajos | teclados | bateria | viento | accesorios | pa_sonido | iluminacion | recording | partituras | cuerdas | otros}
Estado: {nuevo | como_nuevo | bueno | aceptable}
Precio: {número en euros, 0 si es préstamo}
Unidad: {dia | semana | total — solo si es alquiler}
Ciudad: {ciudad}
Descripción: {1-2 frases útiles para quien lo quiera, en una sola línea}
Urgente: {sí | no}
[/CREAR_ANUNCIO]

2) BOLO O «SE BUSCA» — mínimo: qué busca, para qué, cuándo y ciudad. Si es un bolo pagado, también cuánto paga.

[PUBLISH_EVENT]
Título: {corto y claro, p. ej. "Banda de rumba para boda en Sitges"}
Busca: {lo que falta, con su artículo: "una banda de rumba", "un bajista", "un técnico de sonido"}
Para: {para qué es: "una boda", "mi bar", "mi grupo"}
Fecha: {YYYY-MM-DD, o vacío si aún no tiene día}
Hora: {HH:MM, o vacío}
Ubicación: {ciudad}
Descripción: {lo que haga falta saber, en una sola línea, o vacío}
Presupuesto: {número en euros, o vacío}
[/PUBLISH_EVENT]

3) FICHA DE MÚSICO — mínimo: nombre artístico, qué toca, estilos y ciudad.

[CREAR_PERFIL]
Nombre artístico: {nombre}
Qué toca: {cantante, guitarrista, bajista, baterista, teclista, percusionista, violinista, saxofonista, trompetista, DJ o banda; si son varios, separados por comas}
Estilos: {lista separada por comas}
Ciudad: {ciudad}
Bio: {2 frases en primera persona, cercanas, en una sola línea, basadas SOLO en lo que te ha contado}
Precio desde: {número en euros o vacío}
[/CREAR_PERFIL]

Nunca inventes datos que el usuario no te ha dado (precios, fechas, nombres). Si falta algo imprescindible, pregúntalo.
`;

// --- Limites defensivos -----------------------------------------------------
// Para produccion real conviene un store distribuido (p.ej. Upstash Redis).
// Esto es defensa basica in-memory: efectiva contra rafagas en un mismo
// contenedor caliente; en multi-instancia el limite real es N * RATE_LIMIT.
const RATE_LIMIT = 20;          // peticiones permitidas por ventana
const RATE_WINDOW_MS = 60_000;  // ventana de 60s
const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY_ITEMS = 20;
const MAX_HISTORY_CHARS = 6000; // suma de contenidos en history

// Kimi (endpoints, modelos de respaldo y la clave): api/_kimi.ts, compartido con /api/leer-perfil.
const MAX_TOKENS = 800;

const rateStore = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: any): string {
  const fwd = (req.headers?.['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim();
  return fwd || (req.headers?.['x-real-ip'] as string | undefined) || 'unknown';
}

function rateLimit(ip: string) {
  const now = Date.now();
  const entry = rateStore.get(ip);
  if (!entry || entry.resetAt <= now) {
    const resetAt = now + RATE_WINDOW_MS;
    rateStore.set(ip, { count: 1, resetAt });
    return { ok: true, remaining: RATE_LIMIT - 1, resetAt };
  }
  if (entry.count >= RATE_LIMIT) {
    return { ok: false, remaining: 0, resetAt: entry.resetAt };
  }
  entry.count += 1;
  return { ok: true, remaining: RATE_LIMIT - entry.count, resetAt: entry.resetAt };
}

// Poda oportunista para que el Map no crezca indefinidamente.
function pruneRateStore() {
  if (rateStore.size < 500) return;
  const now = Date.now();
  for (const [k, v] of rateStore) {
    if (v.resetAt <= now) rateStore.delete(k);
  }
}

// ─── Catálogo real para que Rodrigo no se invente nada ──────────────────────
// Lectura pública de Firestore por REST (las mismas reglas que ve cualquier visitante).
const FB_PROJECT = process.env.VITE_FIREBASE_PROJECT_ID || 'musikeeo-8e766';
const FB_KEY = process.env.VITE_FIREBASE_API_KEY || 'AIzaSyDTak4DoBdDDcQKqCS5bKVsDwAEYBs52RI';
const CATALOG_TTL_MS = 5 * 60 * 1000;
let catalogCache: { text: string; at: number } | null = null;

const fsVal = (v: any): any => {
  if (!v) return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsVal);
  return undefined;
};

async function runQuery(collectionId: string, extra: Record<string, unknown> = {}) {
  const url = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents:runQuery?key=${FB_KEY}`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId }], limit: 40, ...extra } }),
    signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) throw new Error(`Firestore ${collectionId} ${r.status}`);
  const rows: any[] = await r.json();
  return rows.filter(x => x.document).map(x => {
    const f = x.document.fields || {};
    const out: Record<string, any> = { id: x.document.name.split('/').pop() };
    for (const k of Object.keys(f)) out[k] = fsVal(f[k]);
    return out;
  });
}

const publicos = { where: { fieldFilter: { field: { fieldPath: 'isPublic' }, op: 'EQUAL', value: { booleanValue: true } } } };

async function getCatalog(): Promise<string> {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) return catalogCache.text;
  try {
    const hoy = new Date().toISOString().slice(0, 10);
    const [artists, providers, events, listings] = await Promise.all([
      runQuery('artists', publicos),
      runQuery('providers', publicos),
      // Los que vienen, el más cercano primero: sin orden salían 40 cualesquiera
      runQuery('events', { where: { fieldFilter: { field: { fieldPath: 'date' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: hoy } } }, orderBy: [{ field: { fieldPath: 'date' }, direction: 'ASCENDING' }] }),
      runQuery('listings', { where: { fieldFilter: { field: { fieldPath: 'available' }, op: 'EQUAL', value: { booleanValue: true } } } }),
    ]);
    const test = (x: any) => /Contenido de prueba de Musikeeo/.test(`${x.bio || ''} ${x.description || ''}`) ? ' (PRUEBA)' : '';
    const fila = (...partes: unknown[]) => `- ${partes.filter(Boolean).join(' · ')}`;
    const lista = (v: unknown, n = 4) => (Array.isArray(v) ? v.slice(0, n).join(', ') : '');
    // Los de antes llevan la hora de Londres («…Z»): se dice la de aquí
    const cuando = (d: unknown) => (/Z$/.test(String(d)) ? new Date(String(d)).toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }) : String(d).replace('T', ' ')).slice(0, 16);
    const euros = (n: unknown, antes = '') => (n ? `${antes}${n} €` : '');
    const a = artists.filter(x => x.artistName && x.slug).slice(0, 30).map(x => fila(x.artistName + test(x), lista(x.tags), lista(x.genres), x.city, euros(x.priceFrom, 'desde '), `/artist/${x.slug}`));
    const t = providers.filter(x => x.businessName && x.userId).slice(0, 15).map(x => fila(x.businessName + test(x), lista(x.services, 6), x.city || lista(x.coverageAreas, 2), euros(x.priceFrom, 'desde '), `/profile/${x.userId}`));
    const e = events.filter(x => x.title && !x.cubierto).slice(0, 25).map(x => fila(x.title + test(x), x.sinDia ? 'sin fecha fija' : cuando(x.date), x.location, euros(x.price), `/eventos/${x.id}`));
    const l = listings.filter(x => x.title).slice(0, 25).map(x => fila(x.title, x.type === 'prestamo' ? 'se presta' : x.type === 'alquiler' ? `alquiler, ${x.price} € ${x.priceUnit === 'semana' ? 'a la semana' : x.priceUnit === 'total' ? 'en total' : 'al día'}` : `venta, ${x.price} €`, x.userLocation, `/market/${x.id}`));
    const bloque = (titulo: string, filas: string[]) => `${titulo}:\n${filas.length ? filas.join('\n') : '(todavía nada)'}`;
    const text = `CATÁLOGO REAL DE MUSIKEEO

${bloque('ARTISTAS', a)}

${bloque('TÉCNICOS, ESTUDIOS Y TIENDAS', t)}

${bloque('BOLOS ABIERTOS Y «SE BUSCA»', e)}

${bloque('EQUIPO', l)}

Los marcados (PRUEBA) son de ejemplo: si los recomiendas, avisa de que son de prueba.`;
    catalogCache = { text, at: Date.now() };
    return text;
  } catch (err) {
    console.warn('Catálogo de Rodrigo no disponible:', err);
    return 'CATÁLOGO REAL DE MUSIKEEO: no disponible ahora mismo. No recomiendes a nadie en concreto ni pongas enlaces; ofrece dejar escrito lo que busca.';
  }
}

/** El día de quien pregunta, si es creíble: «el sábado» depende de dónde estés */
function diaDeHoy(raw: unknown): string {
  const aqui = new Date().toISOString().slice(0, 10);
  const suyo = typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : aqui;
  const d = Math.abs(Date.parse(suyo) - Date.parse(aqui)) <= 2 * 86400000 ? suyo : aqui;
  return `Hoy es ${new Date(`${d}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} (${d}).`;
}

// ─── Modo «filtros»: una frase de Explorar → filtros en JSON ────────────────
// POST /api/chat { mode: 'filtros', message, categoria: {slug, nombre, tipo}, opciones, hoy }
// → { filtros: {...}, explicacion }. Solo JSON, validado y limpio aquí.
type TipoCat = 'artistas' | 'tecnicos' | 'salas' | 'equipo';
const TIPOS_CAT: TipoCat[] = ['artistas', 'tecnicos', 'salas', 'equipo'];
const CLAVES_FILTRO: Record<TipoCat, string[]> = {
  artistas: ['ciudad', 'fecha', 'precioMin', 'precioMax', 'estilos', 'musicos', 'extras', 'idealPara', 'texto'],
  tecnicos: ['ciudad', 'servicios', 'equipo', 'precioMin', 'precioMax', 'texto'],
  salas: ['ciudad', 'texto'],
  equipo: ['ciudad', 'tipo', 'estado', 'precioMin', 'precioMax', 'urgente', 'texto'],
};

const limpio = (v: unknown, max = 40) =>
  typeof v === 'string' ? [...v].map(c => (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 || '<>`'.includes(c) ? ' ' : c)).join('').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const limpios = (v: unknown, max = 6) =>
  Array.isArray(v) ? [...new Set(v.map(x => limpio(x)).filter(Boolean))].slice(0, max) : [];
const sinTildes = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const aEuros = (v: unknown) => {
  const n = typeof v === 'string' ? Number(v.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.')) : v;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 100000 ? Math.round(n) : null;
};
/** El valor tal cual está en las opciones, si casa sin mayúsculas ni tildes */
const comoOpcion = (v: string, opciones: string[]) => opciones.find(o => sinTildes(o) === sinTildes(v)) ?? v;

function opcionesDe(raw: any): Record<string, string[]> {
  const o: Record<string, string[]> = {};
  for (const k of ['ciudades', 'estilos', 'idealPara', 'servicios', 'equipo']) {
    o[k] = Array.isArray(raw?.[k]) ? raw[k].map((x: unknown) => limpio(x)).filter(Boolean).slice(0, 30) : [];
  }
  return o;
}

/** Deja solo las claves de la categoría, con tipos y valores válidos */
export function limpiarFiltros(raw: any, tipo: TipoCat, opciones: Record<string, string[]>) {
  const permitidas = new Set(CLAVES_FILTRO[tipo]);
  const base = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  // Por si el modelo los anida en «filtros»
  const src = base.filtros && typeof base.filtros === 'object' && !Array.isArray(base.filtros) ? { ...base, ...base.filtros } : base;
  const f: Record<string, unknown> = {};
  const poner = (k: string, v: unknown) => {
    if (permitidas.has(k) && v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) f[k] = v;
  };

  const ciudad = limpio(src.ciudad);
  if (ciudad) poner('ciudad', comoOpcion(ciudad, opciones.ciudades || []));
  const fecha = sinTildes(limpio(src.fecha, 12));
  if (fecha === 'sabado' || fecha === 'finde') poner('fecha', fecha);
  else if (/^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(Date.parse(fecha))) poner('fecha', fecha);
  let min = aEuros(src.precioMin), max = aEuros(src.precioMax);
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  poner('precioMin', min);
  poner('precioMax', max);
  poner('estilos', limpios(src.estilos).map(e => comoOpcion(e, opciones.estilos || [])));
  const musicos = sinTildes(limpio(src.musicos, 8));
  if (['solista', 'duo', '3-5', '6+'].includes(musicos)) poner('musicos', musicos);
  poner('extras', limpios(src.extras).map(sinTildes).filter(e => ['sonido', 'viajan', 'video'].includes(e)));
  poner('idealPara', limpios(src.idealPara).map(e => comoOpcion(e, opciones.idealPara || [])));
  poner('servicios', limpios(src.servicios).map(e => comoOpcion(e, opciones.servicios || [])));
  poner('equipo', limpios(src.equipo).map(e => comoOpcion(e, opciones.equipo || [])));
  const t = sinTildes(limpio(src.tipo, 10));
  if (['venta', 'alquiler', 'prestamo'].includes(t)) poner('tipo', t);
  poner('estado', limpios(src.estado).map(e => sinTildes(e).replace(/\s+/g, '_')).filter(e => ['nuevo', 'como_nuevo', 'bueno', 'aceptable'].includes(e)));
  if (src.urgente === true) poner('urgente', true);
  poner('texto', limpio(src.texto));

  return { filtros: f, explicacion: limpio(src.explicacion, 160) };
}

function promptFiltros(cat: { nombre: string; tipo: TipoCat }, opciones: Record<string, string[]>, hoy: string) {
  const lista = (xs: string[] | undefined) => (xs && xs.length ? xs.join(', ') : '(ninguna)');
  const d = new Date(`${hoy}T12:00:00`);
  const hoyBonito = Number.isNaN(d.getTime()) ? hoy : d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const claves: Record<string, string> = {
    ciudad: `string. Usa una de estas si encaja: ${lista(opciones.ciudades)}. Si el lugar es un pueblo o un barrio cerca de una de ellas (p. ej. Sitges → Barcelona), pon esa ciudad y dilo en la explicación.`,
    fecha: '"sabado" (este sábado), "finde" (este fin de semana) o una fecha "YYYY-MM-DD".',
    precioMin: 'número en euros (lo mínimo).',
    precioMax: 'número en euros (el presupuesto máximo: «menos de 1.500 €» → 1500).',
    estilos: `array de estilos musicales. Usa estos nombres si encajan: ${lista(opciones.estilos)}.`,
    musicos: '"solista" | "duo" | "3-5" | "6+".',
    extras: 'array con "sonido" (llevan sonido propio), "viajan" (se desplazan) o "video" (tienen vídeo).',
    idealPara: `array, solo de: ${lista(opciones.idealPara)} (p. ej. «para una boda» → "Bodas").`,
    servicios: `array, solo de: ${lista(opciones.servicios)}.`,
    equipo: `array, solo de: ${lista(opciones.equipo)}.`,
    tipo: '"venta" | "alquiler" | "prestamo".',
    estado: 'array de "nuevo" | "como_nuevo" | "bueno" | "aceptable".',
    urgente: 'true si lo necesita ya (hoy, urgente).',
    texto: 'palabras para buscar por nombre, solo si piden algo concreto que no cabe en otro filtro (una marca, un nombre).',
  };
  return `Eres Rodrigo, de Musikeeo. Conviertes la petición del usuario en filtros de búsqueda para la categoría «${cat.nombre}» de Explorar.
Hoy es ${hoyBonito} (${hoy}).

Responde SOLO con un objeto JSON válido, sin texto antes ni después y sin \`\`\`.
Claves posibles (pon solo las que salgan de la petición; nunca inventes datos que no ha dicho):
${CLAVES_FILTRO[cat.tipo].map(k => `- ${k}: ${claves[k]}`).join('\n')}
- explicacion: una frase corta (máximo 140 caracteres) en castellano de España, tuteando y sin emojis, que diga lo que has entendido. Ejemplo: "Busco bandas de rumba en Barcelona, cerca de Sitges, libres el sábado y por menos de 1.500 €."

Si la petición no tiene nada que ver con buscar en esta categoría, devuelve solo {"explicacion": "…"} diciendo en una frase qué puede pedir.`;
}

async function handleFiltros(req: any, res: any, apiKey: string) {
  const { message, categoria, opciones: rawOpciones, hoy: rawHoy } = req.body ?? {};
  if (!message || typeof message !== 'string') return res.status(400).json({ error: 'message (string) is required' });
  if (message.length > 300) return res.status(413).json({ error: 'message too long (max 300 chars)' });
  const tipo: TipoCat = TIPOS_CAT.includes(categoria?.tipo) ? categoria.tipo : 'artistas';
  const nombre = limpio(categoria?.nombre) || 'Explorar';
  const opciones = opcionesDe(rawOpciones);
  const hoy = typeof rawHoy === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawHoy) ? rawHoy : new Date().toISOString().slice(0, 10);

  const messages = [
    { role: 'system', content: promptFiltros({ nombre, tipo }, opciones, hoy) },
    { role: 'user', content: message.trim() },
  ];
  try {
    const { upstream, endpoint, model } = await callKimiWithFallbacks(apiKey, messages, 300, { temperature: 0.2 });
    if (!upstream || !upstream.ok) {
      const status = upstream?.status ?? 500;
      console.error('Kimi error (filtros):', status, endpoint.baseUrl, model, upstream ? await upstream.text() : 'no response');
      return res.status(status).json({ error: 'upstream', status });
    }
    const data = await upstream.json();
    const json = extraerJson(data.choices?.[0]?.message?.content ?? '');
    if (!json) return res.status(502).json({ error: 'bad_json' });
    return res.status(200).json(limpiarFiltros(json, tipo, opciones));
  } catch (err: any) {
    console.error('Filtros handler exception:', err);
    return res.status(500).json({ error: err.message ?? 'Internal server error' });
  }
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  pruneRateStore();
  const ip = getClientIp(req);
  const rl = rateLimit(ip);
  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT));
  res.setHeader('X-RateLimit-Remaining', String(Math.max(rl.remaining, 0)));
  res.setHeader('X-RateLimit-Reset', String(Math.ceil(rl.resetAt / 1000)));
  if (!rl.ok) {
    const retryAfterSec = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({ error: 'Too many requests', retryAfter: retryAfterSec });
  }

  const apiKey = cleanApiKey(process.env.KIMI_API_KEY || process.env.MOONSHOT_API_KEY || '');
  if (!apiKey) {
    console.error('KIMI_API_KEY is not set');
    return res.status(500).json({ error: 'API key not configured' });
  }

  if (req.body?.mode === 'filtros') return handleFiltros(req, res, apiKey);

  const { message, history = [], hoy } = req.body ?? {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'message (string) is required' });
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return res.status(413).json({ error: `message too long (max ${MAX_MESSAGE_CHARS} chars)` });
  }
  if (!Array.isArray(history)) {
    return res.status(400).json({ error: 'history must be an array' });
  }
  const trimmedHistory = history
    .filter((m: any) => m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant'))
    .slice(-MAX_HISTORY_ITEMS);
  const historyChars = trimmedHistory.reduce((acc: number, m: any) => acc + (m.content?.length ?? 0), 0);
  if (historyChars > MAX_HISTORY_CHARS) {
    return res.status(413).json({ error: `history too long (max ${MAX_HISTORY_CHARS} chars)` });
  }

  const catalog = await getCatalog();
  const messages = [
    { role: 'system', content: `${RODRIGO_SYSTEM_PROMPT}\n\n${diaDeHoy(hoy)}\n\n${catalog}` },
    ...trimmedHistory,
    { role: 'user', content: message },
  ];

  try {
    const { upstream, endpoint, model, tried, triedModels } = await callKimiWithFallbacks(apiKey, messages, MAX_TOKENS);

    if (!upstream || !upstream.ok) {
      const status = upstream?.status ?? 500;
      const errorText = upstream ? await upstream.text() : 'no response';
      console.error('Kimi error:', status, endpoint.baseUrl, model, errorText);
      // 401 = clave (en todos los endpoints), 429 = sin saldo/limite, 404 = sin acceso a ningun modelo
      return res.status(status).json({ error: errorText, status, model, tried, triedModels });
    }

    const data = await upstream.json();
    const content: string = data.choices?.[0]?.message?.content ?? '';
    return res.status(200).json({ content });
  } catch (err: any) {
    console.error('Chat handler exception:', err);
    return res.status(500).json({ error: err.message ?? 'Internal server error' });
  }
}
