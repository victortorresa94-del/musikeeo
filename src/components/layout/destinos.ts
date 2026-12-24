// La navegación de la app, en UNA tabla: la leen el menú de arriba (ordenador), la pastilla de
// abajo (móvil) y el buscador. Cuatro sitios y se acabó (dic-2026): tus fechas, el muro donde se
// encuentra y se cuelga todo, tus canciones y tus mensajes.
import type { NombreIcono } from './iconos';

export interface Destino {
    id: string;
    nombre: string;
    a: string;
    icono: NombreIcono;
    /** Las pantallas que cuentan como «estar aquí» */
    casa: RegExp;
}

export const RUTA: Destino = { id: 'ruta', nombre: 'Ruta', a: '/ruta', icono: 'ruta', casa: /^\/ruta/ };
export const MURO: Destino = { id: 'muro', nombre: 'Muro', a: '/muro', icono: 'muro', casa: /^\/(muro|reels|eventos|market|artist\/|profile\/.|mapa|publicar)/ };
export const CANCIONES: Destino = { id: 'canciones', nombre: 'Canciones', a: '/cancionero', icono: 'cancionero', casa: /^\/cancionero/ };
export const MENSAJES: Destino = { id: 'mensajes', nombre: 'Mensajes', a: '/messages', icono: 'mensajes', casa: /^\/messages/ };

/** Los mensajes, solo con cuenta */
export const DESTINOS = [RUTA, MURO, CANCIONES, MENSAJES];
export const destinosDe = (conCuenta: boolean) => conCuenta ? DESTINOS : DESTINOS.filter(d => d !== MENSAJES);

/** A dónde se vuelve cuando no hay otro sitio: tus fechas */
export const INICIO = RUTA.a;

export const enMiCuenta = (pathname: string) => /^\/(panel|profile\/?$)/.test(pathname);

/** Lo que se puede colgar: el botón «Colgar algo» del ordenador y el + del móvil */
export interface Colgable { id: string; titulo: string; bajada: string; a: string; objeto: string; fondo: string }
export const COLGABLES: Colgable[] = [
    { id: 'bolo', titulo: 'Un bolo', bajada: 'Buscas banda, DJ o técnico para una fecha', a: '/publicar', objeto: '/images/3d/calendario.webp', fondo: 'bg-pastel-mantequilla' },
    { id: 'grupo', titulo: 'Se busca', bajada: 'Un bajista para tu grupo, un estudio, una correa para hoy', a: '/publicar?para=grupo', objeto: '/images/figuras/bajista.webp', fondo: 'bg-pastel-lavanda' },
    { id: 'video', titulo: 'Un vídeo o una foto', bajada: 'Para que te vean tocar', a: '/muro?subir=1', objeto: '/images/3d/microfono.webp', fondo: 'bg-pastel-cielo' },
    { id: 'equipo', titulo: 'Equipo', bajada: 'Lo vendes, lo alquilas o lo prestas', a: '/market/create', objeto: '/images/3d/altavoz.webp', fondo: 'bg-pastel-menta' },
    { id: 'fecha', titulo: 'Una fecha tuya', bajada: 'Va a tu ruta y solo la ves tú', a: '/ruta?nueva=1', objeto: '/images/mundo/furgo-mini.webp', fondo: 'bg-pastel-melocoton' },
];
