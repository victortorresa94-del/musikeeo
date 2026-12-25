// El mapa de carretera de /mapa, dibujado aquí: la costa, las carreteras, los pueblos y los barrios, sobre
// papel. Sin calles, porque nadie sale en su calle. Los datos, en public/datos/mapa.json, los prepara
// scripts/mapa/dibujo.mjs. Sin React ni Leaflet: se pinta por trozos en un canvas.
import { BARRIOS } from './barrios';

export interface DatosMapa {
    /** Los números van en 1/m de grado, y cada punto, desde el anterior */
    m: number; tierra: number[][][]; vias: number[][]; rios: number[][]; lindes: number[][]; regiones: number[][];
    /** nombre, longitud, latitud y lo grande que es (1, la que más) */
    nombres: [string, number, number, number][];
}
/** Una línea o un borde en el mundo de 0 a 1 (Mercator), con la caja que ocupa */
interface Trazo { p: Float64Array; c: [number, number, number, number]; clase: number }
interface Letrero { t: string; x: number; y: number; rango: number }
export interface Dibujo { tierra: Trazo[][]; vias: Trazo[]; rios: Trazo[]; lindes: Trazo[]; regiones: Trazo[]; letreros: Letrero[] }

export const ZOOM_MIN = 5, ZOOM_MAX = 14, TESELA = 512;

export function aMundo(lng: number, lat: number): [number, number] {
    const s = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180);
    return [(lng + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
}
function trazo(ns: number[], m: number, desde = 0): Trazo {
    const p = new Float64Array(ns.length - desde), c: Trazo['c'] = [9, 9, -9, -9];
    for (let i = desde, x = 0, y = 0; i < ns.length; i += 2) {
        const [a, b] = aMundo((x += ns[i]) / m, (y += ns[i + 1]) / m);
        p[i - desde] = a; p[i - desde + 1] = b;
        c[0] = Math.min(c[0], a); c[1] = Math.min(c[1], b); c[2] = Math.max(c[2], a); c[3] = Math.max(c[3], b);
    }
    return { p, c, clase: desde ? ns[0] : 0 };
}
export function abrirMapa(d: DatosMapa): Dibujo {
    const lineas = (ls: number[][]) => ls.map(l => trazo(l, d.m));
    // De cerca, la ciudad es sus barrios
    const conBarrios = new Set(BARRIOS.map(b => b.ciudad));
    return {
        tierra: d.tierra.map(lineas), vias: d.vias.map(v => trazo(v, d.m, 1)), rios: lineas(d.rios), lindes: lineas(d.lindes), regiones: lineas(d.regiones),
        letreros: [
            ...d.nombres.map(([t, lng, lat, r]) => { const [x, y] = aMundo(lng, lat); return { t, x, y, rango: conBarrios.has(t) ? -r : r }; }),
            ...BARRIOS.map(b => { const [x, y] = aMundo(b.lng, b.lat); return { t: b.nombre, x, y, rango: 9 }; }),
        ],
    };
}

// ─── Los letreros ────────────────────────────────────────────────────────────
interface Puesto extends Letrero { talla: number; ancho: number; aMano: boolean; punto: boolean }
const TALLA = [0, 23, 18, 16, 15];
/** Qué nombres salen a cada distancia, sin pisarse: primero los grandes. Vale para todo el mapa, así un
 *  nombre no se corta entre un trozo y el siguiente */
export function letrerosA(d: Dibujo, zoom: number, mide: (t: string, talla: number, aMano: boolean) => number): Puesto[] {
    const lado = TESELA / 2 * 2 ** zoom, hasta = zoom <= 6 ? 2 : zoom === 7 ? 3 : 4, cerca = zoom >= 12, cajas: number[][] = [], van: Puesto[] = [];
    for (const l of d.letreros) {
        const aMano = l.rango === 9, r = Math.abs(l.rango);
        if (aMano ? !cerca : r > hasta || (cerca && l.rango < 0)) continue;
        const talla = aMano ? (zoom === 12 ? 18 : 23) : TALLA[r] - (zoom <= 6 ? 3 : 0), ancho = mide(l.t, talla, aMano), x = l.x * lado, y = l.y * lado;
        const c = aMano ? [x - ancho / 2 - 7, y - talla * 0.56, x + ancho / 2 + 7, y + talla * 0.56] : [x - 8, y - talla * 0.85, x + ancho + 20, y + talla * 0.85];
        if (cajas.some(k => c[0] < k[2] && c[2] > k[0] && c[1] < k[3] && c[3] > k[1])) continue;
        cajas.push(c);
        van.push({ ...l, talla, ancho, aMano, punto: !aMano });
    }
    return van;
}

// ─── Lo que crece ────────────────────────────────────────────────────────────
// Árboles donde de verdad hay monte o parque: latitud, longitud, cuántos y a cuántos grados se reparten
const VERDE: [number, number, number, number][] = [
    [41.437, 2.098, 9, 0.03], [41.3637, 2.158, 4, 0.007], [41.77, 2.4, 9, 0.09], [41.6, 1.81, 5, 0.03], [41.283, 1.9, 6, 0.045], [41.62, 2.02, 4, 0.05], [42.45, 1.75, 9, 0.24], [42.5, 0.75, 9, 0.26], [42.65, -0.2, 9, 0.26], [42.28, 3.22, 4, 0.05], [42.15, 2.5, 6, 0.09],
    [41.31, 1.05, 7, 0.12], [40.82, 0.32, 6, 0.12], [40.424, -3.754, 7, 0.02], [40.515, -3.77, 7, 0.035], [40.412, -3.683, 3, 0.004], [40.82, -3.95, 10, 0.16], [40.25, -5.2, 9, 0.22], [39.33, -0.34, 4, 0.03], [37.05, -3.3, 9, 0.2], [38.05, -2.85, 9, 0.2], [37.9, -6.6, 8, 0.24], [36.75, -5.4, 7, 0.14],
    [43.2, -4.85, 10, 0.24], [43.0, -6.4, 8, 0.24], [42.9, -1.3, 7, 0.16], [42.05, -3.0, 7, 0.18], [39.79, 2.82, 7, 0.1], [42.4, -7.4, 8, 0.24], [40.4, -1.7, 8, 0.22], [28.27, -16.6, 5, 0.1],
];
const ARBOLES = ['pino', 'olivo', 'cipres', 'mata', 'pino'], ALTO = { pino: 38, olivo: 27, cipres: 36, mata: 15 } as Record<string, number>;
interface Arbol { x: number; y: number; cual: string }
function arboles(): Arbol[] {
    let s = 11;
    const azar = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31) * 2 - 1;
    return VERDE.flatMap(([lat, lng, n, r]) => Array.from({ length: n }, (_, i) => { const [x, y] = aMundo(lng + azar() * r * 1.3, lat + azar() * r); return { x, y, cual: ARBOLES[i % ARBOLES.length] }; })).sort((a, b) => a.y - b.y);
}
const TODOS = arboles();

// ─── Pintar un trozo ─────────────────────────────────────────────────────────
const DIA = { mar: '#BCD6DA', orilla: 'rgba(255,255,255,0.3)', tierra: '#F5EBD3', linde: 'rgba(20,17,13,0.13)', region: 'rgba(20,17,13,0.26)', rio: '#9CC4CC', borde: '#14110D', via: '#FFD60A', otra: '#FFFDF6', barco: 'rgba(20,17,13,0.3)', letra: '#14110D', aMano: '#3B342A', arruga: 0.55 };
const NOCHE: typeof DIA = { mar: '#202B2F', orilla: 'rgba(255,255,255,0.045)', tierra: '#38322A', linde: 'rgba(252,249,242,0.08)', region: 'rgba(252,249,242,0.16)', rio: '#35484E', borde: '#14110D', via: '#C9A60D', otra: '#7D7361', barco: 'rgba(252,249,242,0.2)', letra: '#F3EDE0', aMano: '#D8CEBB', arruga: 0.4 };
export type Lamina = CanvasImageSource & { width: number; height: number };
export interface Laminas { papel?: Lamina; arboles: Record<string, Lamina | undefined> }

const toca = (t: Trazo, x0: number, y0: number, x1: number, y1: number) => t.c[2] >= x0 && t.c[0] <= x1 && t.c[3] >= y0 && t.c[1] <= y1;
/** Pinta la tesela x, y de `TESELA` píxeles (con `dpr` puntos por píxel) */
export function pintaTesela(c: CanvasRenderingContext2D, d: Dibujo, { x, y, z }: { x: number; y: number; z: number }, letreros: Puesto[], { oscuro, dpr, laminas }: { oscuro: boolean; dpr: number; laminas: Laminas }) {
    const t = oscuro ? NOCHE : DIA, lado = TESELA / 2 * 2 ** z, ox = x * TESELA, oy = y * TESELA, aire = 60 / lado;
    const x0 = ox / lado - aire, y0 = oy / lado - aire, x1 = (ox + TESELA) / lado + aire, y1 = (oy + TESELA) / lado + aire;
    const sigue = (tr: Trazo) => { const { p } = tr; for (let i = 0; i < p.length; i += 2) { const X = p[i] * lado - ox, Y = p[i + 1] * lado - oy; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } };
    const dibuja = (ts: Trazo[], color: string, ancho: number, rayas: number[] = []) => { c.beginPath(); for (const tr of ts) sigue(tr); c.strokeStyle = color; c.lineWidth = ancho; c.setLineDash(rayas); c.stroke(); };
    const ver = (ts: Trazo[]) => ts.filter(tr => toca(tr, x0, y0, x1, y1));
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineJoin = c.lineCap = 'round';
    c.fillStyle = t.mar;
    c.fillRect(0, 0, TESELA, TESELA);

    // La tierra: primero la orilla, como en los mapas de papel; luego el relleno tapa lo de dentro
    const tierra = d.tierra.filter(p => toca(p[0], x0, y0, x1, y1));
    if (tierra.length) {
        const orillas = tierra.map(p => p[0]);
        for (const w of [30, 19, 9]) dibuja(orillas, t.orilla, w);
        c.beginPath();
        for (const p of tierra) for (const r of p) { sigue(r); c.closePath(); }
        c.fillStyle = c.strokeStyle = t.tierra;
        c.lineWidth = 1.6; c.setLineDash([]);
        c.fill('evenodd'); c.stroke();
    }
    if (z >= 10) dibuja(ver(d.lindes), t.linde, 1.2, [5, 5]);
    if (z >= 6) dibuja(ver(d.regiones), t.region, 1.3, [9, 5, 2, 5]);
    dibuja(ver(d.rios), t.rio, z < 8 ? 1.3 : z < 11 ? 2.4 : 4.5);

    const vias = ver(d.vias), de = (k: number) => vias.filter(v => v.clase === k), g = z <= 6 ? 0 : z <= 8 ? 1 : z <= 10 ? 2 : z <= 12 ? 3 : 4;
    if (z >= 6) dibuja(de(3), t.barco, 1.4, [2, 7]);
    if (z >= 8) { const w = [0, 0, 2.6, 4, 6][g] || 1.6; dibuja(de(2), t.borde, w + 1.8); dibuja(de(2), t.otra, w); }
    { const w = [1.5, 2.6, 4, 5.6, 8][g]; if (g) dibuja(de(1), t.borde, w + 2.4); dibuja(de(1), t.via, w); if (g > 2) dibuja(de(1), t.borde, 1); }

    // El papel, arrugado y con los dobleces de llevarlo en la guantera
    const { papel } = laminas;
    if (papel) {
        c.save();
        c.globalCompositeOperation = oscuro ? 'soft-light' : 'multiply';
        c.globalAlpha = t.arruga;
        const w = 1024, h = w * papel.height / papel.width;
        for (let px = -(((ox % w) + w) % w); px < TESELA; px += w) for (let py = -(((oy % h) + h) % h); py < TESELA; py += h) c.drawImage(papel, px, py, w, h);
        c.restore();
    }
    // Un pliegue cada dos trozos: a un lado la sombra y al otro la luz, sin que se note el corte
    const pliegue = (vertical: boolean, alPrincipio: boolean) => {
        const largo = alPrincipio ? 46 : 70, desde = alPrincipio ? 0 : TESELA, hasta = alPrincipio ? largo : TESELA - largo;
        const g = vertical ? c.createLinearGradient(desde, 0, hasta, 0) : c.createLinearGradient(0, desde, 0, hasta), tono = alPrincipio ? '20,17,13' : '255,255,255', f = alPrincipio ? (oscuro ? 0.2 : 0.075) : (oscuro ? 0.04 : 0.19);
        g.addColorStop(0, `rgba(${tono},${f})`); g.addColorStop(0.35, `rgba(${tono},${f * 0.42})`); g.addColorStop(1, `rgba(${tono},0)`);
        c.fillStyle = g;
        const [i, w] = alPrincipio ? [0, largo] : [TESELA - largo, largo];
        if (vertical) c.fillRect(i, 0, w, TESELA); else c.fillRect(0, i, TESELA, w);
    };
    pliegue(true, x % 2 === 0);
    pliegue(false, y % 2 === 0);

    if (z >= 8) {
        const k = z <= 9 ? 0.72 : 1;
        for (const a of TODOS) {
            const im = laminas.arboles[a.cual];
            if (!im || a.x < x0 || a.x > x1 || a.y < y0 || a.y > y1) continue;
            const h = ALTO[a.cual] * k, w = h * im.width / im.height;
            c.globalAlpha = oscuro ? 0.62 : 1;
            c.drawImage(im, a.x * lado - ox - w / 2, a.y * lado - oy - h, w, h);
        }
        c.globalAlpha = 1;
    }

    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.setLineDash([]);
    for (const l of letreros) {
        const X = l.x * lado - ox, Y = l.y * lado - oy;
        if (X < -l.ancho - 30 || X > TESELA + l.ancho || Y < -40 || Y > TESELA + 40) continue;
        c.font = letraDe(l.talla, l.aMano);
        c.textAlign = l.aMano ? 'center' : 'left';
        if (l.punto) {
            c.beginPath(); c.arc(X, Y, l.talla > 17 ? 5 : 3.8, 0, 7);
            c.fillStyle = oscuro ? '#38322A' : '#FFFDF6'; c.fill();
            c.lineWidth = l.talla > 17 ? 2.6 : 2; c.strokeStyle = t.letra; c.stroke();
        }
        const tx = l.punto ? X + (l.talla > 17 ? 11 : 9) : X;
        c.lineWidth = 5; c.strokeStyle = oscuro ? 'rgba(56,50,42,0.86)' : 'rgba(245,235,211,0.88)';
        c.strokeText(l.t, tx, Y);
        c.fillStyle = l.aMano ? t.aMano : t.letra;
        c.fillText(l.t, tx, Y);
    }
}
export const letraDe = (talla: number, aMano: boolean) => aMano ? `400 ${talla}px "Gochi Hand", cursive` : `${talla > 17 ? 750 : 650} ${talla}px Inter, -apple-system, sans-serif`;
