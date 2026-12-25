// Las bandas, los locales y los anuncios de muestra. Los pusimos nosotros para que se vea cómo queda
// Musikeeo: detrás no hay nadie que conteste. Salen con su etiqueta, detrás de la gente de verdad, y no
// se les puede pedir nada. Sin React ni Firebase (scripts/oferta/ejemplo.test.ts).

type DeMuestra = { seed?: boolean; photoURL?: string | null };
/** Sus fichas, sus bolos y sus anuncios llevan `seed`. Los perfiles no lo admiten: se les nota en la foto, que es de /seed */
export const esEjemplo = (x?: DeMuestra | null): boolean => !!x && (x.seed === true || /\/seed\/[^/]+$/.test(x.photoURL ?? ''));
/** Primero la gente de verdad. Cada parte sigue en el orden que traía */
export const deVerdadPrimero = <T extends DeMuestra>(xs: T[]): T[] => [...xs.filter(x => !esEjemplo(x)), ...xs.filter(esEjemplo)];

/** Lo que se dice en su ficha, al lado del botón de publicar */
export const AVISO_EJEMPLO = 'Es de ejemplo, para que veas cómo queda. Di qué buscas y te escribe gente de verdad.';
