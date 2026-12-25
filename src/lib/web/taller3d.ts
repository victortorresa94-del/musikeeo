import {
    BackSide, BoxGeometry, CanvasTexture, Color, FrontSide, Mesh, MeshBasicMaterial, RepeatWrapping, Scene,
} from 'three';

// Lo que comparten las escenas en 3D de la web: el estudio que se refleja, las manchas de sombra y
// las cuentas de siempre.

export const cierra = (v: number, n: number) => ((v % n) + n) % n;
export const limita = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Acercarse a un valor igual de rápido a 60 que a 120 imágenes por segundo */
export const hacia = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** El azar de siempre: la misma veta cada vez que se pinta */
export function azar(semilla: number) {
    let s = semilla;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** El estudio de fotos que se refleja en el acero y en el esmalte: paredes claras, cajas de luz y
 *  unas cuantas tiras negras (sin ellas el acero parece plástico gris) */
export function estudio(): Scene {
    const s = new Scene();
    const caja = (w: number, h: number, d: number, x: number, y: number, z: number, luz: number, tono = '#ffffff', dentro = false) => {
        const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(tono).multiplyScalar(luz), side: dentro ? BackSide : FrontSide }));
        m.position.set(x, y, z); s.add(m);
    };
    caja(24, 14, 24, 0, 4, 0, 0.62, '#f3f1ed', true);
    caja(9, 0.2, 5, -3, 10.6, 3, 6.5, '#fff6e6');       // la caja de luz grande, arriba
    caja(0.2, 5, 3, -11.6, 5.5, 5, 5, '#fff1da');       // ventana a la izquierda
    caja(0.2, 5, 1.2, 11.6, 5, 2, 3.4);                 // tira a la derecha
    caja(24, 1.7, 0.2, 0, 3.2, -11.6, 1.5, '#fffaf2');  // el fondo iluminado, que es lo que ve el suelo de la cinta
    caja(24, 0.5, 0.2, 0, 1.6, -11.6, 0.12, '#2a2622');
    caja(24, 0.2, 24, 0, -2.6, 0, 0.8, '#f6f2ea');      // el suelo claro, que es lo que ve la chapa de delante
    caja(24, 0.1, 2.4, 0, -2.4, 3.4, 0.22, '#8f8576');
    caja(24, 0.55, 0.2, 0, 1.5, 11.6, 0.02, '#1c1916');
    caja(24, 0.9, 0.2, 0, -0.9, 11.5, 0.16, '#2a2622');
    caja(9, 1.6, 0.2, -5, 4.2, 11.5, 2.6, '#fff8ec');   // el reflejo largo que recorre la chapa
    caja(0.2, 0.8, 24, -11.5, 1.2, 0, 0.03, '#1c1916');
    caja(0.2, 0.8, 24, 11.5, 0.8, 0, 0.03, '#1c1916');
    return s;
}
/** El estudio solo hace falta para reflejarlo una vez */
export const tira = (s: Scene) => s.traverse(o => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as MeshBasicMaterial).dispose(); } });

/** Rayas finísimas a lo largo: acero cepillado, veta de madera */
export function rayado(x: CanvasRenderingContext2D, ancho: number, alto: number, cuantas: number, tono: (r: number) => string, semilla = 7) {
    const siguiente = azar(semilla);
    for (let i = 0; i < cuantas; i++) {
        x.fillStyle = tono(siguiente());
        x.fillRect(siguiente() * ancho - 60, siguiente() * alto, 60 + siguiente() * 260, 0.6 + siguiente() * 0.8);
    }
}
export function lienzo(ancho: number, alto = ancho) {
    const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
    return [c, c.getContext('2d')!] as const;
}

/** Acero cepillado */
export function cepillado(): CanvasTexture {
    const [c, x] = lienzo(256);
    x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    rayado(x, 256, 256, 1500, r => { const g = Math.round(96 + r * 64); return `rgba(${g},${g},${g},0.5)`; });
    const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8;
    return t;
}

/** La mancha oscura y blanda que deja algo apoyado: ancla las cosas al suelo */
export function mancha(tono = '0,0,0'): CanvasTexture {
    const [c, x] = lienzo(128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [en, cuanto] of [[0, 1], [0.55, 0.72], [0.8, 0.24], [1, 0]]) g.addColorStop(en, `rgba(${tono},${cuanto})`);
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
}
