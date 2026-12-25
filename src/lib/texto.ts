// Pequeñeces con las palabras y los números que se repiten por la app

export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «Banda» → «banda», pero «DJ» y «PA» se quedan como son */
export const minuscula = (s: string) => /^(DJ|PA)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
/** «Boda en Begur, busco banda» → «Boda en Begur»: para quien ya está dentro, a quién buscaban sobra */
export const sinBusca = (t: string) => t.trim().replace(/\s*[,.:;·(–-]\s*(?:se )?(?:busc|necesit|falta)\p{L}*.*$/iu, '') || t.trim();
/** 1500 → «1.500» (es-ES no agrupa los de cuatro cifras) */
export const conPuntos = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
