// Vercel Serverless Function — conector de Claude (MCP) para el Cancionero (11-dic-2026).
// Víctor: «necesito poder conectarte a musikeeo para que me pongas las cosas… que me metas bien
// los acordes». Claude lee y cambia SUS canciones y repertorios con SU sesión: la clave es el token
// de refresco que enseña la app (Cancionero → ⋯ → Conectar con Claude) y las reglas de Firestore
// se cumplen igual que en la app. Sin estado: JSON-RPC por POST (transporte HTTP de MCP).
//   https://www.musikeeo.com/api/mcp?clave=<clave>   (o «Authorization: Bearer <clave>»)
// Lo que cambia aquí le llega al móvil al refrescar (gana lo más reciente; la letra de antes queda
// como versión anterior en el móvil)
import { abrirSesion, borrar, escribir, FalloFirestore, leer, listar, type Sesion } from './_firestore.js';

interface Peticion { method?: string; headers?: Record<string, string | string[] | undefined>; body?: unknown; query?: Record<string, string | string[] | undefined> }
interface Respuesta { status(code: number): Respuesta; json(body: unknown): unknown; send(body: unknown): unknown; end(): unknown; setHeader(name: string, value: string): unknown }

const VERSIONES = ['2025-06-18', '2025-03-26', '2024-11-05'];
const FICHA = ['tono', 'capo', 'canta', 'proyectos', 'estilo', 'energia', 'estado', 'etiquetas', 'enlace', 'tonoAlt', 'extra'];
const AJUSTES = { semitonos: 0, cejilla: 0, notacion: 'original', alteraciones: 'auto', tamano: 16, columnas: 1, ajustar: false, vista: 'completa', velocidad: 18 };
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ahora = () => new Date().toISOString();

const INSTRUCCIONES = `Cancionero de Musikeeo de la persona que te conectó (sus canciones, repertorios y bolos). Todo es suyo y privado.
- La letra va en «texto», texto plano: cada fila de acordes ENCIMA de su línea de letra, alineada por columnas (fuente monoespaciada), o ChordPro en línea ([Am]palabra). Partes entre corchetes en su propia línea: [Intro], [Estrofa], [Estribillo], [Puente]. Admite **negrita**, ==resaltado== y «> aviso».
- Tono: ficha.tono es el tono en que SUENA; ajustes.semitonos solo transporta al enseñarla. Para corregir acordes, cambia «texto».
- Antes de cambiar una canción, léela con leer_cancion y devuelve el texto entero corregido. Nunca inventes letras: los derechos son de sus autores; corrige acordes y formato de lo que ya hay o de lo que te pegue la persona.
- Para quitar un campo, mándalo a null.`;

const HERRAMIENTAS = [
    {
        name: 'buscar_canciones',
        description: 'Lista las canciones del cancionero (id, título, artista, tono, cejilla, quién canta, grupos, líneas de texto). Con «texto», solo las que lo llevan en el título, artista o grupo.',
        inputSchema: { type: 'object', properties: { texto: { type: 'string' } } },
        annotations: { readOnlyHint: true },
    },
    {
        name: 'leer_cancion',
        description: 'Una canción entera: texto (letra y acordes), ficha, ajustes, bpm, duración, notas.',
        inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
        annotations: { readOnlyHint: true },
    },
    {
        name: 'guardar_cancion',
        description: 'Crea una canción (sin id) o cambia los campos que mandes de una (con id). «ficha» se suma a la que tiene (una clave a null o "" se quita). El resto de campos no se tocan.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string' },
                titulo: { type: 'string' }, artista: { type: 'string' }, texto: { type: 'string', description: 'Letra con acordes, máx. 50 000 caracteres' },
                ficha: { type: 'object', description: 'tono, capo, canta, proyectos[], estilo, energia, estado, etiquetas[], enlace, tonoAlt, extra{}' },
                bpm: { type: ['number', 'null'] }, duracion: { type: ['number', 'null'], description: 'segundos' },
                version: { type: ['string', 'null'] }, favorita: { type: ['boolean', 'null'] },
                spotify: { type: ['string', 'null'] }, youtube: { type: ['string', 'null'] },
                semitonos: { type: 'number', description: 'transporte al enseñarla (ajustes.semitonos)' },
                cejilla: { type: 'number', description: 'ajustes.cejilla' },
            },
        },
    },
    {
        name: 'borrar_canciones',
        description: 'Borra esas canciones (en la cuenta y, al refrescar, en el móvil) y las quita de los repertorios. No se puede deshacer desde aquí: confírmalo antes con la persona.',
        inputSchema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' } } }, required: ['ids'] },
        annotations: { destructiveHint: true },
    },
    {
        name: 'listar_repertorios',
        description: 'Los repertorios (sets) con sus canciones en orden (id y título) y los extras.',
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true },
    },
    {
        name: 'guardar_repertorio',
        description: 'Crea un repertorio (sin id) o cambia el que digas: nombre, fecha (AAAA-MM-DD), canciones (ids en orden), extras (ids), hueco (minutos).',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string' }, nombre: { type: 'string' }, fecha: { type: 'string' },
                canciones: { type: 'array', items: { type: 'string' } }, extras: { type: 'array', items: { type: 'string' } },
                hueco: { type: ['number', 'null'] },
            },
        },
    },
    {
        name: 'listar_bolos',
        description: 'Los bolos (fecha, lugar, horario, sets con su repertorio, contacto y notas).',
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true },
    },
];

type Args = Record<string, unknown>;
const texto = (x: unknown) => ({ content: [{ type: 'text', text: typeof x === 'string' ? x : JSON.stringify(x, null, 1) }] });
const lineas = (t: unknown) => typeof t === 'string' ? t.split('\n').filter(l => l.trim()).length : 0;
const norm = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

async function llamar(s: Sesion, nombre: string, a: Args) {
    switch (nombre) {
        case 'buscar_canciones': {
            const q = norm(a.texto);
            const cs = (await listar(s, 'canciones')).map(c => {
                const f = (c.ficha ?? {}) as Record<string, unknown>;
                return { id: c.id, titulo: c.titulo, artista: c.artista || undefined, version: c.version, tono: f.tono, capo: f.capo, canta: f.canta, grupos: f.proyectos, lineas: lineas(c.texto) };
            }).filter(c => !q || norm(`${c.titulo} ${c.artista ?? ''} ${(c.grupos as string[] | undefined)?.join(' ') ?? ''}`).includes(q))
                .sort((x, y) => String(x.titulo).localeCompare(String(y.titulo), 'es'));
            return texto({ total: cs.length, canciones: cs.slice(0, 600) });
        }
        case 'leer_cancion': {
            const c = await leer(s, 'canciones', String(a.id));
            return c ? texto(c) : texto(`No hay ninguna canción con id ${a.id}`);
        }
        case 'guardar_cancion': {
            const id = a.id ? String(a.id) : '';
            const antes = id ? await leer(s, 'canciones', id) : null;
            if (id && !antes) return texto(`No hay ninguna canción con id ${id}`);
            const campos: Record<string, unknown> = {};
            for (const k of ['titulo', 'artista', 'texto', 'bpm', 'duracion', 'version', 'favorita', 'spotify', 'youtube'] as const) if (k in a) campos[k] = a[k];
            if (typeof campos.texto === 'string' && campos.texto.length > 50000) return texto('El texto pasa de 50 000 caracteres.');
            if (a.ficha && typeof a.ficha === 'object') {
                const ficha: Record<string, unknown> = { ...((antes?.ficha ?? {}) as Record<string, unknown>) };
                for (const [k, v] of Object.entries(a.ficha as Args)) {
                    if (!FICHA.includes(k)) continue;
                    if (v === null || v === '' || (Array.isArray(v) && !v.length)) delete ficha[k]; else ficha[k] = v;
                }
                campos.ficha = ficha;
            }
            if ('semitonos' in a || 'cejilla' in a) {
                campos.ajustes = { ...AJUSTES, ...((antes?.ajustes ?? {}) as Args), ...('semitonos' in a ? { semitonos: Number(a.semitonos) } : {}), ...('cejilla' in a ? { cejilla: Number(a.cejilla) } : {}) };
            }
            campos.actualizadaEn = ahora();
            if (antes) {
                const c = await escribir(s, 'canciones', id, campos, false);
                return texto({ guardada: c.id, titulo: c.titulo, cambiado: Object.keys(campos).filter(k => k !== 'actualizadaEn') });
            }
            if (!campos.titulo) return texto('Para crear una canción hace falta «titulo».');
            const nueva = { artista: '', texto: '', ajustes: AJUSTES, creadaEn: campos.actualizadaEn, ...campos };
            for (const k of Object.keys(nueva)) if ((nueva as Args)[k] === null) delete (nueva as Args)[k];
            const c = await escribir(s, 'canciones', nuevoId(), nueva, true);
            return texto({ creada: c.id, titulo: c.titulo });
        }
        case 'borrar_canciones': {
            const ids = new Set((Array.isArray(a.ids) ? a.ids : []).map(String));
            if (!ids.size) return texto('Sin ids.');
            const reps = await listar(s, 'repertorios');
            for (const r of reps) {
                const cs = (r.canciones as string[] | undefined) ?? [], ex = (r.extras as string[] | undefined) ?? [];
                if (!cs.some(x => ids.has(x)) && !ex.some(x => ids.has(x))) continue;
                await escribir(s, 'repertorios', r.id, { canciones: cs.filter(x => !ids.has(x)), extras: ex.filter(x => !ids.has(x)), actualizadaEn: ahora() }, false);
            }
            for (const id of ids) await borrar(s, 'canciones', id);
            return texto({ borradas: [...ids] });
        }
        case 'listar_repertorios': {
            const [reps, cs] = await Promise.all([listar(s, 'repertorios'), listar(s, 'canciones')]);
            const titulo = new Map(cs.map(c => [c.id, c.titulo]));
            const con = (ids: unknown) => ((ids as string[] | undefined) ?? []).map(id => ({ id, titulo: titulo.get(id) ?? '(borrada)' }));
            return texto(reps.map(r => ({ id: r.id, nombre: r.nombre, fecha: r.fecha, hueco: r.hueco, canciones: con(r.canciones), extras: con(r.extras) })));
        }
        case 'guardar_repertorio': {
            const campos: Record<string, unknown> = {};
            for (const k of ['nombre', 'fecha', 'canciones', 'extras', 'hueco'] as const) if (k in a) campos[k] = a[k];
            campos.actualizadaEn = ahora();
            if (a.id) {
                const r = await escribir(s, 'repertorios', String(a.id), campos, false);
                return texto({ guardado: r.id, nombre: r.nombre });
            }
            if (!campos.nombre) return texto('Para crear un repertorio hace falta «nombre».');
            const r = await escribir(s, 'repertorios', nuevoId(), { fecha: '', canciones: [], creadaEn: campos.actualizadaEn, ...campos }, true);
            return texto({ creado: r.id, nombre: r.nombre });
        }
        case 'listar_bolos':
            return texto(await listar(s, 'bolos'));
    }
    return null;
}

const ok = (id: unknown, result: unknown) => ({ jsonrpc: '2.0', id, result });
const mal = (id: unknown, code: number, message: string) => ({ jsonrpc: '2.0', id, error: { code, message } });

async function responder(m: { id?: unknown; method?: string; params?: Args }, clave: string) {
    const { id, method, params = {} } = m;
    switch (method) {
        case 'initialize': {
            const pedida = String(params.protocolVersion ?? '');
            return ok(id, {
                protocolVersion: VERSIONES.includes(pedida) ? pedida : VERSIONES[0],
                capabilities: { tools: {} },
                serverInfo: { name: 'musikeeo-cancionero', version: '1.0.0' },
                instructions: INSTRUCCIONES,
            });
        }
        case 'ping': return ok(id, {});
        case 'tools/list': return ok(id, { tools: HERRAMIENTAS });
        case 'tools/call': {
            try {
                const s = await abrirSesion(clave);
                const r = await llamar(s, String(params.name), (params.arguments ?? {}) as Args);
                return r ? ok(id, r) : mal(id, -32602, `No existe la herramienta ${params.name}`);
            } catch (e) {
                const msg = e instanceof FalloFirestore ? e.message : `Fallo: ${(e as Error).message}`;
                return ok(id, { ...texto(msg), isError: true });
            }
        }
    }
    return mal(id, -32601, `Método no admitido: ${method}`);
}

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function handler(req: Peticion, res: Respuesta) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json(mal(null, -32000, 'Solo POST')); }
    const bearer = /^Bearer\s+(.+)$/i.exec(uno(req.headers?.authorization))?.[1] ?? '';
    const clave = (bearer || uno(req.query?.clave)).trim();
    if (!clave) return res.status(401).json(mal(null, -32001, 'Falta la clave: Cancionero → ⋯ → Conectar con Claude.'));
    // La clave se comprueba al entrar (initialize) para que el conector diga enseguida si no vale
    const cuerpo = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body;
    const mensajes = Array.isArray(cuerpo) ? cuerpo : [cuerpo];
    if (mensajes.some(m => m?.method === 'initialize')) {
        try { await abrirSesion(clave); } catch (e) { return res.status(401).json(mal(null, -32001, (e as Error).message)); }
    }
    const respuestas = (await Promise.all(mensajes.filter(m => m && m.id !== undefined).map(m => responder(m, clave))));
    if (!respuestas.length) return res.status(202).end();   // solo avisos (notifications/initialized)
    return res.status(200).json(Array.isArray(cuerpo) ? respuestas : respuestas[0]);
}
