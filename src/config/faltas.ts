// Todo lo que le puede faltar a alguien del directo, en UNA tabla: la leen el inicio, las listas, el
// buscador («un bajista el sábado»), el escenario y las direcciones (/explorar/bajista, /market?cat=…).
// Las claves no cambian aunque cambie la palabra.
import type { ListingCategory, ListingType } from '../types';
import type { Papel } from '../types/cancionero';

export type TipoFalta = 'gente' | 'bolo' | 'sala' | 'equipo';

export interface Falta {
    id: string;
    nombre: string;             // «un bajista»: así va en la frase
    varios: string;             // «Bajistas»
    grupo: 'Gente' | 'Bolos y sitios' | 'Equipo';
    tipo: TipoFalta;
    /** El papel en el escenario: de ahí salen las palabras por las que se le encuentra */
    papel?: Papel;
    /** Palabras (etiquetas, estilos o servicios) que lo incluyen */
    palabras?: string[];
    /** Lo que dice un anuncio de equipo */
    mercado?: ListingCategory[];
    anuncio?: ListingType[];
    /** Otras maneras de pedirlo */
    dicho?: string[];
    objeto: string;
}

const figura = (n: string) => `/images/figuras/${n}.webp`;
const cat = (n: string) => `/images/categorias/${n}.webp`;

export const FALTAS: Falta[] = [
    { id: 'banda', nombre: 'una banda', varios: 'Bandas', grupo: 'Gente', tipo: 'gente', palabras: ['banda', 'grupo', 'orquesta', 'cuarteto', 'trio', 'quinteto', 'charanga', 'mariachi'], dicho: ['grupos', 'conjunto', 'musica para la boda', 'musica en directo'], objeto: figura('banda') },
    { id: 'cantante', nombre: 'una voz', varios: 'Voces', grupo: 'Gente', tipo: 'gente', papel: 'voz', dicho: ['cantante', 'cantantes', 'voz', 'voces', 'corista'], objeto: figura('cantante') },
    { id: 'guitarrista', nombre: 'un guitarrista', varios: 'Guitarristas', grupo: 'Gente', tipo: 'gente', papel: 'guitarra', objeto: figura('guitarrista') },
    { id: 'bajista', nombre: 'un bajista', varios: 'Bajistas', grupo: 'Gente', tipo: 'gente', papel: 'bajo', dicho: ['bajo', 'contrabajista'], objeto: figura('bajista') },
    { id: 'baterista', nombre: 'un batería', varios: 'Baterías', grupo: 'Gente', tipo: 'gente', papel: 'bateria', dicho: ['un bateria', 'baterista', 'batera'], objeto: figura('baterista') },
    { id: 'teclista', nombre: 'un teclista', varios: 'Teclistas', grupo: 'Gente', tipo: 'gente', papel: 'teclas', dicho: ['pianista', 'teclas'], objeto: figura('teclista') },
    { id: 'percusionista', nombre: 'un percusionista', varios: 'Percusionistas', grupo: 'Gente', tipo: 'gente', papel: 'percusion', dicho: ['cajon', 'percusion', 'cajonero'], objeto: figura('cajon') },
    { id: 'violinista', nombre: 'un violín', varios: 'Violinistas', grupo: 'Gente', tipo: 'gente', papel: 'violin', dicho: ['violin', 'violinista', 'chelo', 'musica para la ceremonia', 'ceremonia'], objeto: figura('violinista') },
    { id: 'saxofonista', nombre: 'un saxo', varios: 'Saxofonistas', grupo: 'Gente', tipo: 'gente', papel: 'saxo', dicho: ['saxo', 'saxofon', 'saxofonista'], objeto: figura('saxofonista') },
    { id: 'trompetista', nombre: 'una trompeta', varios: 'Trompetistas', grupo: 'Gente', tipo: 'gente', papel: 'trompeta', dicho: ['trompeta', 'trompetista', 'metales'], objeto: figura('trompetista') },
    { id: 'dj', nombre: 'un DJ', varios: 'DJs', grupo: 'Gente', tipo: 'gente', papel: 'dj', dicho: ['pinchadiscos'], objeto: figura('dj') },
    { id: 'tecnico', nombre: 'un técnico', varios: 'Técnicos', grupo: 'Gente', tipo: 'gente', papel: 'sonido', dicho: ['tecnico de sonido', 'sonidista', 'sonido', 'luces', 'tecnico de luces', 'backline'], objeto: figura('tecnico') },
    { id: 'musico', nombre: 'un músico', varios: 'Músicos', grupo: 'Gente', tipo: 'gente', dicho: ['solista', 'musicos', 'gente'], objeto: figura('rumbero') },

    { id: 'bolo', nombre: 'un bolo', varios: 'Bolos', grupo: 'Bolos y sitios', tipo: 'bolo', dicho: ['bolos', 'concierto', 'actuacion', 'trabajo', 'curro', 'fecha', 'boda', 'bodas'], objeto: '/images/3d/calendario.webp' },
    { id: 'sala', nombre: 'una sala', varios: 'Salas', grupo: 'Bolos y sitios', tipo: 'sala', dicho: ['salas', 'local', 'bar', 'sitio donde tocar'], objeto: figura('sala') },
    { id: 'estudio', nombre: 'un estudio', varios: 'Estudios y productores', grupo: 'Bolos y sitios', tipo: 'gente', palabras: ['estudio', 'grabacion', 'productor', 'produccion', 'mezcla', 'mastering'], dicho: ['productor', 'grabar', 'grabacion', 'un disco', 'mezclar'], objeto: figura('micro') },

    { id: 'altavoces', nombre: 'altavoces', varios: 'Altavoces y micros', grupo: 'Equipo', tipo: 'equipo', mercado: ['pa_sonido', 'iluminacion', 'recording'], dicho: ['altavoz', 'pa', 'mesa de mezclas', 'mesa', 'micro', 'micros', 'microfono', 'monitor', 'monitores', 'equipo de sonido', 'ampli', 'amplificador'], objeto: cat('altavoces') },
    { id: 'guitarra', nombre: 'una guitarra', varios: 'Guitarras y bajos', grupo: 'Equipo', tipo: 'equipo', mercado: ['guitarras', 'bajos'], dicho: ['guitarras', 'fender', 'gibson', 'un bajo'], objeto: cat('guitarras') },
    { id: 'teclado', nombre: 'un teclado', varios: 'Teclados', grupo: 'Equipo', tipo: 'equipo', mercado: ['teclados'], dicho: ['piano', 'sinte', 'sintetizador', 'teclados'], objeto: cat('teclados') },
    { id: 'bateria', nombre: 'una batería', varios: 'Baterías y percusión', grupo: 'Equipo', tipo: 'equipo', mercado: ['bateria'], dicho: ['bateria', 'baterias', 'platos', 'caja'], objeto: cat('bateria') },
    { id: 'cuerdas', nombre: 'algo de cuerda', varios: 'Violines y cuerda', grupo: 'Equipo', tipo: 'equipo', mercado: ['cuerdas'], dicho: ['violines', 'cuerdas'], objeto: cat('cuerdas') },
    { id: 'viento', nombre: 'algo de viento', varios: 'Vientos', grupo: 'Equipo', tipo: 'equipo', mercado: ['viento'], dicho: ['vientos', 'clarinete', 'flauta'], objeto: figura('saxofonista') },
    { id: 'cables', nombre: 'cables y pedales', varios: 'Cables, pedales y accesorios', grupo: 'Equipo', tipo: 'equipo', mercado: ['accesorios', 'partituras', 'otros'], dicho: ['accesorios', 'pedal', 'pedales', 'atril', 'funda', 'soporte', 'partituras'], objeto: figura('cable') },
    { id: 'alquiler', nombre: 'algo de alquiler', varios: 'En alquiler', grupo: 'Equipo', tipo: 'equipo', anuncio: ['alquiler', 'prestamo'], dicho: ['alquilar', 'alquiler', 'prestado', 'un cable', 'cable', 'una correa', 'correa'], objeto: cat('alquiler') },
    { id: 'equipo', nombre: 'equipo', varios: 'Equipo', grupo: 'Equipo', tipo: 'equipo', dicho: ['segunda mano', 'instrumento', 'instrumentos', 'mercado'], objeto: cat('segunda-mano') },
];

export const faltaDe = (id?: string | null): Falta | undefined => FALTAS.find(f => f.id === id);
export const faltaDePapel = (papel: Papel): Falta => FALTAS.find(f => f.papel === papel) ?? FALTAS[0];

/** Una dirección con lo que lleve detrás. (`p.size` no está en los iPhone de antes de iOS 17) */
export const conFiltros = (ruta: string, p: URLSearchParams): string => { const t = String(p); return t ? `${ruta}?${t}` : ruta; };

/** La pantalla donde está eso: la gente, las salas y los estudios en /explorar/bajista, los bolos en
 *  /eventos, el equipo en /market y, si no se sabe qué, el buscador (/explorar?q=…) */
export function aDonde(f: { falta?: string; cuando?: string; donde?: string; q?: string }): string {
    const p = new URLSearchParams(), que = faltaDe(f.falta);
    if (que?.tipo === 'equipo' && que.id === 'alquiler') p.set('modo', 'alquiler');
    else if (que?.tipo === 'equipo' && que.id !== 'equipo') p.set('cat', que.id);
    for (const k of ['cuando', 'donde', 'q'] as const) if (f[k]) p.set(k, f[k]);
    return conFiltros(que?.tipo === 'bolo' ? '/eventos' : que?.tipo === 'equipo' ? '/market' : que ? `/explorar/${que.id}` : '/explorar', p);
}
/** Publicar que se busca eso: una banda o un DJ, para una fecha; lo demás, en un «se busca» */
export function aPublicar(falta?: string, { dia = '', donde = '' }: { dia?: string; donde?: string } = {}): string {
    const que = faltaDe(falta), p = new URLSearchParams(!que || que.id === 'banda' || que.id === 'dj' ? '' : 'para=grupo');
    if (que) p.set('falta', que.id);
    if (dia) p.set('dia', dia);
    if (donde) p.set('donde', donde);
    return conFiltros('/publicar', p);
}
export const GRUPOS_FALTA = ['Gente', 'Bolos y sitios', 'Equipo'] as const;

/** Las direcciones de antes (/explorar/bandas) y a dónde van ahora */
export const DE_EXPLORAR: Record<string, string> = {
    bandas: 'banda', musicos: 'musico', djs: 'dj', tecnicos: 'tecnico', salas: 'sala', guitarras: 'guitarra', cuerdas: 'cuerdas',
    altavoces: 'altavoces', teclados: 'teclado', bateria: 'bateria', alquiler: 'alquiler', 'segunda-mano': 'equipo',
};
