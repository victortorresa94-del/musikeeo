// Las páginas de la web pública (la portada y una por cada lado del escenario). UNA tabla que leen
// el arranque de la web (src/web.tsx), quien escribe el HTML al publicar (scripts/web/plugin.ts), el
// sitemap, el service worker y la app (para saber qué enlaces salen de ella). Sin React.

export const DOMINIO = 'https://musikeeo.com';

export interface PaginaWeb {
    ruta: string;
    /** El fichero de src/pages/web */
    fichero: string;
    titulo: string;
    descripcion: string;
    /** Nombre corto para el menú */
    menu?: string;
}

export const PAGINAS_WEB: PaginaWeb[] = [
    {
        ruta: '/', fichero: 'Portada',
        titulo: 'Musikeeo: banda, bolo, bajista, sonido y equipo para tu directo',
        descripcion: 'Banda para tu boda, bolo para el viernes, bajista para tu grupo, técnico, estudio o un ampli para esta noche. Lo pides y te contesta gente de cerca. Gratis y sin comisión.',
    },
    {
        ruta: '/contratar', fichero: 'Contratar', menu: 'Contratar',
        titulo: 'Contratar música en directo para bodas, bares y fiestas | Musikeeo',
        descripcion: 'Encuentra banda, DJ, violinista o cantante, escúchalos antes y habla con ellos sin intermediarios. O cuelga la fecha y que te escriban ellos.',
    },
    {
        ruta: '/musicos', fichero: 'Musicos', menu: 'Soy músico',
        titulo: 'Para músicos: bolos, gente para tu grupo y tu cancionero | Musikeeo',
        descripcion: 'Los bolos abiertos cerca, el bajista que os falta, tu ficha con tu música y tu precio, y un cancionero que va sin cobertura. Gratis.',
    },
    {
        ruta: '/salas', fichero: 'Salas', menu: 'Tengo una sala',
        titulo: 'Programa música en directo en tu sala o tu bar | Musikeeo',
        descripcion: 'Cuelga la fecha que te falta, escucha a los músicos que se apuntan y habla directo con ellos. Sin comisión.',
    },
    {
        ruta: '/tecnicos', fichero: 'Tecnicos', menu: 'Técnicos y equipo',
        titulo: 'Técnicos, estudios, backline y tiendas de música | Musikeeo',
        descripcion: 'Que te encuentren cuando falta un técnico, un estudio, un ampli o un cable. Tu ficha, tus servicios y lo que vendes o alquilas, gratis.',
    },
    {
        ruta: '/preguntas', fichero: 'Preguntas',
        titulo: 'Preguntas frecuentes | Musikeeo',
        descripcion: 'Cuánto cuesta, cómo se contrata, quién paga, qué pasa con tus datos y cómo funciona el cancionero sin cobertura.',
    },
    {
        ruta: '/historia', fichero: 'Historia',
        titulo: 'La noche de la correa: por qué existe Musikeeo',
        descripcion: 'Un bolo, una correa rota, tres tiendas cerradas y el cinturón de seguridad de un Ford Focus. De ahí sale Musikeeo.',
    },
];

/** /home es la portada con otro nombre: a quien ya tiene sesión, «/» lo lleva a la app */
export const ALIAS_PORTADA = '/home';

const limpia = (ruta: string) => (ruta.length > 1 ? ruta.replace(/\/+$/, '') : ruta) || '/';

export function paginaWeb(ruta: string): PaginaWeb | undefined {
    const r = limpia(ruta);
    return PAGINAS_WEB.find(p => p.ruta === (r === ALIAS_PORTADA ? '/' : r));
}

export const RUTAS_WEB = [...PAGINAS_WEB.map(p => p.ruta), ALIAS_PORTADA];

/** Lo público de la app que también tiene que encontrar Google */
export const RUTAS_APP_PUBLICAS = [
    '/muro', '/muro/banda', '/muro/cantante', '/muro/guitarrista', '/muro/bajista', '/muro/baterista', '/muro/teclista', '/muro/violinista',
    '/muro/dj', '/muro/tecnico', '/muro/musico', '/muro/bolo', '/muro/sala', '/muro/estudio',
    '/muro/altavoces', '/muro/guitarra', '/muro/teclado', '/muro/bateria', '/muro/cuerdas', '/muro/alquiler', '/muro/equipo',
    '/publicar', '/market/create', '/cancionero', '/rodrigo',
    '/aviso-legal', '/privacidad', '/cookies', '/terminos', '/avisos-derechos',
];
