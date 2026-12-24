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
        titulo: 'Musikeeo: pide una banda como pides sushi',
        descripcion: 'Músicos, DJs, técnicos, salas y equipo para tu directo. Eliges, escuchas y hablas directo con quien toca. Gratis y sin comisión.',
    },
    {
        ruta: '/contratar', fichero: 'Contratar', menu: 'Contratar',
        titulo: 'Contratar música en directo para bodas, bares y fiestas | Musikeeo',
        descripcion: 'Encuentra banda, DJ, violinista o cantante, escúchalos antes y habla con ellos sin intermediarios. O publica la fecha y que te escriban ellos.',
    },
    {
        ruta: '/musicos', fichero: 'Musicos', menu: 'Soy músico',
        titulo: 'Para músicos: bolos, repertorio y tu ficha | Musikeeo',
        descripcion: 'Un tablón con bolos abiertos, una ficha con tu música y tu precio, y un cancionero que va sin cobertura. Gratis, también sin cuenta.',
    },
    {
        ruta: '/salas', fichero: 'Salas', menu: 'Tengo una sala',
        titulo: 'Programa música en directo en tu sala o tu bar | Musikeeo',
        descripcion: 'Publica la fecha que te falta, recibe propuestas de músicos de la zona, escúchalos y habla directo con ellos. Sin comisión.',
    },
    {
        ruta: '/tecnicos', fichero: 'Tecnicos', menu: 'Técnicos y tiendas',
        titulo: 'Técnicos de sonido, backline y tiendas de música | Musikeeo',
        descripcion: 'Que te encuentren cuando falta un técnico, un ampli o un cable. Tu ficha, tus servicios y tus anuncios de venta y alquiler, gratis.',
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
    '/explorar', '/explorar/bandas', '/explorar/musicos', '/explorar/djs', '/explorar/tecnicos', '/explorar/salas',
    '/explorar/guitarras', '/explorar/cuerdas', '/explorar/altavoces', '/explorar/teclados', '/explorar/bateria',
    '/explorar/alquiler', '/explorar/segunda-mano', '/eventos', '/cancionero', '/rodrigo',
    '/aviso-legal', '/privacidad', '/cookies', '/terminos', '/avisos-derechos',
];
