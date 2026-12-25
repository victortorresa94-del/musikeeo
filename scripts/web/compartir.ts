// La imagen que sale al compartir cada página de la web por WhatsApp (1200 × 630): su portada, con la
// letra más grande y sin menú ni botones, que ahí no se pueden pulsar. Si cambia una portada:
//   npm run build && npx vite preview --port 4173 --host 127.0.0.1
//   npx tsx scripts/web/compartir.ts [/salas,…]      (WEB: dónde está la web; SALIDA: la carpeta)
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const WEB = process.env.WEB || 'http://127.0.0.1:4173';
const SALIDA = resolve(process.env.SALIDA || 'public/images/web');
const SOLO = process.argv[2]?.split(',');
mkdirSync(SALIDA, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');

const TODAS = `
header nav, header .ml-auto, .boton, .enlace, .elige svg { display: none !important; }
header .ancho { padding-inline: 44px !important; }
header .ancho > a { gap: 14px !important; margin-top: 44px; }
header .ancho > a img { width: 64px !important; height: 64px !important; border-radius: 17px !important; }
header .ancho > a span { font-size: 37px !important; }`;

const PAGINAS: { ruta: string; css: string; antes?: () => void }[] = [
    { ruta: '/', css: `
.barra-ruta, [data-suelto], .bajada { display: none !important; }
.titular-ruta { font-size: 96px !important; margin-top: 4px; }` },
    { ruta: '/contratar', css: `
.qs-discos, .qs-parar, .bajada, .qs-texto .mt-6 { display: none !important; }
.qs-texto { justify-content: flex-start !important; padding-top: 132px !important; }
.qs-titular { font-size: 76px !important; }` },
    { ruta: '/musicos', css: `
.hb-letra, .hb-botones, .hb-ejemplo { display: none !important; }
.hb-titular { font-size: 100px !important; }` },
    { ruta: '/salas', css: `
.bajada, .qt-enlace, .qt-ejemplo, .qt-dice { display: none !important; }
.qt-texto .titular { font-size: 84px !important; }` },
    { ruta: '/tecnicos', css: `
.qv-lado, .qv-ejemplo, .qv-notas, .qv-tira { display: none !important; }
.que-se-vea { --mesa-h: 64px !important; --alto: 212px !important; height: 630px; min-height: 0 !important; padding-top: 128px !important; }
.qv-canales { padding-bottom: 40px !important; }
.qv-canal { --v: 1 !important; }
.qv-texto .titular { font-size: 88px !important; white-space: nowrap; max-width: none !important; }`, },
    { ruta: '/preguntas', css: `
.pregunta-lo { height: 630px; padding-top: 118px !important; border-radius: 0 !important; }
.pregunta-lo .titular { font-size: 100px !important; }
.og-gente { position: absolute; inset: auto 0 0; display: flex; justify-content: center; align-items: flex-end; gap: 26px; }
.og-gente img { height: 262px; width: auto; }`,
        antes: () => document.querySelector('.pregunta-lo')!.insertAdjacentHTML('beforeend', `<div class="og-gente">${['novios', 'saxofonista', 'banda', 'violinista', 'sala', 'tecnico'].map(f => `<img src="/images/figuras/${f}.webp">`).join('')}</div>`) },
    { ruta: '/historia', css: `
.lh-bajada, .lh-corre { display: none !important; }
.lh-primera .titular { font-size: 88px !important; white-space: nowrap; max-width: none !important; }` },
];

const navegador = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const contexto = await navegador.newContext({ viewport: { width: 1200, height: 630 }, locale: 'es-ES', timezoneId: 'Europe/Madrid' });
await contexto.addInitScript(() => localStorage.setItem('musikeeo-cookie-consent', JSON.stringify({ version: 1, analytics: 'denied', decidedAt: new Date().toISOString() })));
for (const p of PAGINAS.filter(x => !SOLO || SOLO.includes(x.ruta))) {
    const pagina = await contexto.newPage();
    // Vestida antes de pintarse: las escenas miden su sitio al arrancar
    await pagina.route(WEB + p.ruta, async r => {
        const respuesta = await r.fetch();
        await r.fulfill({ response: respuesta, body: (await respuesta.text()).replace('</head>', `<style>${TODAS}${p.css}</style></head>`) });
    });
    await pagina.goto(WEB + p.ruta, { waitUntil: 'load' });
    if (p.antes) await pagina.evaluate(p.antes);
    await pagina.waitForTimeout(3000);
    const fichero = join(SALIDA, `og${p.ruta === '/' ? '' : p.ruta.replace('/', '-')}.jpg`);
    await pagina.screenshot({ path: fichero, type: 'jpeg', quality: 84 });
    console.log(fichero);
    await pagina.close();
}
await navegador.close();
