# Musikeeo

La app de la música en directo: pides una banda, un músico, un técnico o una sala, compras, vendes y alquilas equipo, y ves tocar a la gente. Gratis y sin comisión.

**Conecta. Crea. Suena.** · [musikeeo.com](https://musikeeo.com)

## Qué hay

- **La web** (`/`, `/contratar`, `/musicos`, `/salas`, `/tecnicos`, `/preguntas`, `/historia`): se escribe al publicar y se lee sin JavaScript.
- **La app** (`/app`): inicio para pedir, mercado, bolos, feed, mensajes, tus bolos y tu ficha. Se instala en el móvil.
- **El Cancionero** (`/cancionero`): tus canciones y repertorios para tocar en directo, también sin cobertura.
- **Rodrigo** (`/rodrigo`): el ayudante que busca y prepara borradores. Nada se publica sin que tú lo mandes.

## Empezar

```bash
npm install
npm run dev              # http://localhost:5173
npm test                 # todas las pruebas, en unos segundos
npm run lint
npm run build
```

**Ojo:** así, la app usa los datos de verdad de musikeeo.com. Para probar cosas, con datos de mentira:

```bash
npx --yes firebase-tools@14 emulators:start --only auth,firestore
VITE_EMULADORES=1 npm run dev
```

Lo que llega a `main` se publica solo en musikeeo.com. Cada rama tiene su enlace de prueba en Vercel.

## Con qué está hecho

React 19, Vite, TypeScript y Tailwind. Firebase para las cuentas, los datos y los archivos. Funciones de Vercel en `api/`, donde viven las claves que no pueden salir del servidor. Las variables que se pueden poner están en `.env.example`.

## Dónde está cada cosa

| | |
|---|---|
| [`docs/APP-Y-WEB.md`](docs/APP-Y-WEB.md) | Cómo son la app y la web, sus piezas comunes y cómo se prueban. Léelo antes de tocar una pantalla |
| [`docs/PETICIONES-CANCIONERO.md`](docs/PETICIONES-CANCIONERO.md) | Lo que se ha pedido del Cancionero y en qué punto está |
| [`docs/AGENTES.md`](docs/AGENTES.md) | Los agentes que prueban la app, siempre fuera de producción |
| [`CLAUDE.md`](CLAUDE.md) | Las normas del proyecto y el diario de lo hecho |

El código y los comentarios están en castellano.
