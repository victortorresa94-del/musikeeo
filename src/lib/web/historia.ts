// La noche de la correa (src/pages/web/Historia.tsx): el hilo que baja por la página y el reloj, que
// corre con él de 21:30 a 22:00. Sin React.

export type Punto = [number, number];

/** Una línea que baja de punto en punto, siempre hacia abajo y con las curvas suaves */
export function curva(p: Punto[]): string {
    return p.reduce((d, [x, y], i) => {
        if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
        const [ax, ay] = p[i - 1], m = (y - ay) / 2;
        return `${d}C${ax.toFixed(1)} ${(ay + m).toFixed(1)} ${x.toFixed(1)} ${(y - m).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }, '');
}

const cubica = (a: number, b: number, c: number, d: number, t: number) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };

/** Por dónde va la línea a esa altura y hacia dónde mira (grados: 0 es hacia abajo) */
export function enAltura(p: Punto[], y: number): { x: number; giro: number } {
    if (y <= p[0][1]) return { x: p[0][0], giro: 0 };
    const i = p.findIndex((q, k) => k > 0 && y <= q[1]);
    if (i < 0) return { x: p[p.length - 1][0], giro: 0 };
    const [ax, ay] = p[i - 1], [bx, by] = p[i], m = (by - ay) / 2;
    let a = 0, b = 1;
    for (let k = 0; k < 14; k++) { const t = (a + b) / 2; if (cubica(ay, ay + m, by - m, by, t) < y) a = t; else b = t; }
    const t = (a + b) / 2, e = 0.004, x = cubica(ax, ax, bx, bx, t);
    const dx = cubica(ax, ax, bx, bx, Math.min(1, t + e)) - cubica(ax, ax, bx, bx, Math.max(0, t - e)), dy = cubica(ay, ay + m, by - m, by, Math.min(1, t + e)) - cubica(ay, ay + m, by - m, by, Math.max(0, t - e));
    return { x, giro: -Math.atan2(dx, dy) * 180 / Math.PI };
}

/** Los minutos de esa noche y a qué altura de la página pasa cada cosa */
export const MINUTOS = [0, 7, 14, 23, 30];
export function minutoEn(alturas: number[], y: number): number {
    if (y <= alturas[0]) return 0;
    for (let i = 1; i < alturas.length; i++) if (y < alturas[i]) return Math.floor(MINUTOS[i - 1] + (MINUTOS[i] - MINUTOS[i - 1]) * (y - alturas[i - 1]) / (alturas[i] - alturas[i - 1]));
    return 30;
}
export const horaDe = (minuto: number) => minuto >= 30 ? '22:00' : `21:${30 + minuto}`;
export const quedan = (minuto: number) => minuto >= 30 ? 'A tocar' : minuto === 29 ? 'Queda 1 minuto' : `Quedan ${30 - minuto} minutos`;

/** Por qué es como es: lo que se decidió aquella noche, con lo que hoy es verdad en la app */
export const ASI_ES: [string, string][] = [
    ['Comunidad antes que comisión.', 'Buscar, escribir y colgar es gratis, y el caché es entero de quien toca.'],
    ['Lo de esta noche, primero.', 'En el muro sale antes lo que más prisa tiene. Una correa también cuenta.'],
    ['Que dé gusto abrirla.', 'Un cartel tiene que parecer un cartel, no un formulario.'],
    ['La máquina ayuda, no toca.', 'Rodrigo busca por ti y te deja el anuncio escrito. Colgarlo, lo cuelgas tú.'],
    ['Las cosas como son.', 'Si alguien acaba de llegar, pone que acaba de llegar. Nada de estrellas inventadas.'],
];
