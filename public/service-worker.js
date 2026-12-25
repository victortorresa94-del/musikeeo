// La app tiene que abrir sin cobertura (el cancionero se usa en el bolo, en sótanos y salas):
// - Páginas: primero la red (para coger lo último tras publicar); sin red, la última que se vio.
// - /assets (JS y CSS con huella en el nombre, no cambian nunca): de la caché, y lo que falte se guarda al bajarlo.
// - Fuentes, iconos, logo y las imágenes (los objetos 3D del Cancionero): igual que /assets.
// - Lo demás: la red y, si no hay, lo que haya guardado.
// Firebase, la API y cualquier otro dominio no pasan por aquí.
// Al publicar (vite.config.ts) se rellenan la versión y la lista de todo el código y las fuentes
const VERSION = "/*VERSION*/dev";
const CODIGO = [/*PRECACHE*/];
// La portada y las páginas de la web (src/config/web.ts): cada una es su propio HTML, no la app
const WEB = [/*WEB*/];
const esWeb = (ruta) => WEB.includes(ruta.replace(/(.)\/+$/, "$1")) || ruta === "/index.html";
const CACHE_NAME = `musikeeo-${VERSION}`;
// La app entera es una sola página (dic-2026: antes era /index.html, que ahora es la portada de la web)
const APP = "/app.html";
const PRECACHE = [APP, "/manifest.json", "/logo-musikeeo.png?v=6", "/icons/musikeeo-192.png", "/icons/musikeeo-512.png"];

self.addEventListener("install", (event) => {
    self.skipWaiting(); // Forzar activación inmediata del nuevo SW
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => Promise.allSettled([...PRECACHE, ...CODIGO].map((url) => cache.add(url))))
    );
});

// Las versiones guardadas, de la más nueva a la más vieja. Se quedan CINCO. Una página que se
// abrió con una versión anterior (Tocar en mitad del bolo) sigue pidiendo SUS trozos de código; si
// al llegar las nuevas se borraran, sin red esa pantalla fallaría y la app se recargaría en
// directo (13-nov, Víctor: «que no se me reinicie la app en directo»). Eran dos, pero la noche
// del 13-nov se publicó cinco veces en una hora y una página abierta se quedó sin el editor de
// la ficha («se ha caído por completo»)
const VERSIONES = 5;
const META = "musikeeo-meta";
async function quedarseConVarias() {
    const meta = await caches.open(META);
    const antes = await meta.match("/versiones").then((r) => (r ? r.json() : [])).catch(() => []);
    const orden = [CACHE_NAME, ...antes.filter((n) => n !== CACHE_NAME)];
    const quedan = orden.slice(0, VERSIONES);
    await meta.put("/versiones", new Response(JSON.stringify(quedan), { headers: { "Content-Type": "application/json" } }));
    const nombres = await caches.keys();
    // Se borra lo que no es de las que se quedan (y lo de antes de este sistema, salvo la anterior si la hay)
    const sinLista = !antes.length;
    const previa = sinLista ? nombres.filter((n) => n.startsWith("musikeeo-") && n !== CACHE_NAME && n !== META).slice(-1) : [];
    await Promise.all(nombres.filter((n) => n !== META && !quedan.includes(n) && !previa.includes(n)).map((n) => caches.delete(n)));
    if (previa.length) await meta.put("/versiones", new Response(JSON.stringify([CACHE_NAME, ...previa]), { headers: { "Content-Type": "application/json" } }));
}

self.addEventListener("activate", (event) => {
    // Tomar el control de las pestañas abiertas sin esperar a recargar
    event.waitUntil(Promise.all([self.clients.claim(), quedarseConVarias().catch(() => {})]));
});

// Por si acaso: como mucho 400 ficheros, se van los más viejos
const MAXIMO = 400;
const guardar = (req, res) => {
    if (res && res.ok && res.type === "basic") {
        const copia = res.clone();
        caches.open(CACHE_NAME).then((cache) =>
            cache.put(req, copia).then(() => cache.keys()).then((claves) => {
                const sobran = claves.filter((k) => !PRECACHE.includes(new URL(k.url).pathname + new URL(k.url).search) && !CODIGO.includes(new URL(k.url).pathname)).slice(0, Math.max(0, claves.length - MAXIMO));
                return Promise.all(sobran.map((k) => cache.delete(k)));
            })
        );
    }
    return res;
};

const ESPERA_RED = 2500;
// La app la deja apuntada al abrirse instalada (src/main.tsx)
const instalada = () => caches.open(META).then((m) => m.match("/instalada")).then(Boolean, () => false);
// `web`: es una página de la web. No se guarda (la app guardada tiene que seguir siendo la app) y,
// sin red, en su sitio sale la app, que es lo que se usa sin cobertura
async function navegar(req, web) {
    const red = fetch(req).then((res) => {
        if (res.ok && !web) {
            const copia = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(APP, copia));
        }
        return res;
    });
    red.catch(() => {}); // si pierde la carrera y luego falla, que no salte un error suelto
    // La de ESTA versión primero (ahora se guardan dos versiones y la vieja no debe ganar)
    // (las de antes de dic-2026 la guardaban como /index.html)
    const guardada = () => caches.open(CACHE_NAME)
        .then((c) => c.match(APP))
        .then((r) => r || caches.match(APP).then((x) => x || caches.match("/index.html")));
    let espera;
    try {
        // Quien abre la web en el navegador quiere la web, tarde lo que tarde: con la carrera, a los
        // 2,5 s le salía la app (25-dic, Víctor: «es que me sale lo mismo en los dos enlaces»). Solo
        // corre si la app está instalada: las instalaciones viejas arrancan en «/»
        const corre = !web || (await instalada());
        const res = await (corre ? Promise.race([red, new Promise((ok) => { espera = setTimeout(ok, ESPERA_RED); })]) : red);
        if (res) return res;
    } catch { /* sin red: falla al momento */ } finally {
        clearTimeout(espera);
    }
    // Nada guardado todavía: no queda otra que esperar a la red
    return (await guardada()) || red;
}

self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.method !== "GET") return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

    // Navegación: red primero; la página que llega se guarda como app.html (es una SPA).
    // Con «una rayita» la red no falla, se queda colgada (y la app en blanco): si no contesta
    // en ESPERA_RED, la última que se vio. La de la red sigue llegando y queda para la próxima
    if (req.mode === "navigate") {
        event.respondWith(navegar(req, esWeb(url.pathname)));
        return;
    }

    // Ficheros que no cambian: caché primero. Sin mirar Vary: los módulos se piden con Origin y,
    // si el servidor contestó con «Vary: Origin», no casarían con lo guardado y sin red no arrancaría
    if (/^\/(assets|fonts|icons|images)\//.test(url.pathname) || url.pathname.startsWith("/logo-musikeeo") || url.pathname.startsWith("/datos/")) {
        event.respondWith(caches.match(req, { ignoreVary: true }).then((r) => r || fetch(req).then((res) => guardar(req, res))));
        return;
    }

    event.respondWith(
        fetch(req).catch(() => caches.match(req).then((r) => r || Response.error()))
    );
});
