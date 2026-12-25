// El mapa de musikeers en un navegador de verdad (Chromium con Playwright) contra los emuladores:
//   1) emuladores: npx --yes firebase-tools emulators:start --only auth,firestore --project demo-musikeeo
//   2) SEMILLA_SALIDA=/tmp/semilla.json npx --yes tsx scripts/mapa/sembrar-emulador.ts
//   3) la app:  VITE_EMULADORES=1 VITE_FIREBASE_PROJECT_ID=demo-musikeeo (+ el resto de VITE_FIREBASE_*) npx vite --port 5174
//   4) SEMILLA=/tmp/semilla.json CAPTURAS=/tmp/capturas npx --yes tsx scripts/mapa/probar-navegador.ts
// Comprueba el recuento, las pestañas, los montones, elegir a alguien y escribirle, preguntar a los que
// andan cerca, ponerse y quitarse (mapa/{uid} se escribe y se borra), «Donde estoy ahora» y su
// caducidad, y que la posición exacta no sale del móvil. Hace capturas.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { codificar } from '../../src/lib/geohash';
import { textoRecuento } from '../../src/lib/mapa';
import { entrar, escribir, leer } from './emulador';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');
type Page = import('playwright').Page;
type BrowserContext = import('playwright').BrowserContext;

const APP = process.env.APP || 'http://127.0.0.1:5174';
const CAPTURAS = process.env.CAPTURAS || 'capturas-mapa';
const semilla = JSON.parse(readFileSync(process.env.SEMILLA || 'semilla.json', 'utf8')) as {
    yo: { uid: string; email: string; clave: string };
    personas: { uid: string; nombre: string; papel: string; ahora: string; zona: string }[];
};
mkdirSync(CAPTURAS, { recursive: true });

const GRACIA = { latitude: 41.4036, longitude: 2.1567 };
const RAVAL = { latitude: 41.3800, longitude: 2.1690 };
const yo = semilla.yo;
const token = async () => (await entrar(yo.email, yo.clave)).token;

let pasadas = 0;
const prueba = async (nombre: string, fn: () => Promise<void>) => {
    try { await fn(); pasadas++; console.log(`  ✓ ${nombre}`); } catch (e) { console.error(`  ✗ ${nombre}`); throw e; }
};
const espera = (ms: number) => new Promise(r => setTimeout(r, ms));

const navegador = await chromium.launch();
const avisos: string[] = [];

async function contexto(opciones: { oscuro?: boolean; escritorio?: boolean } = {}): Promise<BrowserContext> {
    const ctx = await navegador.newContext({
        viewport: opciones.escritorio ? { width: 1440, height: 900 } : { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: !opciones.escritorio,
        hasTouch: !opciones.escritorio,
        locale: 'es-ES',
        timezoneId: 'Europe/Madrid',
        geolocation: GRACIA,
        permissions: ['geolocation'],
        colorScheme: opciones.oscuro ? 'dark' : 'light',
    });
    // El mapa es nuestro: si algo pide un fondo a otro sitio, se ve aquí
    ctx.on('request', r => { if (/cartocdn|openstreetmap|mapbox|tile/i.test(new URL(r.url()).host)) avisos.push(`pide el mapa fuera: ${r.url()}`); });
    await ctx.addInitScript((oscuro: boolean) => {
        try {
            localStorage.setItem('musikeeo-theme-v3', oscuro ? 'dark' : 'light');
            localStorage.setItem('musikeeo-cookie-consent', JSON.stringify({ version: 1, analytics: 'denied', decidedAt: new Date().toISOString() }));
        } catch { /* */ }
    }, !!opciones.oscuro);
    return ctx;
}

async function entrarEnLaApp(page: Page) {
    page.setDefaultTimeout(12_000);
    page.on('pageerror', e => avisos.push(`pageerror: ${e.message}`));
    await page.goto(`${APP}/login`);
    await page.fill('input[name=email]', yo.email);
    await page.fill('input[name=password]', yo.clave);
    await page.click('button[type=submit]');
    await page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 20000 });
}

async function abrirMapa(page: Page) {
    await page.goto(`${APP}/mapa`);
    await page.waitForSelector('.lamina.leaflet-container');
    await page.waitForSelector('.vecino', { timeout: 20000 });
    await espera(900);
}

/** Lo que dice el recuento, también en el móvil, donde solo lo oye el lector de pantalla */
const recuento = (page: Page) => page.locator('.mapa-dice [role=status]').textContent();
const esperarRecuento = async (page: Page, texto: string) => {
    await page.waitForFunction(t => document.querySelector('.mapa-dice [role=status]')?.textContent === t, texto, { timeout: 15000 })
        .catch(async () => { throw new Error(`Recuento: «${await recuento(page)}», se esperaba «${texto}»`); });
};
/** Suma lo clavado: fotos sueltas y el número de cada montón */
const clavados = (page: Page) => page.evaluate(() => {
    const r = { total: 0, montones: 0, solos: [] as string[] };
    for (const el of document.querySelectorAll('.clavada')) {
        const l = el.getAttribute('aria-label') || '', m = l.match(/^(\d+) juntos/);
        if (m) { r.montones++; r.total += Number(m[1]); } else if (l) { r.solos.push(l); r.total++; }
    }
    return r;
});
async function alejar(page: Page, veces: number) {
    await page.locator('.lamina').focus();
    for (let i = 0; i < veces; i++) { await page.keyboard.press('Minus'); await espera(450); }
    await espera(800);
}
const pestana = (page: Page, nombre: string) => page.getByRole('navigation', { name: 'A quién buscas' }).getByRole('button', { name: nombre, exact: true });
const hoja = (page: Page, nombre: string) => page.getByRole('dialog', { name: nombre });
const estado = (page: Page) => page.locator('.mapa-dice');
const n = (papel: string) => semilla.personas.filter(p => p.papel === papel && p.ahora !== 'caducado').length;
const caducado = semilla.personas.find(p => p.ahora === 'caducado')!, ahoraSi = semilla.personas.filter(p => p.ahora === 'si'), total = semilla.personas.length - 1;
const cuenta = (f: (papel: string) => number) => `${textoRecuento({ total: ['musico', 'tecnico', 'sala', 'tienda', 'otro'].reduce((a, k) => a + f(k), 0), musico: f('musico'), tecnico: f('tecnico'), sala: f('sala'), tienda: f('tienda'), otro: f('otro') })} a la vista.`;

// ════════════════════════════════════════════════════════════════════════════
console.log('Claro, 390 × 844');
const ctx = await contexto(), page = await ctx.newPage();
// Todo lo que sale del móvil: la posición exacta no puede ir en ningún sitio
const enviado: string[] = [];
page.on('request', r => enviado.push(`${r.url()} ${r.postData() || ''}`));
await entrarEnLaApp(page);

await prueba('/mapa se abre donde estás y sin scroll de página', async () => {
    await abrirMapa(page);
    const m = await page.evaluate(() => ({ alto: document.documentElement.scrollHeight, ventana: innerHeight, ancho: document.documentElement.scrollWidth, w: innerWidth }));
    assert.ok(m.alto <= m.ventana + 1 && m.ancho <= m.w, JSON.stringify(m));
    await page.screenshot({ path: join(CAPTURAS, '01-mapa.png') });
});
await prueba('recuento con toda Barcelona a la vista; el «ahora» caducado no cuenta', async () => {
    await alejar(page, 2);
    await esperarRecuento(page, cuenta(n));
    const p = await clavados(page);
    assert.equal(p.total, total, JSON.stringify(p));
    assert.ok(p.montones >= 1 && !p.solos.includes(caducado.nombre), JSON.stringify(p));
});
await prueba('pestañas: Músicos, Técnicos, Salas, Tiendas, Ahora mismo y Todos', async () => {
    for (const [nombre, papel] of [['Músicos', 'musico'], ['Técnicos', 'tecnico'], ['Salas', 'sala'], ['Tiendas', 'tienda']] as const) {
        await pestana(page, nombre).click();
        await espera(300);
        assert.equal((await clavados(page)).total, n(papel), nombre);
        assert.equal(await pestana(page, nombre).getAttribute('aria-pressed'), 'true');
    }
    await pestana(page, 'Ahora mismo').click();
    await esperarRecuento(page, cuenta(k => ahoraSi.filter(p => p.papel === k).length));
    assert.equal((await clavados(page)).total, ahoraSi.length);
    await page.screenshot({ path: join(CAPTURAS, '02-ahora-mismo.png') });
});
await prueba('«Preguntar a los…»: la hoja con los más cercanos, y no se envía nada en blanco', async () => {
    const cuantos = Math.min(6, ahoraSi.length);
    await page.getByRole('button', { name: `Preguntar a los ${cuantos}` }).click();
    const h = hoja(page, 'Preguntar');
    await h.waitFor();
    assert.equal(await h.getByRole('button', { name: 'Enviar' }).isDisabled(), true);
    await h.getByRole('button', { name: 'Cancelar' }).click();
    await espera(400);
    await pestana(page, 'Todos').click();
    await espera(400);
});
await prueba('tocar un montón acerca el mapa y los separa', async () => {
    const antes = await clavados(page);
    // Uno que se pueda tocar de verdad: los de abajo quedan detrás de la tira de papeles
    const donde = await page.evaluate(() => [...document.querySelectorAll('.clavada[aria-label*="juntos"]')].map(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, si: e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) }; }).find(d => d.si));
    assert.ok(donde, 'hay un montón que se puede tocar');
    await page.mouse.click(donde.x, donde.y);
    await espera(1500);
    const despues = await clavados(page);
    assert.ok(despues.solos.length > antes.solos.length || despues.montones !== antes.montones, `${JSON.stringify(antes)} → ${JSON.stringify(despues)}`);
});
await prueba('elegir en el mapa trae su papel, y «Escribirle» abre el chat con esa persona', async () => {
    await abrirMapa(page);
    const quien = await page.locator('.vecino[data-vecino]').nth(1).getAttribute('data-vecino'), persona = semilla.personas.find(p => p.uid === quien)!;
    await page.locator('.vecino[data-vecino]').nth(1).scrollIntoViewIfNeeded();
    await page.locator('.vecino[data-vecino]').nth(1).locator('.vecino-quien').click();
    const papel = page.locator('.vecino.es-elegido');
    await papel.getByText(persona.nombre, { exact: true }).waitFor();
    assert.ok((await papel.innerText()).includes(persona.zona.split(',')[0]), 'dice su barrio');
    assert.equal(await page.locator(`.clavada[aria-label="${persona.nombre}"] .es-elegida`).count(), 1, 'y su foto se levanta en el mapa');
    await espera(500);
    await page.screenshot({ path: join(CAPTURAS, '03-elegido.png') });
    await papel.getByRole('link', { name: 'Escribirle' }).click();
    await page.waitForURL(u => u.pathname === '/messages' && (u.searchParams.has('chat') || u.searchParams.get('userId') === quien), { timeout: 15000 });
});
await prueba('nadie sale sin pedirlo', async () => { assert.equal((await leer(`mapa/${yo.uid}`, await token())).status, 404); });
await prueba('«En mi barrio»: con la casilla de los 18, y se escribe solo la celda', async () => {
    await abrirMapa(page);
    await page.getByRole('button', { name: 'Ponerme en el mapa' }).first().click({ force: true });
    const h = hoja(page, 'Ponerme en el mapa'), boton = h.getByRole('button', { name: 'Ponerme en el mapa' });
    await h.waitFor();
    assert.equal(await boton.isDisabled(), true, 'sin la casilla no se puede');
    await espera(500);
    await page.screenshot({ path: join(CAPTURAS, '04-ponerme.png') });
    await h.getByRole('checkbox').check({ force: true });
    await boton.click();
    await estado(page).getByText('Tú sales en Gràcia').waitFor({ timeout: 15000 });
    const d = (await leer(`mapa/${yo.uid}`, await token())).datos!;
    assert.deepEqual(Object.keys(d).sort(), ['actualizado', 'ahora', 'caduca', 'etiquetas', 'foto', 'geohash', 'nombre', 'papel', 'uid', 'zona']);
    assert.equal(d.geohash, codificar(GRACIA.latitude, GRACIA.longitude));
    assert.equal((d.geohash as string).length, 6);
    assert.deepEqual([d.ahora, d.caduca, d.nombre, d.papel, d.zona], [false, null, 'Víctor y la Rumba', 'musico', 'Gràcia, Barcelona']);
});
await prueba('«Donde estoy ahora» en el Raval: la celda del momento y caduca a las 4 h', async () => {
    await ctx.setGeolocation(RAVAL);
    await estado(page).getByRole('button', { name: 'Cambiar' }).click();
    await hoja(page, 'Cómo sales').getByRole('radio', { name: /Donde estoy ahora/ }).click();
    await hoja(page, 'Cómo sales').getByRole('button', { name: 'Salir aquí' }).click();
    await estado(page).getByText('Estás aquí hasta las').waitFor({ timeout: 15000 });
    const d = (await leer(`mapa/${yo.uid}`, await token())).datos!, fin = (d.caduca as Date).getTime() - Date.now();
    assert.deepEqual([d.ahora, d.geohash, d.zona], [true, codificar(RAVAL.latitude, RAVAL.longitude), 'Raval, Barcelona']);
    assert.ok(fin > 4 * 3600_000 - 120_000 && fin <= 4 * 3600_000 + 5_000, `caduca en ${fin / 60000} min`);
    await page.screenshot({ path: join(CAPTURAS, '05-aqui-ahora.png') });
});
await prueba('«Ya me voy» vuelve al barrio, y «Quitarme del mapa» lo borra', async () => {
    await estado(page).getByRole('button', { name: 'Ya me voy' }).click();
    await estado(page).getByText('Tú sales en Gràcia').waitFor({ timeout: 15000 });
    const d = (await leer(`mapa/${yo.uid}`, await token())).datos!;
    assert.deepEqual([d.ahora, d.caduca, d.geohash], [false, null, codificar(GRACIA.latitude, GRACIA.longitude)]);
    await estado(page).getByRole('button', { name: 'Cambiar' }).click();
    await hoja(page, 'Cómo sales').getByRole('button', { name: 'Quitarme del mapa' }).click();
    await estado(page).getByText('Tú sales en').waitFor({ state: 'detached', timeout: 15000 });
    assert.equal((await leer(`mapa/${yo.uid}`, await token())).status, 404);
});
await prueba('un «ahora» propio caducado se quita solo al volver', async () => {
    await escribir(`mapa/${yo.uid}`, {
        uid: yo.uid, nombre: 'Víctor y la Rumba', foto: '', papel: 'musico', etiquetas: [], zona: 'Raval, Barcelona',
        geohash: codificar(RAVAL.latitude, RAVAL.longitude), ahora: true, caduca: new Date(Date.now() - 60_000), actualizado: new Date(Date.now() - 4 * 3600_000),
    }, 'owner');
    await abrirMapa(page);
    for (let i = 0; i < 20 && (await leer(`mapa/${yo.uid}`, await token())).ok; i++) await espera(300);
    assert.equal((await leer(`mapa/${yo.uid}`, await token())).status, 404);
});
await prueba('desde los ajustes: «En otro sitio» lleva al mapa y se sale en el centro', async () => {
    await page.goto(`${APP}/panel/ajustes`);
    await page.getByRole('switch', { name: 'Salir en el mapa' }).click();
    const h = hoja(page, 'Ponerme en el mapa');
    await h.waitFor();
    assert.equal(await h.getByRole('checkbox').isChecked(), true, 'los 18 ya confirmados en este móvil');
    await h.getByRole('radio', { name: /En otro sitio/ }).click();
    await h.getByRole('button', { name: 'Elegir en el mapa' }).click();
    await page.waitForURL(u => u.pathname === '/mapa');
    const elige = page.locator('.mapa-elige');
    await elige.waitFor({ timeout: 15000 });
    await espera(1500);
    await page.screenshot({ path: join(CAPTURAS, '06-elegir.png') });
    const zona = await elige.locator('b').first().innerText();
    await elige.getByRole('button', { name: 'Salir aquí' }).click();
    await estado(page).getByText('Tú sales en').waitFor({ timeout: 15000 });
    assert.equal((await leer(`mapa/${yo.uid}`, await token())).datos!.zona, zona);
});
await prueba('la posición exacta no ha salido del móvil', async () => {
    for (const p of [GRACIA, RAVAL]) for (const x of [p.latitude, p.longitude]) assert.ok(!enviado.some(e => e.includes(String(x))), `se ha enviado ${x}`);
});
await ctx.close();

// ════════════════════════════════════════════════════════════════════════════
console.log('Oscuro, 1440 × 900');
const ctxE = await contexto({ escritorio: true, oscuro: true }), pe = await ctxE.newPage();
await entrarEnLaApp(pe);
await prueba('en el ordenador, la fila elegida se abre y el mapa no se mueve de su sitio al bajar', async () => {
    await abrirMapa(pe);
    assert.equal(await pe.locator('.vecino-hace:visible').count(), await pe.locator('.vecino.es-papel .vecino-hace').count(), 'sin elegir, nadie enseña botones');
    await pe.locator('.vecino[data-vecino] .vecino-quien').nth(2).click();
    await pe.locator('.vecino.es-elegido').getByRole('link', { name: 'Escribirle' }).waitFor();
    const antes = await pe.locator('.mapa-hoja').boundingBox();
    await pe.mouse.wheel(0, 0);
    await pe.evaluate(() => window.scrollTo(0, 500));
    await espera(400);
    const despues = await pe.locator('.mapa-hoja').boundingBox();
    assert.ok(Math.abs(antes!.y - despues!.y) < 24, `${antes!.y} → ${despues!.y}`);
    await pe.screenshot({ path: join(CAPTURAS, '07-ordenador.png') });
});
await ctxE.close();

await navegador.close();
if (avisos.length) console.log('Avisos de la página:', avisos);
console.log(`\n${pasadas} pruebas en el navegador, todas bien. Capturas en ${CAPTURAS}`);
