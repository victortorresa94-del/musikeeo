import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { ErrorBoundary } from './components/layout/ErrorBoundary.tsx'
import { initSentry } from './lib/sentry'
import { volverSiHaceFalta } from './lib/directo'

initSentry();
// Si el iPhone cerró la app en mitad del bolo, al abrirla se vuelve a la misma canción
volverSiHaceFalta();
// Se apunta que esta es la app instalada: con mala cobertura, el service worker no espera a la red
// aunque el icono arranque en «/», que es la dirección de la web (public/service-worker.js)
if (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone)
  void window.caches?.open('musikeeo-meta').then(m => m.put('/instalada', new Response('1'))).catch(() => { /* sin sitio: espera a la red */ });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)
