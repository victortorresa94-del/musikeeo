/** ¿Hay una pantalla de la app antes de esta? Quien entra por un enlace o por un aviso no tiene detrás a
 *  dónde volver. React Router numera las que se van abriendo, y la primera es la 0 aunque luego le cambie la
 *  dirección (una de las de antes que lleva a su sitio nuevo, el sello de un correo). Mirar si `key` es
 *  «default» no vale: al cambiarla deja de serlo, y «Volver» no haría nada */
export const hayAntes = () => !!(window.history.state as { idx?: number } | null)?.idx;
