// La ficha de algo: un bolo, un anuncio, un artista, una sala, un técnico o un bolo tuyo
const FICHA = /^\/(?:eventos|market|artist|profile|mis-bolos)\/(?!create$|crear$)[^/]+$/;

// Publicar algo: el formulario, con su botón abajo
const PUBLICAR = /^\/(?:publicar|market\/create)$/;

// Lo tuyo: la ficha que se retoca, el calendario y los ajustes
const MI_FICHA = /^\/panel\/(?:perfil(?:-tecnico|-organizador)?|calendario)$/, PANEL = /^\/panel\//;

// Las pantallas principales llevan su propia cabecera: el nombre en grande y los atajos
const CON_CABECERA = /^\/(?:inicio|market|eventos|se-busca|feed|messages|profile|mis-bolos|mapa)\/?$|^\/explorar/;

// Pantallas con su propia barra abajo (la canción del Cancionero, su editor con «Guardar», las
// fichas, con «Pedir» o «Apuntarme», publicar algo y hablar con Rodrigo): ahí no va la barra de la
// app, para que nunca haya dos apiladas
const PROPIAS = /^\/cancionero\/(?:nueva|[^/]+\/editar|(?!escuchar$|repertorio$)[^/]+)$/;
export const conBarraPropia = (pathname: string) => PROPIAS.test(pathname) || FICHA.test(pathname) || PUBLICAR.test(pathname) || MI_FICHA.test(pathname) || pathname === '/rodrigo';

/** En el móvil no llevan la barra de arriba de la app (logo, lupa y mensajes): tienen la suya */
export const sinCabecera = (pathname: string) => CON_CABECERA.test(pathname) || FICHA.test(pathname) || PUBLICAR.test(pathname) || PANEL.test(pathname) || pathname === '/rodrigo';
