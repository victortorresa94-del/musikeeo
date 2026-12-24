// Papel rasgado sin imágenes: un polígono de clip-path con el borde roto. Va con semilla, así
// que sale igual en el HTML ya escrito que en el navegador.

interface Rasgos { arriba?: number; derecha?: number; abajo?: number; izquierda?: number }

/** Azar repetible (mulberry32) */
export function azar(semilla: number) {
    let a = semilla >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Los píxeles que se come cada punto de un borde: una onda larga (el tirón) y picos cortos (la fibra) */
function borde(n: number, hondo: number, r: () => number): [number, number][] {
    if (!hondo) return [[0, 0], [100, 0]];
    const f1 = r() * 6.3, f2 = r() * 6.3, k = 2 + r() * 2;
    return Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n, onda = 0.5 + 0.28 * Math.sin(t * k * 6.3 + f1) + 0.16 * Math.sin(t * k * 14 + f2);
        const x = i === 0 ? 0 : i === n ? 100 : (t + (r() - 0.5) * 0.7 / n) * 100;
        return [+x.toFixed(2), +(hondo * Math.min(1, Math.max(0, onda * 0.72 + r() * 0.34))).toFixed(1)];
    });
}

/** `rasgado(3, { derecha: 14 })`: una hoja con el lado derecho roto hasta 14 px hacia dentro */
export function rasgado(semilla: number, lados: Rasgos, puntos: { alto?: number; ancho?: number } = {}): string {
    const r = azar(semilla), an = puntos.ancho ?? 34, al = puntos.alto ?? 14;
    // Donde se juntan dos lados rotos se quitan las puntas: si no, la esquina sale con orejas
    const lado = (hondo = 0, n: number, antes = 0, despues = 0) => {
        const b = borde(n, hondo, r);
        return hondo ? b.slice(antes ? 1 : 0, despues ? -1 : undefined) : b;
    };
    const { arriba: a, derecha: d, abajo: b, izquierda: i } = lados;
    return `polygon(${[
        ...lado(a, an, i, d).map(([x, h]) => `${x}% ${h}px`),
        ...lado(d, al, a, b).map(([y, h]) => `calc(100% - ${h}px) ${y}%`),
        ...lado(b, an, d, i).map(([x, h]) => `${+(100 - x).toFixed(2)}% calc(100% - ${h}px)`),
        ...lado(i, al, b, a).map(([y, h]) => `${h}px ${+(100 - y).toFixed(2)}%`),
    ].join(',')})`;
}
