// El fondo de /mapa, dibujado aquí: la costa, las carreteras, los pueblos y los barrios. Sin calles,
// porque nadie sale en su calle. Los datos, en public/datos/mapa.json, los prepara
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
interface Puesto extends Letrero { talla: number; ancho: number; barrio: boolean }
const TALLA = [0, 20, 16, 14, 13];
/** Qué nombres salen a cada distancia, sin pisarse: primero los grandes. Vale para todo el mapa, así un
 *  nombre no se corta entre un trozo y el siguiente */
export function letrerosA(d: Dibujo, zoom: number, mide: (t: string, talla: number, barrio: boolean) => number): Puesto[] {
    const lado = TESELA / 2 * 2 ** zoom, hasta = zoom <= 6 ? 2 : zoom === 7 ? 3 : 4, cerca = zoom >= 12, cajas: number[][] = [], van: Puesto[] = [];
    for (const l of d.letreros) {
        const barrio = l.rango === 9, r = Math.abs(l.rango);
        if (barrio ? !cerca : r > hasta || (cerca && l.rango < 0)) continue;
        const talla = barrio ? (zoom === 12 ? 13 : 15) : TALLA[r] - (zoom <= 6 ? 3 : 0), ancho = mide(l.t, talla, barrio), x = l.x * lado, y = l.y * lado;
        const c = barrio ? [x - ancho / 2 - 7, y - talla * 0.56, x + ancho / 2 + 7, y + talla * 0.56] : [x - 8, y - talla * 0.85, x + ancho + 20, y + talla * 0.85];
        if (cajas.some(k => c[0] < k[2] && c[2] > k[0] && c[1] < k[3] && c[3] > k[1])) continue;
        cajas.push(c);
        van.push({ ...l, talla, ancho, barrio });
    }
    return van;
}

// ─── Lo verde ────────────────────────────────────────────────────────────────
// Montes y parques: latitud, longitud y cuántos grados ocupan
const VERDE: [number, number, number][] = [
    [41.437, 2.098, 0.03], [41.3637, 2.158, 0.007], [41.77, 2.4, 0.09], [41.6, 1.81, 0.03], [41.283, 1.9, 0.045], [41.62, 2.02, 0.05], [42.45, 1.75, 0.24], [42.5, 0.75, 0.26], [42.65, -0.2, 0.26], [42.28, 3.22, 0.05], [42.15, 2.5, 0.09],
    [41.31, 1.05, 0.12], [40.82, 0.32, 0.12], [40.424, -3.754, 0.02], [40.515, -3.77, 0.035], [40.412, -3.683, 0.004], [40.82, -3.95, 0.16], [40.25, -5.2, 0.22], [39.33, -0.34, 0.03], [37.05, -3.3, 0.2], [38.05, -2.85, 0.2], [37.9, -6.6, 0.24], [36.75, -5.4, 0.14],
    [43.2, -4.85, 0.24], [43.0, -6.4, 0.24], [42.9, -1.3, 0.16], [42.05, -3.0, 0.18], [39.79, 2.82, 0.1], [42.4, -7.4, 0.24], [40.4, -1.7, 0.22], [28.27, -16.6, 0.1],
];

// ─── Pintar un trozo ─────────────────────────────────────────────────────────
const DIA = { mar: '#CBE4F4', tierra: '#F4F3EF', verde: '206,231,199', linde: 'rgba(24,24,34,0.1)', region: 'rgba(24,24,34,0.24)', rio: '#B9DAEE', via: '#FFE071', viaBorde: '#E9BE3A', otra: '#FFFFFF', otraBorde: '#D6D4CD', barco: 'rgba(40,98,140,0.35)', letra: '#26262E', barrio: '#6B6B76', halo: 'rgba(248,247,244,0.92)' };
const NOCHE: typeof DIA = { mar: '#13202A', tierra: '#232328', verde: '43,66,48', linde: 'rgba(255,255,255,0.07)', region: 'rgba(255,255,255,0.18)', rio: '#1D3445', via: '#8D7618', viaBorde: '#4A4020', otra: '#45454E', otraBorde: '#2C2C33', barco: 'rgba(156,203,245,0.24)', letra: '#EFEFF2', barrio: '#A3A3AF', halo: 'rgba(28,28,33,0.9)' };

const toca = (t: Trazo, x0: number, y0: number, x1: number, y1: number) => t.c[2] >= x0 && t.c[0] <= x1 && t.c[3] >= y0 && t.c[1] <= y1;
/** Pinta la tesela x, y de `TESELA` píxeles (con `dpr` puntos por píxel) */
export function pintaTesela(c: CanvasRenderingContext2D, d: Dibujo, { x, y, z }: { x: number; y: number; z: number }, letreros: Puesto[], { oscuro, dpr }: { oscuro: boolean; dpr: number }) {
    const t = oscuro ? NOCHE : DIA, lado = TESELA / 2 * 2 ** z, ox = x * TESELA, oy = y * TESELA, aire = 60 / lado;
    const x0 = ox / lado - aire, y0 = oy / lado - aire, x1 = (ox + TESELA) / lado + aire, y1 = (oy + TESELA) / lado + aire;
    const sigue = (tr: Trazo) => { const { p } = tr; for (let i = 0; i < p.length; i += 2) { const X = p[i] * lado - ox, Y = p[i + 1] * lado - oy; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } };
    const dibuja = (ts: Trazo[], color: string, ancho: number, rayas: number[] = []) => { c.beginPath(); for (const tr of ts) sigue(tr); c.strokeStyle = color; c.lineWidth = ancho; c.setLineDash(rayas); c.stroke(); };
    const ver = (ts: Trazo[]) => ts.filter(tr => toca(tr, x0, y0, x1, y1));
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineJoin = c.lineCap = 'round';
    c.fillStyle = t.mar;
    c.fillRect(0, 0, TESELA, TESELA);

    const tierra = d.tierra.filter(p => toca(p[0], x0, y0, x1, y1));
    if (tierra.length) {
        c.beginPath();
        for (const p of tierra) for (const r of p) { sigue(r); c.closePath(); }
        c.fillStyle = c.strokeStyle = t.tierra;
        c.lineWidth = 1.6; c.setLineDash([]);
        c.fill('evenodd'); c.stroke();
        // El monte, sin borde y solo en tierra
        c.save();
        c.clip('evenodd');
        for (const [lat, lng, grados] of VERDE) {
            const [vx, vy] = aMundo(lng, lat), X = vx * lado - ox, Y = vy * lado - oy, radio = grados * 1.35 / 360 / Math.cos(lat * Math.PI / 180) * lado;
            if (X < -radio || X > TESELA + radio || Y < -radio || Y > TESELA + radio) continue;
            const g = c.createRadialGradient(X, Y, 0, X, Y, radio);
            g.addColorStop(0, `rgba(${t.verde},1)`); g.addColorStop(0.5, `rgba(${t.verde},0.85)`); g.addColorStop(1, `rgba(${t.verde},0)`);
            c.fillStyle = g;
            c.fillRect(X - radio, Y - radio, radio * 2, radio * 2);
        }
        c.restore();
    }
    if (z >= 10) dibuja(ver(d.lindes), t.linde, 1.2, [5, 5]);
    if (z >= 6) dibuja(ver(d.regiones), t.region, 1.3, [9, 5, 2, 5]);
    dibuja(ver(d.rios), t.rio, z < 8 ? 1.3 : z < 11 ? 2.4 : 4.5);

    const vias = ver(d.vias), de = (k: number) => vias.filter(v => v.clase === k), g = z <= 6 ? 0 : z <= 8 ? 1 : z <= 10 ? 2 : z <= 12 ? 3 : 4;
    if (z >= 6) dibuja(de(3), t.barco, 1.4, [2, 7]);
    if (z >= 8) { const w = [0, 0, 2.6, 4, 6][g] || 1.6; dibuja(de(2), t.otraBorde, w + 1.8); dibuja(de(2), t.otra, w); }
    { const w = [1.5, 2.6, 4, 5.6, 8][g]; if (g) dibuja(de(1), t.viaBorde, w + 2); dibuja(de(1), t.via, w); }

    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.setLineDash([]);
    for (const l of letreros) {
        const X = l.x * lado - ox, Y = l.y * lado - oy;
        if (X < -l.ancho - 30 || X > TESELA + l.ancho || Y < -40 || Y > TESELA + 40) continue;
        c.font = letraDe(l.talla, l.barrio);
        c.textAlign = l.barrio ? 'center' : 'left';
        if (!l.barrio) {
            c.beginPath(); c.arc(X, Y, l.talla > 15 ? 4 : 3.2, 0, 7);
            c.fillStyle = t.otra; c.fill();
            c.lineWidth = 2; c.strokeStyle = t.letra; c.stroke();
        }
        const tx = l.barrio ? X : X + 9;
        c.lineWidth = 4; c.strokeStyle = t.halo;
        c.strokeText(l.t, tx, Y);
        c.fillStyle = l.barrio ? t.barrio : t.letra;
        c.fillText(l.t, tx, Y);
    }
}
export const letraDe = (talla: number, barrio: boolean) => `${barrio ? 550 : 650} ${talla}px Inter, -apple-system, sans-serif`;
