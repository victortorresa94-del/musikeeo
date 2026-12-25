// La tarjeta de un enlace al pasarlo por WhatsApp (api/enlace.ts, src/lib/enlace.ts), con Firestore de mentira
// node_modules/.bin/esbuild scripts/enlace/enlace.test.ts --bundle --platform=node --format=esm | node --input-type=module
import handler from '../../api/enlace';
import vercel from '../../vercel.json';
import { deAnuncio, deArtista, deBolo } from '../../src/lib/enlace';

let fallos = 0;
const igual = (nombre: string, a: unknown, b: unknown) => {
    const ok = JSON.stringify(a) === JSON.stringify(b);
    if (!ok) fallos++;
    console.log(`${ok ? '  ✓' : '✗'} ${nombre}${ok ? '' : `\n   esperaba ${JSON.stringify(b)}\n   salió    ${JSON.stringify(a)}`}`);
};

// ─── Lo que dice cada cosa ───────────────────────────────────────────────────
igual('una banda', deArtista({ artistName: 'Rumba Sur', genres: ['Rumba', 'Flamenco', 'Pop', 'Rock'], city: 'Barcelona', priceFrom: 1200, bio: 'Cuatro amigos de Badalona', profilePhoto: 'https://www.musikeeo.com/seed/rumba-sur-avatar.webp' }),
    { titulo: 'Rumba Sur', foto: 'https://www.musikeeo.com/seed/rumba-sur.webp', texto: 'Rumba, flamenco y pop en Barcelona. Desde 1.200 €. Cuatro amigos de Badalona.' });
igual('una banda con lo justo', deArtista({ artistName: ' Cataleya ' }), { titulo: 'Cataleya', texto: '' });
igual('la que está oculta no sale', deArtista({ artistName: 'Rumba Sur', isPublic: false }), null);
igual('un bolo', deBolo({ title: 'Banda para una boda', date: '2027-01-02T21:00', location: 'Calafell, Tarragona', price: 900 }), { titulo: 'Banda para una boda', texto: 'Sábado 2 de enero a las 21:00 en Calafell. Pagan 900 €.' });
igual('un bolo con la hora en otra zona', deBolo({ title: 'Jam', date: '2027-01-02T20:00:00.000Z' })?.texto, 'Sábado 2 de enero a las 21:00.');
igual('sin día', deBolo({ title: 'Bajista para grupo de rumba', date: '2027-03-01', sinDia: true, location: 'Girona' })?.texto, 'En Girona.');
igual('un «se busca» lo dice', [deBolo({ title: 'Bajista', para: 'grupo' })?.titulo, deBolo({ title: 'DJ para mi bar', para: 'grupo' })?.titulo, deBolo({ title: 'Buscamos voz', para: 'grupo' })?.titulo], ['Se busca bajista', 'Se busca DJ para mi bar', 'Buscamos voz']);
igual('un anuncio en venta', deAnuncio({ title: 'Fender Stratocaster', type: 'venta', price: 690, userLocation: 'Barcelona, España', description: 'Cuerdas nuevas', images: ['/images/a.png'] }), { titulo: 'Fender Stratocaster, 690 €', foto: '/images/a.png', texto: 'Se vende en Barcelona. Cuerdas nuevas.' });
igual('uno en alquiler', deAnuncio({ title: 'Altavoces', type: 'alquiler', price: 40, priceUnit: 'dia' })?.titulo, 'Altavoces, 40 € al día');
igual('uno que ya no está', deAnuncio({ title: 'Altavoces', type: 'alquiler', price: 40, available: false }), { titulo: 'Altavoces', texto: 'Ya está alquilado.' });
const larga = deArtista({ artistName: 'X', bio: 'una palabra '.repeat(40) })!.texto;
igual('lo largo se corta por palabras', [larga.length <= 180, larga.endsWith('a…')], [true, true]);

// ─── La función ──────────────────────────────────────────────────────────────
const valor = (v: unknown): unknown => typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(valor) } } : { stringValue: v };
const doc = (id: string, d: Record<string, unknown>) => ({ name: `x/${id}`, fields: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, valor(v)])) });
const DATOS: Record<string, ReturnType<typeof doc>> = {
    'listings/l1': doc('l1', { title: 'Mesa <Soundcraft> "nueva"', type: 'venta', price: 300, images: ['https://fotos.test/mesa.jpg'] }),
    'publicProfiles/u1': doc('u1', { displayName: 'Laia', photoURL: 'https://fotos.test/laia.jpg' }),
};
let pedido = 0, sinRed = false;
globalThis.fetch = (async (url: string, init?: RequestInit) => {
    pedido++;
    if (sinRed) throw new Error('sin red');
    if (url.endsWith(':runQuery')) {
        const q = JSON.parse(String(init?.body)).structuredQuery, esElla = q.from[0].collectionId === 'artists' && q.where.fieldFilter.value.stringValue === 'rumba-sur';
        return new Response(JSON.stringify([esElla ? { document: doc('a1', { artistName: 'Rumba Sur', slug: 'rumba-sur' }) } : {}]));
    }
    const d = DATOS[url.split('/documents/')[1]];
    return new Response(JSON.stringify(d ?? {}), { status: d ? 200 : 404 });
}) as typeof fetch;
const pide = async (query: Record<string, string>) => {
    let html = '', estado = 0;
    const res = { status(n: number) { estado = n; return res; }, send(b: string) { html = b; return res; }, setHeader() { return res; } };
    await handler({ query }, res);
    const meta = (p: string) => new RegExp(`property="og:${p}" content="([^"]*)"`).exec(html)?.[1];
    return { estado, titulo: meta('title'), url: meta('url'), foto: meta('image'), html };
};
const banda = await pide({ que: 'artist', id: 'rumba-sur' });
igual('la banda, por su nombre en la dirección', [banda.estado, banda.titulo, banda.url], [200, 'Rumba Sur', 'https://musikeeo.com/artist/rumba-sur']);
const mesa = await pide({ que: 'market', id: 'l1' });
igual('lo que escribe la gente no rompe la página', [mesa.titulo, mesa.foto, mesa.html.includes('<Soundcraft>')], ['Mesa &lt;Soundcraft&gt; &quot;nueva&quot;, 300 €', 'https://fotos.test/mesa.jpg', false]);
igual('una persona sin ficha, con su perfil', (await pide({ que: 'profile', id: 'u1' })).titulo, 'Laia');
const nadie = await pide({ que: 'eventos', id: 'crear' });
igual('lo que no existe enseña la app', [nadie.estado, nadie.titulo, nadie.foto], [200, 'Musikeeo: la app de la música en directo', 'https://musikeeo.com/images/web/og.jpg']);
pedido = 0;
igual('ni rutas raras ni ids con barras llegan a Firestore', [(await pide({ que: 'users', id: 'u1' })).url, (await pide({ que: 'market', id: '../users/u1' })).url, (await pide({ que: 'constructor', id: 'x' })).url, pedido], ['https://musikeeo.com/', 'https://musikeeo.com/', 'https://musikeeo.com/', 0]);
igual('el set del grupo no dice cuál es', [(await pide({ que: 'grupo' })).titulo, pedido], ['Te pasan un repertorio', 0]);
sinRed = true;
const log = console.error; console.error = () => { };
igual('sin Firestore, la app', (await pide({ que: 'artist', id: 'rumba-sur' })).titulo, 'Musikeeo: la app de la música en directo');
console.error = log;

// ─── Quién ve la tarjeta y quién la app ──────────────────────────────────────
const regla = vercel.rewrites.find(r => r.destination.startsWith('/api/enlace') && 'has' in r) as { has: { value: string }[] }, casa = (ua: string) => new RegExp(`^${regla.has[0].value}$`).test(ua);
igual('los que hacen tarjetas', ['WhatsApp/2.24.6.77 A', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'TelegramBot (like TwitterBot)', 'Mozilla/5.0 (Macintosh) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0', 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)'].map(casa), [true, true, true, true, true]);
igual('las personas y Google, la app', ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 WhatsApp/24.1', 'Mozilla/5.0 (iPhone) Mobile/15E148 [Pinterest/iOS]', 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36 Instagram 300.0', 'Mozilla/5.0 (compatible; Googlebot/2.1)'].map(casa), [false, false, false, false, false]);

console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
