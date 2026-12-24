// Las fichas de lo que cuelga en el muro: un bolo, un anuncio, un artista, una sala o un técnico
const FICHA = /^\/(?:eventos|market|artist|profile)\/(?!create$|crear$)[^/]+$/;

// Colgar algo: la frase que se rellena, con «Colgarlo» abajo
const COLGAR = /^\/(?:publicar|market\/create)$/;

// Pantallas con su propia barra abajo (la canción del Cancionero, su editor con «Guardar», las
// fichas, con «Apuntarme» o «Preguntar», y colgar algo): ahí no va la pastilla de la app, para que
// nunca haya dos barras apiladas
const PROPIAS = /^\/cancionero\/(?:nueva|[^/]+\/editar|(?!escuchar$|repertorio$)[^/]+)$/;
export const conBarraPropia = (pathname: string) => PROPIAS.test(pathname) || FICHA.test(pathname) || COLGAR.test(pathname);

// Pantallas con «Volver» arriba del todo, encima de la pared: en el móvil no llevan la cabecera de la app
export const sinCabecera = (pathname: string) => FICHA.test(pathname) || COLGAR.test(pathname);
