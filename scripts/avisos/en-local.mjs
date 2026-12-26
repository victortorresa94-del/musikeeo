// La app con los avisos funcionando, en local y sin tocar nada de verdad. En una terminal:
//   npx --yes firebase-tools@14 emulators:start --only auth,firestore     (las de después piden Java 25)
// y en otra:
//   node scripts/avisos/en-local.mjs     → http://localhost:5173
// Las cuentas y los datos son los de los emuladores. Los correos no salen: cada uno se guarda como página
// en la carpeta que dice al arrancar. Las notificaciones sí suenan de verdad en el Chrome de este ordenador.
// Lo que en Musikeeo es esperar un minuto (o cuatro) aquí va diez veces más deprisa; con --prisa=1, igual.
// Qué hace cada cosa, en docs/AVISOS.md.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { createServer } from 'vite';

const RAIZ = fileURLToPath(new URL('../..', import.meta.url)), PRISA = Number(process.argv.find(a => a.startsWith('--prisa='))?.slice(8)) || 10;
const dir = mkdtempSync(join(tmpdir(), 'musikeeo-avisos-')), CORREOS = join(dir, 'correos');
mkdirSync(CORREOS);
process.env.VITE_EMULADORES = '1';
process.env.AVISOS_SECRETO = 'en-local-no-hay-nada-que-guardar-de-nadie';
process.env.AVISOS_CORREO = 're_local Musikeeo <avisos@musikeeo.com>';

// Lo que en Musikeeo sale a internet, a los emuladores
const AQUI = { 'firestore.googleapis.com': 'http://127.0.0.1:8080', 'identitytoolkit.googleapis.com': 'http://127.0.0.1:9099/identitytoolkit.googleapis.com' };
const fuera = globalThis.fetch;
let van = 0;
globalThis.fetch = async (a, op) => {
    const url = new URL(a);
    if (AQUI[url.hostname]) return fuera(AQUI[url.hostname] + url.pathname + url.search, op);
    if (url.hostname !== 'api.resend.com') return fuera(a, op);
    const c = JSON.parse(op.body), f = join(CORREOS, `${String(++van).padStart(2, '0')}.html`);
    writeFileSync(f, c.html);
    console.log(`Correo a ${c.to}: «${c.subject}» → ${f}`);
    return Response.json({ id: `local-${van}` });
};
globalThis.__espera = (f, ms, ...x) => setTimeout(f, ms / PRISA, ...x);

/** Las funciones de verdad, empaquetadas como las empaqueta Vercel */
await build({
    entryPoints: ['avisos', 'avisar'].map(f => join(RAIZ, `api/${f}.ts`)), outdir: dir, outExtension: { '.js': '.mjs' }, bundle: true, platform: 'node', format: 'esm', splitting: true, logLevel: 'error',
    define: { setTimeout: 'globalThis.__espera' }, banner: { js: "import { createRequire as __crear } from 'node:module'; const require = __crear(import.meta.url);" },
});
const [avisos, avisar] = await Promise.all(['avisos', 'avisar'].map(async f => (await import(pathToFileURL(join(dir, `${f}.mjs`)).href)).default));

const comoVercel = funcion => async (req, res) => {
    const trozos = [];
    for await (const t of req) trozos.push(t);
    const crudo = Buffer.concat(trozos).toString();
    const body = req.headers['content-type']?.includes('json') ? JSON.parse(crudo || '{}') : crudo;
    Object.assign(res, {
        status(n) { res.statusCode = n; return res; },
        json(x) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(x)); },
        send(x) { res.end(x); },
    });
    await funcion({ method: req.method, headers: req.headers, query: Object.fromEntries(new URL(req.url, 'http://x').searchParams), body }, res);
};
const vite = await createServer({
    root: RAIZ, server: { port: 5173, strictPort: true },
    plugins: [{ name: 'avisos-en-local', configureServer(s) { s.middlewares.use('/api/avisos', comoVercel(avisos)); s.middlewares.use('/api/avisar', comoVercel(avisar)); } }],
});
await vite.listen();
vite.printUrls();
console.log(`Los correos se guardan en ${CORREOS}`);
