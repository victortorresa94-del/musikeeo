// El cartel de la portada: «Busco … en … para …». Lo que se elige aquí llega puesto a /publicar.

export interface Quien {
    texto: string;
    /** Lo que se imprime en el cartel */
    corto: string;
    figura: string;
    medida: [number, number];
    /** Las etiquetas con las que se publica: la primera es la necesidad de /publicar (opciones.ts) */
    etiquetas: string[];
    ver: string;
}

export const QUIEN: Quien[] = [
    { texto: 'una banda de rumba', corto: 'Banda de rumba', figura: 'banda', medida: [877, 860], etiquetas: ['Banda', 'Rumba'], ver: '/explorar/bandas?q=rumba' },
    { texto: 'un DJ', corto: 'DJ', figura: 'dj', medida: [525, 860], etiquetas: ['DJ'], ver: '/explorar/djs' },
    { texto: 'una voz', corto: 'Una voz', figura: 'cantante', medida: [414, 860], etiquetas: ['Cantante'], ver: '/explorar/musicos' },
    { texto: 'un violín', corto: 'Un violín', figura: 'violinista', medida: [450, 860], etiquetas: ['Música para ceremonia', 'Violín'], ver: '/explorar/musicos' },
    { texto: 'guitarra y cajón', corto: 'Guitarra y cajón', figura: 'rumbero', medida: [570, 860], etiquetas: ['Banda', 'Acústico'], ver: '/explorar/musicos' },
    { texto: 'un técnico', corto: 'Un técnico', figura: 'tecnico', medida: [518, 840], etiquetas: ['Técnico de sonido'], ver: '/explorar/tecnicos' },
];

export const DONDE = ['Sitges', 'Barcelona', 'Girona', 'Tarragona', 'Madrid', 'Valencia', 'Zaragoza', 'Sevilla', 'mi pueblo'];

/** Para qué es, con el tipo de evento que guarda /publicar */
export const PARA: { texto: string; tipo: string }[] = [
    { texto: 'mi boda', tipo: 'Boda / Social' },
    { texto: 'el vermut', tipo: 'Residencia / Bar' },
    { texto: 'mi bar', tipo: 'Residencia / Bar' },
    { texto: 'la cena de empresa', tipo: 'Evento Privado' },
    { texto: 'mi cumple', tipo: 'Evento Privado' },
    { texto: 'la fiesta mayor', tipo: 'Festival' },
];

const CLAVE = 'musikeeo_event_draft';       // la misma que lee /publicar (PublishEventPage)

/** Deja el cartel a medio publicar: /publicar lo abre con esto puesto. Si había otro bolo a medias,
 *  solo cambia lo que dice la frase */
export function guardaCartel(quien: Quien, donde: string, tipo: string) {
    try {
        const antes = JSON.parse(localStorage.getItem(CLAVE) || '{}');
        localStorage.setItem(CLAVE, JSON.stringify({ ...antes, artistType: quien.etiquetas, type: tipo, location: donde === 'mi pueblo' ? '' : donde, step: 2 }));
    } catch { /* sin almacenamiento: /publicar empieza de cero */ }
}
