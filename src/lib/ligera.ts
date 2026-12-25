// Las imágenes grandes de la web llevan otra más pequeña para el móvil (`x-m.webp`): se ve igual y tarda
// la mitad. Un iPhone tiene tres puntos por píxel y, si se le deja elegir, pide siempre la grande; por eso
// se le dice que mide un tercio de lo que mide la pequeña.
export const ligera = (ruta: string, movil: number, grande: number, ancho: string, pequena = `${ruta}-m.webp`) => ({
    src: `${ruta}.webp`,
    srcSet: `${pequena} ${movil}w, ${ruta}.webp ${grande}w`,
    sizes: `(max-width: 767px) ${Math.floor(movil / 3)}px, ${ancho}`,
});
/** La misma figura a 400 px de alto: para tarjetas, círculos y todo lo que mida menos de media pantalla */
export const enChico = (src: string) => src.replace('/images/figuras/', '/images/figuras/m/').replace('/m/m/', '/m/');
/** Una figura que en el ordenador se ve grande y en el móvil no */
export const figuraLigera = (n: string, ancho = '860px') => ligera(`/images/figuras/${n}`, 400, 860, ancho, `/images/figuras/m/${n}.webp`);
