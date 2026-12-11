// Pruebas del conector de Claude (api/mcp.ts) con Firestore y el canje de la clave simulados.
// node_modules/.bin/esbuild scripts/mcp/mcp.test.ts --bundle --platform=node | node
import handler from '../../api/mcp';

let fallos = 0;
const igual = (nombre: string, a: unknown, b: unknown) => {
    const ok = JSON.stringify(a) === JSON.stringify(b);
    if (!ok) fallos++;
    console.log(`${ok ? '✓' : '✗'} ${nombre}${ok ? '' : `\n   esperaba ${JSON.stringify(b)}\n   salió    ${JSON.stringify(a)}`}`);
};

// Firestore de mentira: documentos por ruta, con los valores tal cual los manda REST
const docs = new Map<string, { name: string; fields: Record<string, unknown> }>();
const pre = 'https://firestore.googleapis.com/v1/projects/musikeeo-8e766/databases/(default)/documents/';
globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    const r = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
    if (url.startsWith('https://securetoken')) {
        return String(init.body).includes('refresh_token=buena') ? r(200, { id_token: 'tok', user_id: 'U1', expires_in: '3600' }) : r(400, {});
    }
    const [ruta, qs] = url.slice(pre.length).split('?');
    const path = decodeURIComponent(ruta);
    const q = new URLSearchParams(qs);
    const m = init.method ?? 'GET';
    if (!path.startsWith('users/U1/')) return r(403, {});
    const partes = path.split('/');
    if (partes.length === 3 && m === 'GET') return r(200, { documents: [...docs.values()].filter(d => d.name.startsWith(pre + path + '/')) });
    const d = docs.get(path);
    if (m === 'GET') return d ? r(200, d) : r(404, {});
    if (m === 'DELETE') { docs.delete(path); return r(200, {}); }
    if (m === 'PATCH') {
        const existe = q.get('currentDocument.exists');
        if (existe === 'true' && !d) return r(404, {});
        if (existe === 'false' && d) return r(409, {});
        const campos = (JSON.parse(String(init.body)) as { fields: Record<string, unknown> }).fields;
        const mascara = q.getAll('updateMask.fieldPaths');
        const nuevo = { ...(d?.fields ?? {}) };
        if (mascara.length) for (const k of mascara) { if (k in campos) nuevo[k] = campos[k]; else delete nuevo[k]; }
        else Object.assign(nuevo, campos);
        const doc = { name: pre + path, fields: nuevo };
        docs.set(path, doc);
        return r(200, doc);
    }
    return r(400, {});
}) as typeof fetch;

async function llamar(cuerpo: unknown, clave = 'buena') {
    let estado = 0, salida: unknown = null;
    const res = { status(c: number) { estado = c; return res; }, json(b: unknown) { salida = b; return res; }, send(b: unknown) { salida = b; return res; }, end() { return res; }, setHeader() { return res; } };
    await handler({ method: 'POST', headers: {}, query: { clave }, body: cuerpo }, res);
    return { estado, salida: salida as { result?: { content?: { text: string }[]; tools?: unknown[]; isError?: boolean }; error?: unknown } };
}
const herr = async (name: string, args: unknown = {}) => {
    const { salida } = await llamar({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });
    const t = salida.result?.content?.[0].text ?? '';
    try { return JSON.parse(t); } catch { return t; }
};

(async () => {
    igual('clave mala al entrar: 401', (await llamar({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, 'mala')).estado, 401);
    const ini = await llamar({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } });
    igual('initialize', [ini.estado, (ini.salida.result as unknown as { protocolVersion: string }).protocolVersion], [200, '2025-06-18']);
    igual('aviso sin id: 202', (await llamar({ jsonrpc: '2.0', method: 'notifications/initialized' })).estado, 202);
    igual('7 herramientas', (await llamar({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).salida.result?.tools?.length, 7);

    const creada = await herr('guardar_cancion', { titulo: 'Bamboléo', artista: 'Gipsy Kings', texto: 'Am G\nBamboleo', ficha: { tono: 'Am' } });
    const id = creada.creada;
    igual('crear', typeof id, 'string');
    const leida = await herr('leer_cancion', { id });
    igual('leer: ajustes por defecto y ficha', [leida.ajustes.semitonos, leida.ficha.tono, leida.texto], [0, 'Am', 'Am G\nBamboleo']);
    await herr('guardar_cancion', { id, texto: 'Em D\nBamboleo', ficha: { capo: 'Capo 2', tono: null }, semitonos: 2 });
    const otra = await herr('leer_cancion', { id });
    igual('cambiar: texto, ficha sumada (tono fuera), semitonos, título intacto', [otra.texto, otra.ficha, otra.ajustes.semitonos, otra.titulo], ['Em D\nBamboleo', { capo: 'Capo 2' }, 2, 'Bamboléo']);
    igual('buscar', (await herr('buscar_canciones', { texto: 'gipsy' })).total, 1);

    const rep = await herr('guardar_repertorio', { nombre: 'Boda', canciones: [id] });
    igual('repertorio con la canción', (await herr('listar_repertorios'))[0].canciones[0].titulo, 'Bamboléo');
    await herr('borrar_canciones', { ids: [id] });
    igual('borrada y fuera del repertorio', [(await herr('buscar_canciones')).total, (await herr('listar_repertorios'))[0].canciones.length, rep.creado ? 1 : 0], [0, 0, 1]);
    igual('canción que no existe', await herr('leer_cancion', { id: 'nada' }), 'No hay ninguna canción con id nada');

    if (fallos) { console.log(`\n${fallos} fallos`); process.exit(1); } else console.log('\nTodo bien');
})();
