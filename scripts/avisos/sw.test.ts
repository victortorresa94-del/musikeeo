// Lo que hace el service worker cuando llega un aviso y cuando se toca: public/service-worker.js de
// verdad, con un navegador de mentira alrededor.
//   npm test avisos/sw
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

let n = 0;
const prueba = async (que: string, f: () => Promise<void>) => { await f(); n++; console.log(`✓ ${que}`); };

const CHROME = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1';
const FIREFOX = 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0';
const O = 'https://www.musikeeo.com';

/** Una ventana. `contesta`: tiene la app cargada y despierta */
interface Ventana { url: string; focused: boolean; visibilityState: string; contesta: boolean; navega?: boolean }
function navegador(ua: string, ventanas: Ventana[]) {
    const oyentes: Record<string, (e: unknown) => void> = {}, hizo: string[] = [], dijo: Record<string, unknown>[] = [], sale: { titulo: string; tag?: string; renotify?: boolean; data: { a: string }; body: string }[] = [], globo: (number | string)[] = [];
    const clientes = ventanas.map(v => ({
        ...v,
        postMessage: (x: Record<string, unknown>, [puerto]: MessagePort[]) => { dijo.push(x); if (v.contesta) puerto.postMessage(true); },
        focus: async () => { hizo.push(`delante ${v.url}`); },
        navigate: async (a: string) => { hizo.push(`recarga ${a}`); if (v.navega === false) throw new Error('no se deja'); return {}; },
    }));
    const self = {
        location: new URL(`${O}/service-worker.js`), navigator: { userAgent: ua, setAppBadge: async (x: number) => { globo.push(x); }, clearAppBadge: async () => { globo.push('limpio'); } },
        addEventListener: (que: string, f: (e: unknown) => void) => { oyentes[que] = f; }, skipWaiting: () => { /* */ },
        clients: { matchAll: async () => clientes, openWindow: async (a: string) => { hizo.push(`abre ${a}`); }, claim: async () => { /* */ } },
        registration: { showNotification: async (titulo: string, o: Omit<(typeof sale)[number], 'titulo'>) => { sale.push({ titulo, ...o }); } },
    };
    runInNewContext(readFileSync('public/service-worker.js', 'utf8').replace('/*WEB*/', '"/","/musicos"'), { self, caches: {}, fetch, URL, Response, MessageChannel: Canal, setTimeout, clearTimeout, console });
    const lanza = async (que: string, e: Record<string, unknown>) => { let va: Promise<unknown> = Promise.resolve(); oyentes[que]({ ...e, waitUntil: (p: Promise<unknown>) => { va = p; } }); await va; };
    return {
        hizo, dijo, sale, globo,
        llega: (x: unknown) => lanza('push', { data: x === undefined ? null : { json: () => { if (typeof x === 'string') throw new Error('no es json'); return x; } } }),
        toca: (a?: string) => lanza('notificationclick', { notification: { close: () => hizo.push('cerrada'), data: a ? { a } : undefined } }),
    };
}
/** Un MessageChannel que no deja a Node esperando */
class Canal {
    port1: { onmessage: ((e: { data: unknown }) => void) | null } = { onmessage: null };
    port2 = { postMessage: (data: unknown) => { queueMicrotask(() => this.port1.onmessage?.({ data })); } };
}
const aviso = (mas: Record<string, unknown> = {}, globo = 2) => ({ web_push: 8030, app_badge: globo, notification: { title: 'Pau Riba', body: '¿Tocáis el sábado?', navigate: `${O}/messages?chat=a_b`, lang: 'es-ES', tag: 'chat_a_b', icon: '/x.png', ...mas } });
const app = (mas: Partial<Ventana> = {}): Ventana => ({ url: `${O}/inicio`, focused: true, visibilityState: 'visible', contesta: true, ...mas });

await prueba('con la app cerrada suena, con su número en el icono y encima de lo de antes', async () => {
    const x = navegador(CHROME, []);
    await x.llega(aviso());
    assert.equal(x.sale.length, 1);
    const [s] = x.sale;
    assert.deepEqual([s.titulo, s.body, s.tag, s.renotify, s.data.a], ['Pau Riba', '¿Tocáis el sábado?', 'chat_a_b', true, `${O}/messages?chat=a_b`]);
    assert.deepEqual(x.globo, [2]);
});
await prueba('con la app delante lo enseña ella y no suena', async () => {
    for (const ua of [CHROME, FIREFOX]) {
        const x = navegador(ua, [app()]);
        await x.llega(aviso());
        assert.equal(x.sale.length, 0);
        assert.deepEqual({ ...x.dijo[0] }, { tipo: 'aviso', titulo: 'Pau Riba', texto: '¿Tocáis el sábado?', a: `${O}/messages?chat=a_b` });
        assert.deepEqual(x.globo, []);
    }
});
await prueba('si está abierta pero detrás, dormida, o lo de delante es la web, suena', async () => {
    for (const v of [app({ focused: false }), app({ visibilityState: 'hidden' }), app({ contesta: false }), app({ url: `${O}/`, contesta: false })]) {
        const x = navegador(CHROME, [v]);
        await x.llega(aviso());
        assert.equal(x.sale.length, 1);
    }
});
await prueba('un iPhone lo enseña siempre: si se calla uno, Apple le quita el permiso', async () => {
    const x = navegador(IPHONE, [app()]);
    await x.llega(aviso());
    assert.equal(x.sale.length, 1);
    assert.equal(x.dijo.length, 0);
});
await prueba('la de prueba suena aunque estés mirando la app, y no deja número', async () => {
    const x = navegador(CHROME, [app()]);
    await x.llega(aviso({ tag: 'prueba' }, 0));
    assert.equal(x.sale.length, 1);
    assert.deepEqual(x.globo, ['limpio']);
});
await prueba('uno vacío o que no se entiende sale igual, con algo escrito', async () => {
    for (const raro of [undefined, 'no es json', null, {}]) {
        const x = navegador(CHROME, []);
        await x.llega(raro);
        assert.deepEqual([x.sale[0].titulo, x.sale[0].body, x.sale[0].data.a, x.sale[0].renotify], ['Musikeeo', 'Tienes algo nuevo', '/messages', undefined]);
    }
});
await prueba('al tocarlo va a su sitio dentro de la app abierta, sin recargar', async () => {
    const x = navegador(CHROME, [app({ url: `${O}/`, contesta: false }), app({ url: `${O}/feed`, focused: false, visibilityState: 'hidden' })]);
    await x.toca(`${O}/messages?chat=a_b`);
    assert.deepEqual(x.hizo, ['cerrada', `delante ${O}/feed`]);
    assert.deepEqual({ ...x.dijo[0] }, { tipo: 'ir', a: `${O}/messages?chat=a_b` });
});
await prueba('si la app no contesta la recarga, y si solo está la web o nada, abre otra', async () => {
    const dormida = navegador(CHROME, [app({ contesta: false })]);
    await dormida.toca(`${O}/eventos/1`);
    assert.deepEqual(dormida.hizo, ['cerrada', `delante ${O}/inicio`, `recarga ${O}/eventos/1`]);
    const muerta = navegador(CHROME, [app({ contesta: false, navega: false })]);
    await muerta.toca(`${O}/eventos/1`);
    assert.equal(muerta.hizo.at(-1), `abre ${O}/eventos/1`);
    for (const v of [[], [app({ url: `${O}/musicos`, contesta: false })]]) {
        const x = navegador(CHROME, v);
        await x.toca();
        assert.deepEqual(x.hizo, ['cerrada', 'abre /messages']);
    }
});
console.log(`\n${n} pruebas`);
