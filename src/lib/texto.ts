// Pequeñeces con las palabras y los números que se repiten por la app

export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «Banda» → «banda», pero «DJ» y «PA» se quedan como son */
export const minuscula = (s: string) => /^(DJ|PA)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
/** «Boda en Begur, busco banda» → «Boda en Begur»: para quien ya está dentro, a quién buscaban sobra */
export const sinBusca = (t: string) => t.trim().replace(/\s*[,.:;·(–-]\s*(?:se )?(?:busc|necesit|falta)\p{L}*.*$/iu, '') || t.trim();
/** 1500 → «1.500» (es-ES no agrupa los de cuatro cifras) */
export const conPuntos = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const NO_SE_PARTE = /^(los|las|el|la|els|les|the|dj|mc|don|doña|grupo|banda|orquestr?a|charanga|coro|cobla|d[uú]o|tr[ií]o|cuarteto|quartet|quinteto|sala|bar|caf[eé]|club|teatr[eo]|hotel|pub|restaurante|terraza|mas[ií]a|finca|estudio|sonido|guitarras|tienda|bodas|eventos|festival|ayuntamiento|ajuntament|alguien|quien)$/i;
/** «Nuria Soler» → «Nuria», pero «Los de Prueba», «La Fragua» o «DJ Marta» no se parten. Si ya cabe (`max`), entero */
export function enCorto(nombre: string, max = 0): string {
    const n = nombre.trim(), trozos = n.split(/\s+/);
    if (n.length <= max) return n;
    return !NO_SE_PARTE.test(trozos[0]) ? trozos[0] : n.length <= 24 ? n : trozos.slice(0, 2).join(' ');
}
