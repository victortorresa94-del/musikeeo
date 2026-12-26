# La app y la web de Musikeeo

> Escrito el 25 de diciembre de 2026, al terminar el rediseño. Léelo antes de tocar cualquier pantalla que no sea el Cancionero (ese tiene lo suyo en `PETICIONES-CANCIONERO.md`).

## Qué es, con las palabras de Víctor

> *«Queremos construir el Glovo* (dictado: «globo») *de la música, el Rappi de la música, el Wallapop, el Amazon, no, el Amazon no, el LinkedIn tampoco. El LinkedIn de la música es Artiverse, el Instagram de la música.»* (25-dic)

- **Se pide**, como en Glovo: una banda, un DJ, un bajista, un técnico, una sala, un estudio.
- **Se compra, se vende y se alquila**, como en Wallapop.
- **Se mira**, como en Instagram.
- **La frontera con Artiverse:** Artiverse es para artistas con proyecto propio. Musikeeo es versiones, bodas, restaurantes, eventos de empresa y bandas que se contratan directamente.

Lo demás que dijo y que manda (sin las erratas del móvil):

| Dijo | Qué significa |
|---|---|
| *«el concepto A me gusta mucho para el home móvil»* | El inicio del móvil es el dibujo A: burbujas sobre amarillo. No se toca sin preguntarle. |
| *«El resto no hace falta una ingeniería. Lo que ya funciona en el mundo.»* | Patrones conocidos: el mercado como Wallapop, la ficha con su carta, el feed como Instagram, los mensajes como WhatsApp. |
| *«Un poco dispares las páginas»* | Todas las pantallas salen de las mismas piezas (abajo). |
| *«Eso no es una app, tío»*, sobre el muro de papeles | Descartado: tablón, papeles, celo, chinchetas, la carretera como inicio. No vuelve. |
| *«En PC eso sí no me gusta la idea»* | En el ordenador, app convencional: menú arriba y rejillas. |
| *«no es solo consigue bandas, es un poco el todo»* | La web habla de todo lo que el directo necesita. |

Los dibujos están en el proyecto: `app-nueva/A-burbujas-movil.jpg` (aprobado) y los descartados al lado.

## Navegación

- **Una tabla:** `src/components/layout/destinos.ts`. La leen el menú de arriba (PC), la barra de abajo (móvil) y el buscador.
- **Móvil:** Inicio · Mercado · ＋ · Feed · Tú. El ＋ abre una hoja: un bolo, se busca, equipo, un vídeo o una foto, un bolo que ya tienes.
- **PC:** Inicio · Mercado · Bolos · Feed · Canciones, el buscador, los mensajes, «Publicar» y el menú de la cuenta.
- **Qué necesitas:** `src/config/faltas.ts`. Una tabla con todo lo que se puede pedir, con sus sinónimos; `aDonde()` dice en qué pantalla está.
- `src/lib/rutas.ts` dice qué pantallas llevan su propia cabecera o su propia barra abajo.

| Dirección | Qué es |
|---|---|
| `/inicio` | «¿Qué necesitas?», cómo va lo que has pedido y lo que hay cerca |
| `/explorar/:que`, `/explorar?q=&donde=&cuando=` | Una categoría de gente y el buscador |
| `/market`, `/market?modo=alquiler`, `/market/:id` | El mercado y un anuncio |
| `/eventos`, `/eventos/:id`, `/se-busca` | Bolos abiertos, su ficha y quien busca músico |
| `/feed`, `/reels` | El feed y los vídeos a pantalla completa |
| `/artist/:slug`, `/profile/:id` | La ficha de alguien, con su carta. `?pedir=1` abre el pedido |
| `/publicar`, `/market/create` | Publicar. `?editar=<id>` lo cambia |
| `/messages`, `/messages?ver=avisos` | Las conversaciones y el trato, y lo que te ha pasado |
| `/mis-bolos`, `/mis-bolos/:id` | Tus bolos: los del Cancionero, los cerrados aquí y los que organizas |
| `/profile`, `/panel/*` | Lo tuyo: ficha, calendario, ajustes |
| `/mapa`, `/rodrigo` | Músicos cerca y el ayudante |

Mirar es público. Publicar, los mensajes, el mapa y lo tuyo piden cuenta y luego te devuelven a donde ibas. Las direcciones de antes (`/explorar/bandas`, `/discover`, `/artistas`, `/sonido`, `/muro`, `/market?category=…`) llevan a su sitio nuevo.

## Piezas: lo que hace que todo se parezca

- **Botones, títulos y campos:** `src/components/ui/estilos.ts`. Si algo se ve distinto en dos pantallas es que no lo ha cogido de ahí.
  - Nombre de la pantalla a 30 px (36 en PC), nombre de bloque a 22 (26), peso 800.
  - Botones en píldora de 52 px; los pequeños, de 44.
  - El amarillo es para la acción principal de la pantalla. Una, no dos.
- **Formularios:** `ui/campos.tsx`. **Hojas que suben desde abajo:** `components/cancionero/Hoja.tsx` (la misma en toda la app; se cierran igual en todas partes y dejan sitio al teclado).
- **Listas:** `components/tarjetas/*` (tiras, rejillas, filtros, vacíos). Fotos de radio 18, mercado y gente cuadradas, bolos 4:3, vídeos 9:16, feed 4:5.
- **Fichas:** `components/ficha/*`, las mismas para una persona, un anuncio y un bolo.
- **Colores:** solo los tokens de `src/index.css`, con su pareja clara y oscura. Los pastel, para fondos de objetos y avisos.
- **Lo de muestra** (`lib/ejemplo.ts`): lo que lleva `seed` sale con la etiqueta «Ejemplo», detrás de la gente de verdad, y no se le puede pedir nada. En su ficha, el botón es «Publicar lo que buscas» (`aPublicar`, en `config/faltas.ts`). Rodrigo no lo recomienda.
- **Muñecos y objetos de plastilina:** `public/images/figuras`, `3d`, `categorias`, `perfil`, `cancionero`. `src/lib/figuras.ts` da a cada persona sin foto siempre la misma. En modo oscuro llevan un contorno suave para que no se pierdan.
- **Palabras:** «Publicar», «Quitar», «Filtros», «Editar». Nunca muro, tablón, pared, pase, ruta ni escenario.
- **Textos con nombres:** `segun(nombre, uno, varios)` en `lib/texto.ts` («Los de Prueba te han escrito»); `enCorto` recorta el nombre largo; `conPuntos` escribe 1.200.

## Pedir, apuntarse y cerrar el trato

- **Pedir** (`components/ficha/Carta.tsx`, `components/escenario/HojaPreguntar.tsx`): eliges de la carta, el día y el sitio, y sale un mensaje con todo.
- **La conversación** (`lib/trato.ts`, `services/chatService.ts`):
  - `sobre` dice de qué se habla (el bolo, el anuncio o la fecha), con `de` y `desde`;
  - el trato se va rellenando con lo que se escribe («el sábado a las nueve», «600 €») y queda cerrado cuando los dos dicen que sí;
  - `enMarcha` es lo que enseña el inicio, con la furgoneta que avanza;
  - lo que dijo quien se apunta a un bolo sale en la conversación (`conApuntado`) sin guardarse dos veces.
- **Teléfonos y redes:** se tapan hasta que hay trato (`lib/fuga.ts`), también en el primer mensaje.
- **No hay pagos.** Se habla y se acuerda; nada de cobrar dentro todavía (`DECISIONES-COBRO.md`).

## Enterarse

Correo, notificaciones y la lista de «Avisos»: qué avisa, cuándo y cómo se prueba, en `docs/AVISOS.md`. El sobre de arriba suma los mensajes sin leer y los avisos nuevos (`usePorVer`). Hasta dónde ha leído cada uno se apunta en la conversación (`useLeido`), pero al otro no se le enseña.

## Subir al feed

`lib/subida.ts`: la hoja se cierra y la subida sigue aunque cambies de pantalla. Sin cobertura espera y sigue sola. Las fotos se achican antes. Mientras hay algo a medias (una subida, un texto sin enviar), la app no se recarga sola con la versión nueva (`aMedias` en `lib/directo.ts`).

## Sin cobertura

- El service worker guarda la app **entera o nada**: si se corta la red mientras baja una versión nueva, sigue la de antes. Antes podía quedarse a medias y el Cancionero no abría.
- La web y la app son dos documentos (`index.html` y `app.html` en lo publicado). La app instalada abre siempre `/app`.

## La web

- Portada y seis páginas: `/contratar`, `/musicos`, `/salas`, `/tecnicos`, `/preguntas`, `/historia`. Tabla en `src/config/web.ts`; páginas en `src/pages/web`, piezas en `src/components/web`, estilos en `src/web.css` y `src/mundo.css`.
- Se escriben al publicar (`scripts/web/plugin.ts`): se leen sin JavaScript y salen en los buscadores.
- La portada es la furgoneta que va parando en lo que el directo necesita, y debajo va la cinta con todo lo que hay.
- Cuenta solo lo que es verdad hoy: gratis, sin comisión, hablas directo. Sin cifras, reseñas ni testimonios inventados, y lo que es de ejemplo lo dice.
- **Si cambia el diseño de la app**, `scripts/web/pantallas.ts` vuelve a hacer las capturas que enseña la web. **Si cambia una portada**, `scripts/web/compartir.ts` rehace la imagen que sale en WhatsApp.
- **Enlaces de una ficha en WhatsApp:** `api/enlace.ts` contesta a los robots de las redes con la foto y el nombre (`vercel.json` decide a quién).

## Que abra pronto y se lea con la letra grande

- **Imágenes a su medida:** `src/lib/ligera.ts`. Un iPhone pide siempre la imagen más grande de la lista, así que aquí se le da la suya (`-m`, `figuras/m`). Una figura nueva necesita su copia pequeña.
- **Mientras llega la app** se ve el logo (`#arranque` en `index.html`, lo quita `components/layout/YaEsta.tsx`). Una pantalla que aún no tiene nada que enseñar lleva `data-espera`.
- **Cada dirección pide antes su trozo de código:** tabla `ENTRADAS` en `scripts/web/plugin.ts`. Si cambia el fichero de una página principal, cambia también ahí.
- **Letra grande del móvil:** la web mide cuánto la ha agrandado la persona (`--letra`, al principio de `web.html`) y los titulares gigantes lo descuentan para seguir cabiendo.

## Probar y publicar

```bash
npm test                  # todas, en unos segundos (npm test trato frase: solo esas)
npm run lint
npm run build
```

- **Con datos de mentira:** `npx --yes firebase-tools@14 emulators:start --only auth,firestore` (las de después piden Java 25) y, en otra terminal, `VITE_EMULADORES=1 npm run dev`. Con los avisos funcionando, `node scripts/avisos/en-local.mjs`. Para subir fotos, el emulador de storage en otro puerto con `VITE_EMULADOR_STORAGE`.
- **Una rama** tiene su propio enlace en Vercel, con los datos de verdad. Allí no se puede entrar con Google; con correo, sí.
- **`main` es musikeeo.com.** Víctor lo ve antes en un enlace y dice que sí.
- Los fallos de una pantalla los recoge `components/layout/ErrorBoundary.tsx` (en `main.tsx` y dentro del marco de la app) y llegan a Sentry.

## Trampas en las que ya hemos caído

- `cn()` se come el `leading-*` si va antes de un `text-[..px]`.
- Nada de `(?<=…)` en expresiones regulares, `AbortSignal.timeout` ni `URLSearchParams.size`: rompen en iPhones que aún se usan.
- En lo publicado, los CSS de cada pieza pueden cargarse en otro orden que en desarrollo. Para corregir una regla de otro fichero hace falta un selector más concreto (`.titular.busco-frase`), no solo ir después.
- Al quitar un paquete de `package.json`, quitarlo también de `manualChunks` en `vite.config.ts`, o Vercel no compila.
- Lo que importan las funciones de `api/` de `src/` lleva `.js` al final y no puede importar nada más.
- Para saber si hay un «atrás», `hayAntes()` (`lib/historial.ts`), no `location.key`: después de un `replace` ya no es `default` y «Volver» se quedaba muerto.
- Dos enlaces de prueba con el mismo dominio pueden abrir lo mismo por lo que guarda el móvil: para enseñar algo, el enlace de ese despliegue, no el de la rama.

## Lo que queda

- El contenido de demostración sigue en producción, con su etiqueta, y no hay bolos abiertos ni publicaciones de verdad.
- No se puede seguir a nadie, y a quien escribe no se le dice si le han leído.
- Al cerrar un trato, el bolo entra en «Mis bolos» con un botón, no solo.
- El vídeo promocional en código, cuando él diga.
