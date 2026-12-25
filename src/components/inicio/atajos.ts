// Lo que se puede pedir desde el inicio: las burbujas del móvil y la fila del ordenador.
export interface Atajo { id: string; nombre: string; a: string; objeto: string }

const BANDAS: Atajo = { id: 'bandas', nombre: 'Bandas', a: '/explorar/banda', objeto: '/images/3d/banda.webp' };
const BOLOS: Atajo = { id: 'bolos', nombre: 'Bolos', a: '/eventos', objeto: '/images/3d/bolos.webp' };
const MUSICOS: Atajo = { id: 'musicos', nombre: 'Músicos', a: '/explorar/musico', objeto: '/images/figuras/m/saxofonista.webp' };
const DJ: Atajo = { id: 'dj', nombre: 'DJ', a: '/explorar/dj', objeto: '/images/3d/dj.webp' };
const SONIDO: Atajo = { id: 'sonido', nombre: 'Sonido', a: '/explorar/tecnico', objeto: '/images/3d/altavoz.webp' };
const EQUIPO: Atajo = { id: 'equipo', nombre: 'Equipo', a: '/market', objeto: '/images/3d/guitarra.webp' };
const LOCALES: Atajo = { id: 'locales', nombre: 'Locales', a: '/explorar/sala', objeto: '/images/3d/escenario.webp' };
const ESTUDIOS: Atajo = { id: 'estudios', nombre: 'Estudios', a: '/explorar/estudio', objeto: '/images/figuras/m/micro.webp' };
/** Se lo cuentas a Rodrigo con tus palabras y te busca opciones */
const LO_QUE_SEA: Atajo = { id: 'lo-que-sea', nombre: 'Lo que sea', a: '/rodrigo', objeto: '/images/3d/microfono.webp' };

/** Quien toca o monta busca bolos; quien organiza (o entra sin cuenta), a quién llamar. La primera va en grande */
export const burbujasDe = (modo?: string): Atajo[] => modo === 'musician' || modo === 'provider'
    ? [BOLOS, MUSICOS, BANDAS, SONIDO, EQUIPO, LOCALES, LO_QUE_SEA]
    : [BANDAS, MUSICOS, DJ, SONIDO, EQUIPO, LOCALES, LO_QUE_SEA];

export const FILA: Atajo[] = [BANDAS, MUSICOS, DJ, SONIDO, BOLOS, EQUIPO, LOCALES, ESTUDIOS, LO_QUE_SEA];
