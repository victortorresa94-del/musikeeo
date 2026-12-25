// Pequeñeces con las palabras y los números que se repiten por la app

export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «Banda» → «banda», pero «DJ» y «PA» se quedan como son */
export const minuscula = (s: string) => /^(DJ|PA)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
/** «Boda en Begur, busco banda» → «Boda en Begur»: para quien ya está dentro, a quién buscaban sobra */
export const sinBusca = (t: string) => t.trim().replace(/\s*[,.:;·(–-]\s*(?:se )?(?:busc|necesit|falta)\p{L}*.*$/iu, '') || t.trim();
/** 1500 → «1.500» (es-ES no agrupa los de cuatro cifras) */
export const conPuntos = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const NO_SE_PARTE = /^(los|las|el|la|els|les|the|dj|mc|don|doña|grupo|banda|orquestr?a|charanga|coro|cobla|d[uú]o|tr[ií]o|cuarteto|quartet|quinteto|sala|bar|caf[eé]|club|teatr[eo]|hotel|pub|restaurante|terraza|mas[ií]a|finca|estudio|sonido|guitarras|tienda|bodas|eventos|festival|ayuntamiento|ajuntament|alguien|quien)$/i;
const PARTICULA = /^(de|del|dels|d'.+|la|los|las|el|els|les|i|y|e|&|\+|con|amb)$/i;
/** «Nuria Soler» → «Nuria», pero «Los de Prueba», «La Fragua», «DJ Marta» o «Cordes del Raval» no se
 *  parten. Si ya cabe (`max`), entero; si es larguísimo, las palabras que quepan */
export function enCorto(nombre: string, max = 0): string {
    const n = nombre.trim(), trozos = n.split(/\s+/);
    if (n.length <= max) return n;
    if (!NO_SE_PARTE.test(trozos[0]) && !PARTICULA.test(trozos[1] ?? '')) return trozos[0];
    const van = [trozos[0]];
    for (const t of trozos.slice(1)) { if (`${van.join(' ')} ${t}`.length > 24) break; van.push(t); }
    while (van.length > 1 && PARTICULA.test(van[van.length - 1])) van.pop();
    return van.join(' ');
}
/** «Nuria ha contestado», «Los Tremendos han contestado»: la palabra, según sean uno o varios */
export const segun = (nombre: string, uno: string, varios: string) => /^(los|las|els|les)\s/i.test(nombre.trim()) ? varios : uno;
