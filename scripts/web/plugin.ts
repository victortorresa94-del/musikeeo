import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import react from '@vitejs/plugin-react'
import { build, type Plugin } from 'vite'
import { DOMINIO, PAGINAS_WEB, RUTAS_APP_PUBLICAS, RUTAS_WEB, paginaWeb, type PaginaWeb } from '../../src/config/web.ts'

// La web pública (portada y páginas por perfil) va aparte de la app: su propia entrada (web.html →
// src/web.tsx), sin Firebase ni router, y cada página con su HTML ya escrito. Así se pinta al
// momento, Google y WhatsApp leen el título y el texto de cada una, y sin JavaScript se sigue leyendo.
//
// Al publicar quedan: index.html (la portada), <ruta>/index.html (las demás) y app.html (la app, que
// es a donde manda vercel.json todo lo que no sea un fichero).

const escapa = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function cabeza(p: PaginaWeb, extra = ''): string {
  const url = `${DOMINIO}${p.ruta}`
  const imagen = `${DOMINIO}/images/web/og${p.ruta === '/' ? '' : p.ruta.replace('/', '-')}.jpg`
  return [
    `<title>${escapa(p.titulo)}</title>`,
    `<meta name="description" content="${escapa(p.descripcion)}" />`,
    `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Musikeeo" />',
    '<meta property="og:locale" content="es_ES" />',
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${escapa(p.titulo)}" />`,
    `<meta property="og:description" content="${escapa(p.descripcion)}" />`,
    `<meta property="og:image" content="${imagen}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    extra,
  ].filter(Boolean).join('\n  ')
}

const sitemap = () => {
  const fecha = new Date().toISOString().slice(0, 10)
  const url = (ruta: string, prioridad: string) => `  <url><loc>${DOMINIO}${ruta}</loc><lastmod>${fecha}</lastmod><priority>${prioridad}</priority></url>`
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
    ...PAGINAS_WEB.map(p => url(p.ruta, p.ruta === '/' ? '1.0' : '0.9')),
    ...RUTAS_APP_PUBLICAS.map(r => url(r, /aviso|privacidad|cookies|terminos/.test(r) ? '0.2' : '0.7')),
  ].join('\n')}\n</urlset>\n`
}

/** Lo que exporta src/web-servidor.tsx */
interface Servidor { pintar: (ruta: string) => { html: string; cabeza: string } }

/** Las pantallas por las que más se entra a la app. Su código se pide en cuanto llega el HTML, a la vez que
    el de la app: si no, hasta que no ha llegado y arrancado todo lo demás no se sabe ni cuál hace falta */
const ENTRADAS: Record<string, string> = {
  '/app': 'inicio/Inicio', '/inicio': 'inicio/Inicio', '/market': 'mercado/Mercado', '/market/*': 'ficha/Anuncio', '/eventos': 'mercado/Bolos', '/eventos/*': 'ficha/Bolo',
  '/explorar/*': 'explorar/Categoria', '/artist/*': 'ficha/Persona', '/profile/*': 'ficha/Persona', '/feed': 'feed/Feed', '/cancionero': 'cancionero/Cancionero',
}
const pideYa = (deRuta: Record<string, string[]>) => `<script>
    (function (m) {
      var r = location.pathname.replace(/(.)\\/+$/, '$1');
      (m[r] || m[r.replace(/[^/]+$/, '*')] || []).forEach(function (f) {
        var e = document.createElement('link');
        e.rel = 'modulepreload'; e.crossOrigin = ''; e.href = '/' + f;
        document.head.appendChild(e);
      });
    })(${JSON.stringify(deRuta)});
  </script>`

export function web(): Plugin {
  let raiz = process.cwd()
  let salida = 'dist'
  let modo = 'production'
  /** Por fichero de página: su trozo de código y los que arrastra, para pedirlos ya en el HTML, y su
      hoja de estilos, para que el texto escrito no salga ni un momento sin vestir */
  const piezas = new Map<string, { codigo: string[]; estilos: string[] }>()
  const pantallas = new Map<string, string[]>()

  return {
    name: 'musikeeo-web',
    config: () => ({ build: { rollupOptions: { input: { app: 'index.html', web: 'web.html' } } } }),
    configResolved(c) { raiz = c.root; salida = resolve(c.root, c.build.outDir); modo = c.mode },

    // npm run dev: las rutas de la web, con su HTML; todo lo demás es la app
    configureServer(servidor) {
      servidor.middlewares.use(async (req, res, sigue) => {
        const ruta = (req.originalUrl || '/').split(/[?#]/)[0]
        const pagina = req.method === 'GET' && String(req.headers.accept || '').includes('text/html') ? paginaWeb(ruta) : undefined
        if (!pagina) return sigue()
        try {
          const plantilla = readFileSync(join(raiz, 'web.html'), 'utf8').replace('<!--cabeza-->', () => cabeza(pagina))
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(await servidor.transformIndexHtml(req.originalUrl || '/', plantilla))
        } catch (e) { sigue(e) }
      })
    },

    // npm run preview: reparte como Vercel (primero los ficheros; lo demás, la app)
    configurePreviewServer(servidor) {
      servidor.middlewares.use((req, _res, sigue) => {
        const [ruta, busqueda] = (req.url || '/').split('?')
        const quiere = String(req.headers.accept || '').includes('text/html') && !/\.\w+$/.test(ruta)
        if (quiere) {
          const pagina = paginaWeb(ruta)
          req.url = (pagina ? (pagina.ruta === '/' ? '/index.html' : `${pagina.ruta}/index.html`) : '/app.html') + (busqueda ? `?${busqueda}` : '')
        }
        sigue()
      })
    },

    generateBundle(_, trozos) {
      for (const t of Object.values(trozos)) {
        if (t.type !== 'chunk' || !t.facadeModuleId) continue
        const pantalla = /\/src\/pages\/(\w+\/\w+)\.tsx$/.exec(t.facadeModuleId.split('?')[0])?.[1]
        if (pantalla) {
          const todos = new Set<string>()
          const suma = (f: string) => { const x = trozos[f]; if (x?.type === 'chunk' && !todos.has(f)) { todos.add(f); x.imports.forEach(suma) } }
          suma(t.fileName)
          pantallas.set(pantalla, [...todos])
        }
        const fichero = /^web\/(\w+)$/.exec(pantalla ?? '')?.[1]
        if (!fichero) continue
        const suyos = [t, ...t.imports.map(i => trozos[i])].filter(x => x?.type === 'chunk')
        piezas.set(fichero, {
          codigo: suyos.map(x => x.fileName),
          estilos: [...new Set(suyos.flatMap(x => [...(x.viteMetadata?.importedCss ?? [])]))],
        })
      }
    },

    closeBundle: {
      sequential: true,
      order: 'post',
      async handler() {
        const plantillaWeb = join(salida, 'web.html')
        if (!existsSync(plantillaWeb)) return
        const plantilla = readFileSync(plantillaWeb, 'utf8')
        const app = readFileSync(join(salida, 'index.html'), 'utf8')
        const deRuta = Object.fromEntries(Object.entries(ENTRADAS).map(([ruta, f]) => [ruta, (pantallas.get(f) ?? []).filter(x => !app.includes(x))]))
        writeFileSync(join(salida, 'app.html'), app.replace('</head>', () => `  ${pideYa(deRuta)}\n</head>`))
        rmSync(join(salida, 'index.html'))
        rmSync(plantillaWeb)

        // El contenido de cada página, pintado aquí. Si algo falla no se cae el despliegue: las
        // páginas salen igual y las pinta el navegador (se pierde lo de Google y se avisa)
        let servidor: Servidor | null = null
        const aparte = mkdtempSync(join(tmpdir(), 'musikeeo-web-'))
        try {
          await build({
            root: raiz, configFile: false, mode: modo, logLevel: 'error', plugins: [react()],
            build: { ssr: 'src/web-servidor.tsx', outDir: aparte, emptyOutDir: true, copyPublicDir: false },
            ssr: { noExternal: true },
          })
          servidor = await import(pathToFileURL(join(aparte, 'web-servidor.js')).href) as Servidor
        } catch (e) {
          console.error('\n⚠️  La web sale sin su HTML escrito (la pinta el navegador):', e)
        }

        for (const p of PAGINAS_WEB) {
          let hecho = { html: '', cabeza: '' }
          try { if (servidor) hecho = servidor.pintar(p.ruta) } catch (e) { console.error(`\n⚠️  ${p.ruta} sale sin su HTML escrito:`, e) }
          const { codigo = [], estilos = [] } = piezas.get(p.fichero) ?? {}
          const pide = [
            ...estilos.filter(f => !plantilla.includes(f)).map(f => `<link rel="stylesheet" crossorigin href="/${f}" />`),
            ...codigo.filter(f => !plantilla.includes(f)).map(f => `<link rel="modulepreload" crossorigin href="/${f}" />`),
          ].join('\n  ')
          const html = plantilla
            .replace('<!--cabeza-->', () => cabeza(p, [hecho.cabeza, pide].filter(Boolean).join('\n  ')))
            .replace('<!--contenido-->', () => hecho.html)
          const destino = p.ruta === '/' ? join(salida, 'index.html') : join(salida, p.ruta.slice(1), 'index.html')
          mkdirSync(dirname(destino), { recursive: true })
          writeFileSync(destino, html)
        }
        rmSync(aparte, { recursive: true, force: true })
        writeFileSync(join(salida, 'sitemap.xml'), sitemap())
        console.log(`✓ web: ${PAGINAS_WEB.length} páginas escritas${servidor ? '' : ' (sin contenido)'}`)
      },
    },
  }
}

/** Para el service worker: estas rutas no son la app y no se guardan como si lo fueran */
export const rutasWeb = RUTAS_WEB
