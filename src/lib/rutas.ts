// Pantallas con su propia barra abajo (la canción del Cancionero, su editor con «Guardar» y un bolo
// abierto con «Postularme»): ahí no va la barra de la app, para que nunca haya dos barras apiladas
const PROPIAS = /^\/(?:cancionero\/(?:nueva|[^/]+\/editar|(?!escuchar$|repertorio$)[^/]+)|eventos\/[^/]+)$/;
export const conBarraPropia = (pathname: string) => PROPIAS.test(pathname);

// Pantallas que empiezan con una imagen hasta arriba del todo, con «Volver» encima: en el móvil
// no llevan la cabecera de la app
export const sinCabecera = (pathname: string) => /^\/eventos\/[^/]+$/.test(pathname);
