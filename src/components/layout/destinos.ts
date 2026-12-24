// La navegación de la app, en UNA tabla: la leen el menú de arriba (ordenador), la barra de
// abajo (móvil) y el buscador.
import type { NombreIcono } from './iconos';

export interface Destino {
    id: string;
    nombre: string;
    a: string;
    icono: NombreIcono;
    /** Las pantallas que cuentan como «estar aquí» */
    casa: RegExp;
}

export const FEED: Destino = { id: 'feed', nombre: 'Feed', a: '/feed', icono: 'feed', casa: /^\/(feed|reels)/ };
export const EXPLORAR: Destino = { id: 'explorar', nombre: 'Explorar', a: '/explorar', icono: 'explorar', casa: /^\/(explorar|artist\/|profile\/|market|mapa|rodrigo)/ };
export const BOLOS: Destino = { id: 'bolos', nombre: 'Bolos', a: '/eventos', icono: 'bolos', casa: /^\/(eventos|publicar)/ };
export const CANCIONERO: Destino = { id: 'cancionero', nombre: 'Cancionero', a: '/cancionero', icono: 'cancionero', casa: /^\/cancionero/ };
export const MENSAJES: Destino = { id: 'mensajes', nombre: 'Mensajes', a: '/messages', icono: 'mensajes', casa: /^\/messages/ };

/** El menú de arriba. Los mensajes, solo con cuenta */
export const DESTINOS_ARRIBA = [FEED, EXPLORAR, BOLOS, CANCIONERO, MENSAJES];

export const enMiCuenta = (pathname: string) => /^\/(panel|profile\/?$)/.test(pathname);

/** Lo que se puede publicar: el botón «Publicar» del ordenador y el + del móvil */
export interface Publicable { id: string; titulo: string; bajada: string; a: string; objeto: string; fondo: string }
export const PUBLICABLES: Publicable[] = [
    { id: 'bolo', titulo: 'Un bolo', bajada: 'Buscas banda, DJ o técnico para una fecha', a: '/publicar', objeto: '/images/3d/calendario.webp', fondo: 'bg-pastel-mantequilla' },
    { id: 'video', titulo: 'Un vídeo o una foto', bajada: 'Sale en el feed, para que te vean tocar', a: '/feed?subir=1', objeto: '/images/3d/microfono.webp', fondo: 'bg-pastel-cielo' },
    { id: 'equipo', titulo: 'Equipo', bajada: 'Lo vendes, lo alquilas o lo prestas', a: '/market/create', objeto: '/images/3d/altavoz.webp', fondo: 'bg-pastel-menta' },
];
