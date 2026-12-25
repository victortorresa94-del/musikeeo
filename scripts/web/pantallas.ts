// Las pantallas del móvil de la portada («Un bolo, de martes a sábado»): la app de verdad con un bolo
// de ejemplo (gente, sitio y canciones inventados). Si cambia el diseño de la app, se vuelve a lanzar
// y la web enseña la app de hoy.
//
// Solo en local, con un emulador vacío (nunca producción). En otras dos terminales:
//   npx --yes firebase-tools emulators:start --only auth,firestore
//   VITE_EMULADORES=1 npx vite --port 5173 --strictPort --host 127.0.0.1
// y luego:  npx tsx scripts/web/pantallas.ts [solo-estas,…]
//   APP, AUTH y FS cambian de sitio la app y los emuladores; SALIDA, la carpeta.
// Deja también src/config/webMovil.json: dónde estaba en la pantalla cada cosa que sale volando de ella.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const APP = process.env.APP || 'http://127.0.0.1:5173';
const AUTH = process.env.AUTH || 'http://127.0.0.1:9099';
const FS = `${process.env.FS || 'http://127.0.0.1:8080'}/v1/projects/musikeeo-8e766/databases/(default)/documents`;
const SALIDA = resolve(process.env.SALIDA || 'public/images/web/movil');
const MEDIDAS = resolve('src/config/webMovil.json');
const SOLO = process.argv[2]?.split(',');
if (![AUTH, FS].every(u => /^http:\/\/(127\.0\.0\.1|localhost):/.test(u))) throw new Error('Solo contra los emuladores');
mkdirSync(SALIDA, { recursive: true });

const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');

// ─── El bolo de ejemplo ──────────────────────────────────────────────────────
const SABADO = '2027-06-12', T = '2027-06-01T10:00:00.000Z';
const CORREO = 'ejemplo-web@musikeeo.test', CLAVE = 'solo-en-el-emulador';
// A cada persona le toca su figura por su uid (lib/carteles, laSuya): estos dan tres distintas
const NORA = 'web_noraa', LEO = 'web_leoe', PAU = 'web_pau';

// La letra es nuestra, escrita para la captura: en la web no va ninguna canción de nadie
const SALITRE = `[Intro]
Am  G  F  E

[Estrofa]
Am                G
Dejamos la arena dentro del coche,
F                E
las llaves colgando de la pared,
Am              G
bailas con el pelo lleno de noche,
F               E
cantando bajito lo que no sé.

[Estribillo]
F           G
Que sepa a salitre,
C           Am
que suene a verano,
F             G
que no se nos quite
E
la sal de las manos.

[Estrofa]
Am             G
Un perro dormido sobre la barca,
F               E
la radio perdida entre dos canciones,
Am             G
y el pueblo que enciende, cuando descansa,
F                 E
bombillas de fiesta por los balcones.`;
const TEMAS: [string, string, string, number, string][] = [
    ['Salitre', 'Am', 'Carla', 214, 'Rumba'], ['La misma piel', 'G', 'Javi', 198, 'Rumba'], ['Cielos de papel', 'C', 'Carla', 231, 'Pop'], ['Ropa tendida', 'F', 'Javi', 208, 'Pop'],
    ['Todo lo que fue', 'G', 'Carla', 243, 'Balada'], ['Verano en Sants', 'A', 'Los dos', 196, 'Rumba'], ['Luces de feria', 'E', 'Carla', 201, 'Rumba'], ['El último tren', 'D', 'Javi', 222, 'Pop'],
    ['Rumba del puerto', 'Em', 'Carla', 234, 'Rumba'], ['Medianoche', 'Bm', 'Carla', 250, 'Balada'], ['Que no se acabe', 'Am', 'Los dos', 219, 'Rumba'],
];
const AJUSTES = { semitonos: 0, cejilla: 0, notacion: 'original', alteraciones: 'auto', tamano: 17, columnas: 1, ajustar: false, vista: 'completa', velocidad: 18 };
const canciones = TEMAS.map(([titulo, tono, canta, duracion, estilo], i) => ({
    id: `c${i}`, titulo, artista: '', texto: i ? `[Estrofa]\n${tono}\nla la la la` : SALITRE, ajustes: AJUSTES, creadaEn: T, actualizadaEn: T, duracion, bpm: 104, ficha: { tono, canta, estilo },
}));
const repertorios = [{ id: 'set', nombre: 'Boda en Sitges', fecha: SABADO, canciones: canciones.map(c => c.id), creadaEn: T, actualizadaEn: T }];
const bolo = (id: string, titulo: string, fecha: string, lugar: string, horario: object[], extra = {}) => ({ id, titulo, fecha, lugar, horario, sets: [], creadaEn: T, actualizadaEn: T, ...extra });
const bolos = [
    bolo('boda', 'Boda en Sitges', SABADO, 'Masía La Higuera, Sitges', [{ hora: '18:00', que: 'Llegada y montaje' }, { hora: '19:30', que: 'Prueba de sonido' }, { hora: '21:00', que: 'Concierto', hasta: '22:30' }],
        { sets: [{ repertorioId: 'set', hora: '21:00' }], contacto: 'Inés', notas: 'Se aparca detrás de la cocina.' }),
    bolo('terraza', 'Terraza del puerto', '2027-06-19', 'Bar del Puerto, Vilanova', [{ hora: '20:30', que: 'Concierto' }]),
    bolo('fiesta', 'Fiesta mayor', '2027-06-26', 'Plaza Mayor, Ribes', [{ hora: '22:00', que: 'Concierto' }]),
];
const falta = { papel: 'bajo', estado: 'falta' }, nora = { papel: 'bajo', estado: 'listo', nombre: 'Nora', uid: NORA };
const banda = (bajo: object, aqui: string[] = []) => [['voz', 'Carla'], ['guitarra', 'Javi'], ['bateria', 'Dani']].map(([papel, nombre]) => ({ papel, estado: 'listo', nombre, ...(aqui.includes(nombre) ? { aqui: true } : {}) })).concat({ ...bajo, ...(aqui.includes('Nora') ? { aqui: true } : {}) } as never);

// ─── El emulador ─────────────────────────────────────────────────────────────
const valor = (v: unknown): object => Array.isArray(v) ? { arrayValue: { values: v.map(valor) } } : typeof v === 'object' && v ? { mapValue: { fields: campos(v) } }
    : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
const campos = (o: object) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, valor(v)]));
const pon = async (ruta: string, datos: object) => {
    const r = await fetch(`${FS}/${ruta}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: campos(datos) }) });
    if (!r.ok) throw new Error(`${ruta}: ${await r.text()}`);
};
const cuenta = async (que: string) => (await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${que}?key=x`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: CORREO, password: CLAVE, returnSecureToken: true }) })).json() as Promise<{ localId?: string }>;

const yo = (await cuenta('signUp')).localId ?? (await cuenta('signInWithPassword')).localId!;
// Lo que la app subió la última vez: si no, gana a lo de ahora
await Promise.all([...canciones.map(c => `canciones/${c.id}`), 'repertorios/set', ...bolos.map(b => `bolos/${b.id}`), 'escenarios/bolo_boda']
    .map(x => fetch(`${FS}/users/${yo}/${x}`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } })));
await pon(`users/${yo}`, { uid: yo, displayName: 'Javi Soto', email: CORREO, createdAt: T, onboardingCompleted: true, primaryMode: 'musician', activeModes: { musician: true, organizer: false, provider: false }, location: 'Sitges' });
for (const [uid, nombre, precio, generos] of [[NORA, 'Nora Prat', 180, ['Rumba', 'Soul']], [PAU, 'Pau Serra', 160, ['Pop', 'Funk']], [LEO, 'Leo Martín', 200, ['Jazz', 'Pop']]] as const) {
    await pon(`publicProfiles/${uid}`, { uid, displayName: nombre, primaryMode: 'musician', location: 'Sitges' });
    await pon(`artists/${uid}`, { artistName: nombre, slug: uid.replace('_', '-'), userId: uid, city: 'Sitges', country: 'ES', tags: ['Bajista'], genres: generos, priceFrom: precio, isPublic: true, bio: 'Bajista.', createdAt: T, updatedAt: T });
}
const chat = [yo, NORA].sort().join('_'), jueves = Date.parse('2027-06-10T11:02:00+02:00'), MIN = 60_000;
const sobre = { clase: 'fecha', titulo: 'Bajo, Boda en Sitges', fecha: SABADO, hora: '21:00', sitio: 'Sitges' };
const mensajes: [string, string, number, object?][] = [
    [yo, '¡Hola! Tengo un bolo el sábado 12 de junio a las 21:00 en Sitges y me falta bajo. ¿Te va bien? Dime qué cobras.', -16 * 60],
    [NORA, '¡Hola, Javi! Lo tengo libre. Por 180 € voy.', 0],
    [yo, 'Sáb 12 jun, 21:00. Sitges. 180 €', 4, { tipo: 'propuesta', propuesta: { fecha: SABADO, hora: '21:00', sitio: 'Masía La Higuera, Sitges', cache: 180, que: 'Boda en Sitges' } }],
    [NORA, 'Trato hecho. Sáb 12 jun, 21:00. Sitges. 180 €', 6, { tipo: 'respuesta', propuestaId: 'm2', aceptada: true }],
    [NORA, '¡Hasta el sábado!', 7],
];
for (const [i, [de, text, m, extra]] of mensajes.entries()) await pon(`chats/${chat}/messages/m${i}`, { text, senderId: de, timestamp: jueves + m * MIN, read: true, ...extra });
await pon(`chats/${chat}`, { participants: [yo, NORA], updatedAt: jueves + 7 * MIN, lastMessage: { text: '¡Hasta el sábado!', senderId: NORA, timestamp: jueves + 7 * MIN }, sobre, contactoLibre: true });

// ─── Las pantallas ───────────────────────────────────────────────────────────
type Pagina = Awaited<ReturnType<Awaited<ReturnType<Awaited<ReturnType<typeof chromium.launch>>['newContext']>>['newPage']>>;
/** Un trozo de la pantalla, solo y sin fondo: los papeles que salen volando del móvil */
interface Recorte { nombre: string; de: string; i?: number; margen?: number; sin?: string; /** Sin moverlo de donde está: lo que mide según lo que tiene alrededor */ enSuSitio?: boolean }
interface Pantalla { nombre: string; hora: string; ruta: string; /** La página que abre un músico del grupo, sin cuenta: con letra o solo los acordes */ grupo?: 'letra' | 'acordes'; puestos?: object[]; ordenador?: boolean; antes?: (p: Pagina) => Promise<unknown>; recortes?: Recorte[]; soloRecortes?: boolean; /** Lo que se sale de la pantalla: nombre y dónde está. Se guarda su sitio y cómo queda la pantalla sin ello */ sale?: Record<string, string>; /** Lo que se va con ello */ yConEllo?: string; /** De eso, lo que se queda donde está (solo interesa su sitio) */ queda?: string }
const abreSalitre = (p: Pagina) => p.getByText('Salitre').first().click().then(() => p.waitForTimeout(900));
const PANTALLAS: Pantalla[] = [
    { nombre: 'martes', hora: '2027-06-08T12:10', ruta: '/ruta', puestos: banda(falta), sale: { nota: '.nota-cielo', furgo: '.mundo-furgo' }, recortes: [{ nombre: 'nota', de: '.nota-cielo', margen: 6 }] },
    { nombre: 'miercoles', hora: '2027-06-09T19:20', ruta: '/ruta/bolo_boda', puestos: banda(falta), sale: { tarima: '.tarima', retrato: '.retrato' }, yConEllo: '.retrato', recortes: [0, 1, 2].map(i => ({ nombre: `retrato-${i + 1}`, de: '.retrato', i, margen: 34, sin: '.colgado-sombra' })).concat({ nombre: 'falta', de: '.nota-falta', margen: 4 } as never) },
    { nombre: 'jueves', hora: '2027-06-10T11:14', ruta: `/messages?chat=${chat}`, puestos: banda(nora), sale: { sello: '.trato-linea', tira: '.trato-tira', papel: '.nota-chat:not(.es-mia)' }, queda: '.trato-tira', recortes: [{ nombre: 'papel-nora', de: '.nota-chat:not(.es-mia)', margen: 6 }] },
    { nombre: 'trato', hora: '2027-06-10T11:14', ruta: `/messages?chat=${chat}`, puestos: banda(nora), ordenador: true, soloRecortes: true, recortes: [{ nombre: 'sello', de: '.trato .sello', margen: 6, enSuSitio: true }, { nombre: 'trato', de: '.trato', margen: 8, sin: '.sello' }] },
    { nombre: 'viernes', hora: '2027-06-11T18:40', ruta: '/cancionero/repertorio/set/tocar', puestos: banda(nora) },
    { nombre: 'viernes-voz', hora: '2027-06-11T18:40', ruta: '/grupo', grupo: 'letra', antes: abreSalitre },
    { nombre: 'viernes-bajo', hora: '2027-06-11T18:40', ruta: '/grupo', grupo: 'acordes', antes: abreSalitre },
    { nombre: 'viernes-bateria', hora: '2027-06-11T18:40', ruta: '/grupo', grupo: 'acordes' },
    { nombre: 'sabado', hora: '2027-06-12T17:40', ruta: '/ruta', puestos: banda(nora, ['Javi', 'Dani']), sale: { pase: '.pase-tarjeta' }, yConEllo: '.pase-ancla' },
    { nombre: 'pase', hora: '2027-06-12T17:40', ruta: '/ruta', puestos: banda(nora), ordenador: true, soloRecortes: true, recortes: [{ nombre: 'set', de: '.set-pegado', margen: 26, enSuSitio: true }, { nombre: 'pase', de: '.pase-cara:not(.es-detras)' }] },
];

const navegador = await chromium.launch();
/** La app con el reloj en su día y, si hay banda, con la sesión de Javi y sus datos en el móvil. Con la barra de estado y la de inicio de un iPhone */
async function abre({ hora, ruta, puestos, ordenador, grupo }: Pantalla) {
    const ctx = await navegador.newContext({ ...(ordenador ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), deviceScaleFactor: ordenador ? 3 : 2, locale: 'es-ES', timezoneId: 'Europe/Madrid' });
    await ctx.addInitScript(() => {
        localStorage.setItem('musikeeo-cookie-consent', JSON.stringify({ version: 1, analytics: 'denied', decidedAt: new Date().toISOString() }));
        document.addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>[data-aviso-pruebas],[role="status"].pointer-events-none.fixed{display:none!important}</style>'));
    });
    const p = await ctx.newPage();
    p.on('pageerror', e => console.log('  [error de la página]', e.message));
    if (!ordenador) await (await ctx.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { top: 54, bottom: 30 } } as never);
    await p.clock.install({ time: new Date(`${hora}:00+02:00`) }); await p.clock.resume();
    if (puestos) {
        await p.goto(`${APP}/login`, { waitUntil: 'load' });
        await p.waitForSelector('input[type=email]', { timeout: 20000 });
        await p.fill('input[type=email]', CORREO); await p.fill('input[type=password]', CLAVE); await p.click('button[type=submit]');
        await p.waitForURL(u => !/login/.test(String(u)), { timeout: 20000 });
        await p.evaluate(([uid, datos]) => {
            for (const [k, v] of Object.entries(datos)) localStorage.setItem(`${k}:${uid}`, JSON.stringify(v));
            localStorage.setItem('musikeeo-cancionero-ultimo', uid);
        }, [yo, { 'musikeeo-cancionero-v1': canciones, 'musikeeo-repertorios-v1': repertorios, 'musikeeo-bolos-v1': bolos, 'musikeeo-tareas-v1': [], 'musikeeo-escenarios-v1': [{ id: 'bolo_boda', puestos, creadaEn: T, actualizadaEn: T }] }] as const);
    }
    let codigo = '';
    if (grupo) {
        // El enlace del grupo lo hace la propia app (Vite sirve sus módulos)
        await p.goto(`${APP}/manifest.json`);
        codigo = await p.evaluate(async ([r, cs, letra]) => {
            const m = await import(/* @vite-ignore */ `${location.origin}/src/lib/compartir.ts`);
            return `#${m.codificar(m.paquete(r, cs, letra))}`;
        }, [repertorios[0], canciones, grupo === 'letra'] as const);
    }
    await p.goto(APP + ruta + codigo, { waitUntil: 'load' });
    await p.waitForTimeout(4200);
    return { p, cierra: () => ctx.close() };
}
/** Playwright guarda PNG: a WebP con Pillow, que ya está en cualquier sitio donde haya Python */
function aWebp(de: string, a: string, calidad = 84) {
    execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],"WEBP",quality=int(sys.argv[3]),method=6)', de, a, String(calidad)]);
    rmSync(de);
}
/** Los recortes salen sin sombras, que las pone la escena, y rectos. Casi todos, de copias puestas en una página vacía */
async function recorta(p: Pagina, todos: Recorte[]) {
    const guarda = (nombre: string, foto: { screenshot: (o: object) => Promise<unknown> }, mas = {}) => {
        const png = join(SALIDA, `${nombre}.png`);
        return foto.screenshot({ path: png, omitBackground: true, ...mas }).then(() => aWebp(png, join(SALIDA, `${nombre}.webp`), 88));
    };
    for (const { nombre, de, margen = 0 } of todos.filter(r => r.enSuSitio)) {
        const clip = await p.evaluate(([de, margen]) => {
            const e = document.querySelector<HTMLElement>(de)!;
            const hoja = Object.assign(document.createElement('style'), { id: 'solo', textContent: 'html,body{background:none!important}body::before,body::after{display:none!important}*{visibility:hidden!important;animation:none!important;transition:none!important}[data-solo],[data-solo] *{visibility:visible!important;box-shadow:none!important;filter:none!important;mix-blend-mode:normal!important;opacity:1!important}' });
            document.head.append(hoja); e.dataset.solo = '';
            for (let x: HTMLElement | null = e; x; x = x.parentElement) Object.assign(x.style, { transform: 'none', rotate: 'none', filter: 'none', opacity: '1' });
            const c = e.getBoundingClientRect();
            return { x: c.left + scrollX - margen, y: c.top + scrollY - margen, width: c.width + 2 * margen, height: c.height + 2 * margen };
        }, [de, margen] as const);
        await guarda(nombre, p, { clip, fullPage: true });
        await p.evaluate(() => { document.querySelector('[data-solo]')!.removeAttribute('data-solo'); document.getElementById('solo')!.remove(); });
    }
    const recortes = todos.filter(r => !r.enSuSitio);
    await p.evaluate(rs => {
        const copias = rs.map(({ de, i = 0, margen = 0, sin }) => {
            const e = document.querySelectorAll<HTMLElement>(de)[i], c = e.cloneNode(true) as HTMLElement, marco = document.createElement('div');
            if (sin) c.querySelectorAll(sin).forEach(x => x.remove());
            c.style.setProperty('opacity', '1', 'important');
            c.style.cssText += `;position:relative;inset:auto;margin:0;translate:none;rotate:none;transform:none;animation:none;filter:none;box-shadow:none;${getComputedStyle(e).display === 'inline-block' ? 'width:max-content;white-space:nowrap' : `width:${e.offsetWidth}px;height:${e.offsetHeight}px`}`;
            marco.style.cssText = `width:max-content;padding:${margen}px`;
            marco.className = 'recorte'; marco.append(c);
            return marco;
        });
        const hoja = document.createElement('style');
        hoja.textContent = 'html,body{background:transparent!important;padding:0!important}body::before{display:none!important}.recorte *{animation:none!important}';
        document.head.append(hoja); document.body.replaceChildren(...copias);
    }, recortes);
    await p.waitForTimeout(400);
    for (const [i, r] of recortes.entries()) await guarda(r.nombre, p.locator('.recorte').nth(i));
}

/** [x del centro, y del centro, ancho, alto] en puntos de una pantalla de 390 × 844 */
type Sitio = [number, number, number, number];
const medidas: Record<string, { sin: Sitio; piezas: Record<string, Sitio> }> = existsSync(MEDIDAS) ? JSON.parse(readFileSync(MEDIDAS, 'utf8')) : {};
async function loQueSale(p: Pagina, { nombre, sale, yConEllo, queda }: Pantalla) {
    const hecho = await p.evaluate(([sale, yConEllo, queda]) => {
        const r = Math.round, caja = [innerWidth, innerHeight, 0, 0], piezas: Record<string, [number, number, number, number]> = {};
        const quita = (e: HTMLElement) => {
            const c = e.getBoundingClientRect();
            caja[0] = Math.min(caja[0], c.left - 36); caja[1] = Math.min(caja[1], c.top - 30); caja[2] = Math.max(caja[2], c.right + 36); caja[3] = Math.max(caja[3], c.bottom + 44);
            return c;
        };
        const fuera = [...Object.values(sale).filter(de => de !== queda).map(de => document.querySelector<HTMLElement>(de)!), ...document.querySelectorAll<HTMLElement>(yConEllo || '#nada')];
        for (const [n, de] of Object.entries(sale)) {
            const e = document.querySelector<HTMLElement>(de)!, c = e.getBoundingClientRect();
            piezas[n] = [r(c.left + c.width / 2), r(c.top + c.height / 2), r(e.offsetWidth), r(e.offsetHeight)];
        }
        fuera.forEach(quita);
        fuera.forEach(e => e.style.setProperty('opacity', '0', 'important'));
        const x = Math.max(0, r(caja[0])), y = Math.max(0, r(caja[1])), d = Math.min(innerWidth, r(caja[2])), b = Math.min(innerHeight, r(caja[3]));
        return { sin: [x, y, d - x, b - y] as [number, number, number, number], piezas };
    }, [sale!, yConEllo, queda] as const);
    await p.waitForTimeout(500);
    const [x, y, width, height] = hecho.sin, png = join(SALIDA, `${nombre}-sin.png`);
    await p.screenshot({ path: png, clip: { x, y, width, height } });
    aWebp(png, join(SALIDA, `${nombre}-sin.webp`));
    medidas[nombre] = hecho;
}

await Promise.all(PANTALLAS.filter(x => !SOLO || SOLO.includes(x.nombre)).map(async x => {
    const { p, cierra } = await abre(x);
    await x.antes?.(p);
    if (!x.soloRecortes) {
        const png = join(SALIDA, `${x.nombre}.png`);
        await p.screenshot({ path: png });
        aWebp(png, join(SALIDA, `${x.nombre}.webp`));
    }
    if (x.sale) await loQueSale(p, x);
    if (x.recortes) await recorta(p, x.recortes);
    await cierra();
    console.log('✓', x.nombre);
}));
await navegador.close();
writeFileSync(MEDIDAS, `${JSON.stringify(medidas, null, 2).replace(/\[\s+([\d,\s]+?)\s+\]/g, (_, n: string) => `[${n.replace(/\s+/g, ' ')}]`)}\n`);
