// La hoja del cancionero en la portada (src/components/web/Lunes.tsx): cambia de tono sin traerse el
// motor de la app (src/lib/acordes.ts). Que digan lo mismo lo mira scripts/web/tono.test.ts. Sin React.

const SOSTENIDOS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], BEMOLES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** Los tonos menores que se escriben con bemoles: Cm, Dm, Ebm, Fm, Gm y Bbm */
const CON_BEMOLES = new Set([0, 2, 3, 5, 7, 10]);
/** La canción está en Am */
const TONO = 9;

/** «Am», tantos semitonos más arriba */
export function enOtroTono(acorde: string, semitonos: number): string {
    const menor = acorde.endsWith('m'), raiz = SOSTENIDOS.indexOf(menor ? acorde.slice(0, -1) : acorde), tono = (TONO + semitonos + 24) % 12;
    return (CON_BEMOLES.has(tono) ? BEMOLES : SOSTENIDOS)[(raiz + semitonos + 24) % 12] + (menor ? 'm' : '');
}

/** «Salitre», la canción de ejemplo de la web (escrita para ella): el acorde, delante de su sílaba */
export const HOJA: { parte: string; versos: string[] }[] = [
    { parte: 'Estrofa', versos: ['[Am]Dejamos la arena [G]dentro del coche,', '[F]las llaves colgan[E]do de la pared,', '[Am]bailas con el pelo [G]lleno de noche,', '[F]cantando bajito [E]lo que no sé.'] },
    { parte: 'Estribillo', versos: ['[F]Que sepa a [G]salitre,', '[C]que suene a [Am]verano,', '[F]que no se nos [G]quite', '[E]la sal de las manos.'] },
];
/** «[Am]Dejamos la arena [G]dentro» → [['Am', 'Dejamos la arena '], ['G', 'dentro']] */
export const trozos = (verso: string): [string, string][] => [...verso.matchAll(/\[([^\]]+)\]([^[]*)/g)].map(m => [m[1], m[2]]);
