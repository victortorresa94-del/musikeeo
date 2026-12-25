// «Por momento»: entrar por lo que te pasa hoy, sin saber qué hay que buscar (el inicio y el buscador)
export interface Momento {
    slug: string;
    titulo: string;
    bajada: string;
    imagen: string;     // objeto 3D sin fondo: se sale de la tarjeta (lo que le gustó del sueño C)
    fondo: string;      // baldosa pastel de la tarjeta (tokens, con su pareja en oscuro)
    destino: string;
}

export const MOMENTOS: Momento[] = [
    { slug: 'boda', titulo: 'Tengo una boda', bajada: 'Bandas, violinistas y DJ', imagen: '/images/categorias/momento-boda-3d.webp', fondo: 'bg-pastel-mantequilla', destino: '/explorar/banda' },
    { slug: 'tecnico-hoy', titulo: 'Bolo esta noche y me falta un técnico', bajada: 'Sonido con técnico, cerca', imagen: '/images/categorias/momento-tecnico-hoy-3d.webp', fondo: 'bg-pastel-cielo', destino: '/explorar/tecnico' },
    { slug: 'cable', titulo: 'Se me ha olvidado el cable', bajada: 'Alquila o compra cerca', imagen: '/images/categorias/momento-cable-3d.webp', fondo: 'bg-pastel-menta', destino: '/market?modo=alquiler' },
    { slug: 'banda-sala', titulo: 'Busco banda para mi sala', bajada: 'Publica la fecha y te escriben', imagen: '/images/categorias/momento-banda-sala-3d.webp', fondo: 'bg-pastel-lavanda', destino: '/publicar' },
    { slug: 'vender', titulo: 'Vendo mi equipo', bajada: 'Publica en un minuto', imagen: '/images/categorias/momento-vender-3d.webp', fondo: 'bg-pastel-melocoton', destino: '/market/create' },
];
