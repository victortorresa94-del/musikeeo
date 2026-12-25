// Todas las pruebas sin navegador, de una vez:  npm test  (o  npm test oferta frase  para unas pocas).
// Cada `*.test.ts` se empaqueta con esbuild (el que ya trae Vite) y se pasa con Node, por separado:
// si una falla, las demás siguen y al final se dice cuáles han sido.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const AQUI = fileURLToPath(new URL('.', import.meta.url)), RAIZ = join(AQUI, '..');
const pide = process.argv.slice(2);
const pruebas = readdirSync(AQUI, { recursive: true }).map(String).filter(f => f.endsWith('.test.ts') && (!pide.length || pide.some(p => f.includes(p)))).sort();
const dir = mkdtempSync(join(tmpdir(), 'musikeeo-pruebas-')), mal = [];
try {
    for (const f of pruebas) {
        const sale = join(dir, `${basename(f, '.ts')}.mjs`);
        let r = { status: 1, stdout: '', stderr: '' };
        try {
            buildSync({
                entryPoints: [join(AQUI, f)], outfile: sale, bundle: true, platform: 'node', format: 'esm', logLevel: 'silent',
                define: { 'import.meta.env': '{"MODE":"test"}' },
                banner: { js: "import { createRequire as __crear } from 'node:module'; const require = __crear(import.meta.url);" },
            });
            r = spawnSync(process.execPath, [sale], { cwd: RAIZ, encoding: 'utf8' });
        } catch (e) { r.stderr = e.message; }
        const bien = r.status === 0 && !/^✗/m.test(r.stdout);
        console.log(`${bien ? '✓' : '✗'} ${relative(RAIZ, join(AQUI, f))}`);
        if (!bien) { mal.push(f); console.log(`${r.stdout}\n${r.stderr}`.split('\n').filter(l => l.trim() && !/^\s*✓/.test(l)).slice(0, 30).map(l => `    ${l}`).join('\n')); }
    }
} finally { rmSync(dir, { recursive: true, force: true }); }
console.log(mal.length ? `\n${mal.length} de ${pruebas.length} con fallos: ${mal.join(', ')}` : `\n${pruebas.length} ficheros de pruebas, todo bien`);
process.exit(mal.length ? 1 : 0);
