// Prueba de «¿Tienes web o Instagram? Lo rellenamos» en un navegador de verdad.
// Necesita, en otras dos terminales (solo en local, nunca producción):
//   npx --yes firebase-tools emulators:start --only auth,firestore
//   VITE_EMULADORES=1 npx vite --port 5173 --strictPort --host 127.0.0.1
// y luego:  npx tsx scripts/leer-perfil/probar-interfaz.ts [carpeta-de-capturas]   (APP=… si va en otro puerto)
//
// /api no corre en Vite: aquí se contesta /api/leer-perfil con la MISMA lógica del servidor
// (leerPerfil de api/leer-perfil.ts) sobre las páginas de fixtures/, sin red y sin IA. El texto
// pegado en «Tu ficha» se deja sin contestar a propósito: así se prueba el respaldo de la app.

import { readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerPerfil } from '../../api/leer-perfil.ts';

const AQUI = dirname(fileURLToPath(import.meta.url));
const fixture = (n: string) => readFileSync(join(AQUI, 'fixtures', n), 'utf8');
const CAPTURAS = process.argv[2] || join(tmpdir(), 'musikeeo-leer-perfil');
mkdirSync(CAPTURAS, { recursive: true });
const APP = process.env.APP || 'http://127.0.0.1:5173';
const AUTH = 'http://127.0.0.1:9099';
const FS = 'http://127.0.0.1:8080/v1/projects/musikeeo-8e766/databases/(default)/documents';

// playwright está instalado fuera del proyecto (no es una dependencia de la app)
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');

let fallos = 0;
const ok = (c: unknown, que: string, detalle?: unknown) => {
    console.log(`${c ? '✓' : '✗'} ${que}${!c && detalle !== undefined ? ` → ${JSON.stringify(detalle)}` : ''}`);
    if (!c) fallos++;
};

// Cuenta nueva en el emulador de Auth
const email = `prueba-leer-${Date.now()}@musikeeo.test`;
const clave = 'clave-de-prueba-123';
const alta = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: clave, returnSecureToken: true }),
}).then(r => r.json()) as { localId: string };
const uid = alta.localId;

// /api/leer-perfil con la lógica del servidor: la «web» es la de la banda; Instagram, la de login
const deps = {
    descargar: async (url: string) => ({
        url, html: url.includes('instagram.com') ? fixture('instagram-login.html') : fixture('banda-jsonld.html'),
        estado: 200, tipo: 'text/html', bytes: 1, truncada: false, redirecciones: [],
    }),
    pedirIA: null, permitirLocal: false,
};
const pedidas: unknown[] = [];

const navegador = await chromium.launch();
type Pagina = Awaited<ReturnType<Awaited<ReturnType<typeof navegador.newContext>>['newPage']>>;
// Capturas sin la píldora «Entorno de pruebas» (solo sale con los emuladores)
const OCULTAR = '[role="status"].pointer-events-none.fixed { display: none !important; }';
async function foto(page: Pagina, nombre: string, alto?: number) {
    const antes = page.viewportSize();
    if (alto && antes) await page.setViewportSize({ width: antes.width, height: alto });
    await page.screenshot({ path: join(CAPTURAS, nombre), style: OCULTAR, fullPage: !alto });
    if (alto && antes) await page.setViewportSize(antes);
}
async function pagina(tema: 'light' | 'dark') {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'es-ES', colorScheme: tema });
    await ctx.addInitScript(([t]) => { try { localStorage.setItem('musikeeo-theme-v3', t); localStorage.setItem('musikeeo-cookie-consent', JSON.stringify({ version: 1, analytics: 'denied', decidedAt: new Date().toISOString() })); } catch { /* */ } }, [tema]);
    const page = await ctx.newPage();
    page.on('pageerror', e => console.log('  [error de la página]', e.message));
    await page.route('**/api/leer-perfil', async route => {
        const cuerpo = route.request().postDataJSON() as { url?: string; texto?: string };
        pedidas.push(cuerpo);
        if (cuerpo.texto) return route.fulfill({ status: 404, contentType: 'text/html', body: '<!doctype html><title>404</title>' }); // como Vite: sin /api
        await new Promise(r => setTimeout(r, 1200)); // para ver «Leyendo tu web…»
        const r = await leerPerfil(cuerpo, deps);
        return route.fulfill({ status: r.estado, contentType: 'application/json', body: JSON.stringify(r.cuerpo) });
    });
    return { ctx, page };
}

type Doc = { fields?: Record<string, { stringValue?: string; arrayValue?: { values?: { stringValue: string }[] }; mapValue?: { fields: Record<string, { stringValue?: string }> } }> };
const leerDoc = () => fetch(`${FS}/artists/artist_${uid}`, { headers: { Authorization: 'Bearer owner' } }).then(r => r.json()) as Promise<Doc>;
const entra = async (p: Pagina) => {
    p.setDefaultTimeout(12_000);
    await p.goto(`${APP}/login`);
    await p.fill('input[type="email"]', email);
    await p.fill('input[type="password"]', clave);
    await p.click('button[type="submit"]');
    await p.waitForURL(u => !u.pathname.startsWith('/login'));
};

try {
    // ─── El primer día: tu pase ─────────────────────────────────────────────
    const { ctx, page } = await pagina('light');
    await entra(page);
    await page.waitForURL(/onboarding/);
    await page.locator('.rol').first().click();
    await page.getByRole('button', { name: '¿Tienes web o Instagram? Lo rellenamos' }).click();
    const hoja = page.getByRole('dialog');
    ok(await hoja.getByRole('button', { name: 'Leerla' }).isDisabled(), 'pase: «Leerla» apagado sin enlace');
    await hoja.getByLabel('Tu web o tu Instagram').fill('rumbasur.es');
    await hoja.getByRole('button', { name: 'Leerla' }).click();
    await hoja.getByText('Leyendo tu web.').waitFor();
    await hoja.getByText('Esto pone tu web.').waitFor();
    const filas = await hoja.locator('.leido li').count();
    ok(filas >= 8, 'pase: una línea por cada cosa que pone', filas);
    await page.waitForTimeout(500);
    await foto(page, '1-pase-lo-que-pone.png');
    await hoja.getByLabel('Facebook').uncheck({ force: true });
    await hoja.getByRole('button', { name: 'Ponerlo en mi ficha' }).click();
    await hoja.waitFor({ state: 'hidden' });
    ok(await page.getByLabel('Tu nombre').inputValue() === 'Rumba Sur' && await page.getByLabel('Tu ciudad').inputValue() === 'Barcelona', 'pase: el nombre y la ciudad van a su hueco');
    ok(await page.getByText('De tu web se guarda también tu bio', { exact: false }).isVisible(), 'pase: dice qué más se guardará (y se puede quitar)');
    await foto(page, '2-pase-relleno.png');
    ok(!(await leerDoc()).fields, 'pase: nada guardado antes de colgárselo');
    await page.locator('.palabra').first().click();
    await page.getByRole('button', { name: 'Colgarme el pase' }).click();
    await page.waitForURL(u => !/onboarding/.test(u.pathname), { timeout: 20000 });
    const f = (await leerDoc()).fields || {};
    ok(f.artistName?.stringValue === 'Rumba Sur' && f.city?.stringValue === 'Barcelona', 'guardado: nombre y ciudad', f.artistName);
    ok(f.bio?.stringValue?.startsWith('Somos cuatro músicos'), 'guardado: la presentación', f.bio);
    ok((f.genres?.arrayValue?.values || []).map(v => v.stringValue).join() === 'Rumba,Flamenco,Versiones', 'guardado: estilos', f.genres);
    const redes = f.redes?.mapValue?.fields || {};
    ok('instagram' in redes && !('facebook' in redes), 'guardado: los enlaces marcados (Instagram sí, Facebook no)', Object.keys(redes));
    ok(Object.keys(f.ficha?.mapValue?.fields || {}).includes('musicos'), 'guardado: cómo tocáis', f.ficha);
    await ctx.close();

    // ─── «Tu ficha», de noche: un Instagram que no se deja leer ─────────────
    const { ctx: ctx2, page: pg } = await pagina('dark');
    await entra(pg);
    await pg.goto(`${APP}/panel/perfil`);
    await pg.getByRole('button', { name: 'Rellenarla con tu web o tu Instagram' }).click();
    const h2 = pg.getByRole('dialog');
    await h2.getByLabel('Tu web o tu Instagram').fill('@rumbasur');
    await h2.getByRole('button', { name: 'Leerla' }).click();
    await h2.getByText('No hemos podido leer tu Instagram: copia tu bio y pégala aquí').waitFor();
    const cuadro = h2.getByLabel('Tu presentación, o el texto de tu web');
    ok(await cuadro.isVisible(), 'tu ficha: Instagram pide entrar → hueco para pegar el texto');
    await foto(pg, '3-ficha-instagram-de-noche.png');
    await cuadro.fill('Banda de rumba catalana de Barcelona 🎶 Somos cuatro músicos. Tocamos en bodas, fiestas y festivales. Cantamos en castellano y catalán. Contrataciones: 600 123 456');
    await h2.getByRole('button', { name: 'Leerlo' }).click();
    await h2.getByText('Esto pone tu texto.').waitFor();
    const dice = await h2.innerText();
    ok(dice.includes('@rumbasur'), 'tu ficha: al pegar el texto se queda el enlace de Instagram');
    ok(!dice.includes('600 123 456'), 'tu ficha: la presentación, sin teléfono');
    ok(dice.includes('Cambia la que tienes'), 'tu ficha: avisa de lo que cambia');
    await pg.waitForTimeout(400);
    await foto(pg, '4-ficha-lo-que-pone-de-noche.png');
    ok((await leerDoc()).fields?.bio?.stringValue?.startsWith('Somos cuatro músicos'), 'tu ficha: leer no cambia nada');
    await h2.getByRole('button', { name: 'Ponerlo en mi ficha' }).click();
    // Se guarda sola
    let d: Doc = {};
    for (let i = 0; i < 40 && !d.fields?.bio?.stringValue?.startsWith('Banda de rumba catalana'); i++) { await new Promise(r => setTimeout(r, 250)); d = await leerDoc(); }
    ok(d.fields?.bio?.stringValue?.startsWith('Banda de rumba catalana'), 'tu ficha: guardada la presentación', d.fields?.bio);
    ok(d.fields?.redes?.mapValue?.fields?.instagram?.stringValue === 'https://www.instagram.com/rumbasur/', 'tu ficha: guardado el Instagram', d.fields?.redes);
    ok(d.fields?.ficha?.mapValue?.fields?.idiomas?.stringValue === 'Castellano, catalán', 'tu ficha: guardados los idiomas', d.fields?.ficha);
    ok(pedidas.length === 3, 'peticiones a /api/leer-perfil: web, Instagram y texto', pedidas);
    await ctx2.close();
} catch (e) {
    fallos++;
    console.log('✗ la prueba se ha parado:', e instanceof Error ? e.message : e);
} finally {
    await navegador.close();
}
console.log(`\nCapturas en ${CAPTURAS}`);
process.exit(fallos ? 1 : 0);
