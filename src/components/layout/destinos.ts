// La navegación de la app, en UNA tabla: la leen el menú de arriba (ordenador), la barra de abajo
// (móvil) y el buscador. Dic-2026: Musikeeo es pedir (Inicio), comprar y encontrar (Mercado y
// Bolos), mirar (Feed) y lo tuyo.
import type { NombreIcono } from './iconos';

export interface Destino {
    id: string;
    nombre: string;
    a: string;
    icono: NombreIcono;
    /** Las pantallas que cuentan como «estar aquí» */
    casa: RegExp;
}

const INICIO_: Destino = { id: 'inicio', nombre: 'Inicio', a: '/inicio', icono: 'inicio', casa: /^\/(inicio|explorar|artist\/|profile\/.|mapa|rodrigo)/ };
const MERCADO: Destino = { id: 'mercado', nombre: 'Mercado', a: '/market', icono: 'mercado', casa: /^\/(market|se-busca)/ };
const BOLOS: Destino = { id: 'bolos', nombre: 'Bolos', a: '/eventos', icono: 'bolos', casa: /^\/(eventos|mis-bolos)/ };
const FEED: Destino = { id: 'feed', nombre: 'Feed', a: '/feed', icono: 'feed', casa: /^\/(feed|reels)/ };
const CANCIONES: Destino = { id: 'canciones', nombre: 'Canciones', a: '/cancionero', icono: 'cancionero', casa: /^\/cancionero/ };
const TU: Destino = { id: 'tu', nombre: 'Tú', a: '/profile', icono: 'perfil', casa: /^\/(profile\/?$|panel|cancionero|mis-bolos|messages)/ };

/** El menú de arriba, en el ordenador. Los mensajes y tu cara van a la derecha */
export const DESTINOS = [INICIO_, MERCADO, BOLOS, FEED, CANCIONES];
/** La barra del móvil: dos a cada lado del + . Los bolos van dentro del Mercado; las canciones, en «Tú» */
export const PESTANAS = [INICIO_, { ...MERCADO, casa: /^\/(market|se-busca|eventos)/ }, FEED, TU];

/** A dónde se vuelve cuando no hay otro sitio */
export const INICIO = INICIO_.a;

export const enMiCuenta = (pathname: string) => /^\/(panel|profile\/?$)/.test(pathname);

/** Lo que se puede publicar: el botón «Publicar» del ordenador y el + del móvil */
export interface Publicable { id: string; titulo: string; bajada: string; a: string; objeto: string; fondo: string }
export const PUBLICABLES: Publicable[] = [
    { id: 'bolo', titulo: 'Un bolo', bajada: 'Buscas banda, DJ o técnico para una fecha', a: '/publicar', objeto: '/images/3d/bolos.webp', fondo: 'bg-pastel-mantequilla' },
    { id: 'grupo', titulo: 'Se busca', bajada: 'Un bajista para tu grupo, un estudio, una correa para hoy', a: '/publicar?para=grupo', objeto: '/images/figuras/m/bajista.webp', fondo: 'bg-pastel-lavanda' },
    { id: 'equipo', titulo: 'Equipo', bajada: 'Lo vendes, lo alquilas o lo prestas', a: '/market/create', objeto: '/images/3d/etiqueta.webp', fondo: 'bg-pastel-menta' },
    { id: 'video', titulo: 'Un vídeo o una foto', bajada: 'Para que te vean tocar', a: '/feed?subir=1', objeto: '/images/3d/video.webp', fondo: 'bg-pastel-cielo' },
    { id: 'fecha', titulo: 'Un bolo que ya tienes', bajada: 'Se queda en tus bolos y solo lo ves tú', a: '/mis-bolos?nueva=1', objeto: '/images/3d/calendario.webp', fondo: 'bg-pastel-melocoton' },
];
