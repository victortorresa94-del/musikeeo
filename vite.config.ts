import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { rutasWeb, web } from './scripts/web/plugin.ts'

// La clave de CARTO (fondo del mapa de musikeers) está en Vercel como CARTO_API_KEY: Vite solo
// pasa al navegador las VITE_*, así que se copia antes de que las lea. Es una clave pública de basemaps
if (!process.env.VITE_CARTO_KEY && process.env.CARTO_API_KEY) process.env.VITE_CARTO_KEY = process.env.CARTO_API_KEY

// La app tiene que abrir sin cobertura (el cancionero se usa en el bolo): al publicar, el
// service worker recibe la lista de todo el código y las fuentes para guardarlo al instalarse,
// y una versión nueva para que el móvil lo renueve en cada publicación.
function precacheServiceWorker(): Plugin {
  let outDir = 'dist'
  let deLaApp = new Set<string>()
  return {
    name: 'musikeeo-precache-sw',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir },
    // Solo lo que usa la app (index.html y lo que se carga desde ella): la web pública y su 3D no
    // hacen falta en el bolo
    generateBundle(_, trozos) {
      deLaApp = new Set()
      const visita = (f: string) => {
        const t = trozos[f]
        if (!t || deLaApp.has(f)) return
        deLaApp.add(f)
        if (t.type !== 'chunk') return
        t.viteMetadata?.importedCss.forEach(c => deLaApp.add(c))
        for (const g of [...t.imports, ...t.dynamicImports]) visita(g)
      }
      for (const t of Object.values(trozos)) if (t.type === 'chunk' && t.isEntry && t.facadeModuleId?.endsWith('/index.html')) visita(t.fileName)
    },
    closeBundle() {
      const sw = join(outDir, 'service-worker.js')
      if (!existsSync(sw)) return
      const lista = (dir: string, re: RegExp) => existsSync(join(outDir, dir)) ? readdirSync(join(outDir, dir)).filter(f => re.test(f)).map(f => `/${dir}/${f}`) : []
      // Los lectores de Word y PDF (~250 kB) solo hacen falta al importar: se guardan cuando se usan.
      // El mapa (Leaflet, ~45 kB) tampoco: sin red no hay teselas ni musikeers que enseñar
      const assets = lista('assets', /\.(js|css|woff2)$/)
        .filter(f => !/\/(lectorWord|pdf|Mapa)[-.]/.test(f) && (deLaApp.has(f.slice(1)) || f.includes('worker')))
      const fuentes = lista('fonts', /^(?!anton).*\.woff2$/)   // Anton es la letra de los carteles de la web
      // Los objetos 3D y logos del Cancionero: sin ellos, en el bolo sin cobertura salían rotos
      const iconos = [...lista('images/cancionero', /\.(webp|png|svg)$/), ...lista('images/marcas', /\.(webp|png|svg)$/),
        '/images/categorias/momento-boda-3d.webp', '/images/categorias/momento-banda-sala-3d.webp'].filter(f => existsSync(join(outDir, f)))
      const version = Date.now().toString(36)
      writeFileSync(sw, readFileSync(sw, 'utf8')
        .replace('[/*PRECACHE*/]', JSON.stringify([...assets, ...fuentes, ...iconos]))
        .replace('[/*WEB*/]', JSON.stringify(rutasWeb))
        .replace('"/*VERSION*/dev"', JSON.stringify(version)))
    },
  }
}

export default defineConfig({
  plugins: [react(), web(), precacheServiceWorker()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/storage'],
          'vendor-ui': ['framer-motion', 'lucide-react', 'sonner'],
          'vendor-utils': ['zustand', 'zod', 'react-hook-form', '@hookform/resolvers', 'date-fns'],
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
})
