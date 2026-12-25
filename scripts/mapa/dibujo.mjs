// Prepara el mapa dibujado de /mapa (public/datos/mapa.json): la costa, las carreteras, los ríos y los
// pueblos. Así el fondo del mapa es nuestro: sin clave, sin pedirle nada a nadie y sin red.
//   node scripts/mapa/dibujo.mjs [carpeta con las fuentes, /tmp/geo]
// Fuentes: España, «es-atlas» (IGN, CC BY 4.0); lo demás, Natural Earth (dominio público).
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = process.argv[2] || '/tmp/geo', NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
mkdirSync(DIR, { recursive: true });
const ne = f => { const a = `${DIR}/${f}.geojson`; if (!existsSync(a)) execSync(`curl -sfL -m 120 -o ${a} ${NE}${f}.geojson`); return JSON.parse(readFileSync(a, 'utf8')).features; };
const ATLAS = `${DIR}/esatlas/package/es/municipalities.json`;
if (!existsSync(ATLAS)) execSync(`mkdir -p ${DIR}/esatlas && cd ${DIR}/esatlas && npm pack es-atlas@0.6.0 --silent && tar xzf es-atlas-0.6.0.tgz`);
const topo = JSON.parse(readFileSync(ATLAS, 'utf8'));

const M = 2000; // 0,0005 grados: unos 50 m
/** Los puntos, en enteros y cada uno desde el anterior */
const junta = ps => { const o = []; let a = 0, b = 0; for (const [x, y] of ps) { const X = Math.round(x * M), Y = Math.round(y * M); if (o.length && X === a && Y === b) continue; o.push(X - a, Y - b); a = X; b = Y; } return o; };
/** Douglas-Peucker */
function simple(ps, t) {
    if (ps.length < 4) return ps;
    const [ax, ay] = ps[0], [bx, by] = ps[ps.length - 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    let k = 0, m = 0;
    for (let i = 1; i < ps.length - 1; i++) {
        const [x, y] = ps[i], u = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0, d = (x - ax - u * dx) ** 2 + (y - ay - u * dy) ** 2;
        if (d > m) { m = d; k = i; }
    }
    return m <= t * t ? [ps[0], ps[ps.length - 1]] : [...simple(ps.slice(0, k + 1), t).slice(0, -1), ...simple(ps.slice(k), t)];
}
const anillo = (r, t) => { const k = Math.floor(r.length / 2); return [...simple(r.slice(0, k + 1), t).slice(0, -1), ...simple(r.slice(k), t)]; };
const cajaDe = ps => ps.reduce((c, [x, y]) => [Math.min(c[0], x), Math.min(c[1], y), Math.max(c[2], x), Math.max(c[3], y)], [999, 999, -999, -999]);
const toca = (ps, [o, s, e, n]) => { const c = cajaDe(ps); return c[2] >= o && c[0] <= e && c[3] >= s && c[1] <= n; };
const lineas = g => !g ? [] : g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
const poligonos = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];

// ─── España ──────────────────────────────────────────────────────────────────
const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
const arcos = topo.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
const cose = is => is.flatMap((i, n) => { const a = i >= 0 ? arcos[i] : [...arcos[~i]].reverse(); return n ? a.slice(1) : a; });
const deTopo = g => (g.type === 'MultiPolygon' ? g.arcs : g.type === 'Polygon' ? [g.arcs] : []);
const espana = topo.objects.autonomous_regions.geometries.flatMap(g => deTopo(g).map(p => p.map(cose)));
const usos = new Map();
for (const g of topo.objects.autonomous_regions.geometries) for (const p of deTopo(g)) for (const r of p) for (const i of r) { const k = i < 0 ? ~i : i; usos.set(k, (usos.get(k) || 0) + 1); }
const fronteras = [...usos].filter(([, n]) => n > 1).map(([i]) => arcos[i]);

// Los pueblos: el centro de su término, y su nombre como se dice
const centroDe = g => { const r = deTopo(g).map(p => cose(p[0])).sort((a, b) => b.length - a.length)[0]; let A = 0, X = 0, Y = 0; for (let i = 0; i < r.length - 1; i++) { const [x0, y0] = r[i], [x1, y1] = r[i + 1], k = x0 * y1 - x1 * y0; A += k; X += (x0 + x1) * k; Y += (y0 + y1) * k; } return [X / (3 * A), Y / (3 * A)]; };
const municipios = topo.objects.municipalities.geometries.map(g => ({ g, nombre: (g.properties?.name || '').split('/')[0].trim() }));

// Las ciudades de la app: mandan sobre las de Natural Earth
const barrios = readFileSync(fileURLToPath(new URL('../../src/lib/barrios.ts', import.meta.url)), 'utf8');
const trozo = barrios.slice(barrios.indexOf('export const CIUDADES'));
const ciudades = [...trozo.matchAll(/nombre: '((?:\\'|[^'])+)', lat: ([\d.-]+), lng: ([\d.-]+)/g)].map(m => ({ n: m[1].replace(/\\'/g, "'"), y: +m[2], x: +m[3] }));
const cerca = (x, y, km, lista = ciudades) => lista.some(c => Math.hypot((c.x - x) * 85, (c.y - y) * 111) < km);

// Términos municipales, solo donde se mira de cerca
const linderos = new Set();
for (const { g } of municipios) { const [x, y] = centroDe(g); if (cerca(x, y, 19)) for (const p of deTopo(g)) for (const r of p) for (const i of r) linderos.add(i < 0 ? ~i : i); }

// ─── Lo demás ────────────────────────────────────────────────────────────────
const AQUI = [-19, 27, 9.6, 47.2], EUROPA = [-25, 26, 45, 72];
const cercanos = ne('ne_10m_admin_0_countries').filter(f => f.properties.ADM0_A3 !== 'ESP').flatMap(f => poligonos(f.geometry)).filter(p => toca(p[0], AQUI));
const lejanos = ne('ne_50m_admin_0_countries').filter(f => f.properties.ADM0_A3 !== 'ESP').flatMap(f => poligonos(f.geometry)).filter(p => toca(p[0], EUROPA) && !toca(p[0], AQUI));
const recorta = r => r.map(([x, y]) => [Math.max(-32, Math.min(52, x)), Math.max(20, Math.min(74, y))]);
const tierra = [
    ...espana.map(p => p.map(r => junta(anillo(r, 0.0006)))),
    ...cercanos.map(p => p.map(r => junta(anillo(recorta(r), 0.006)))),
    ...lejanos.map(p => p.map(r => junta(anillo(recorta(r), 0.03)))),
].map(p => p.filter(r => r.length >= 8)).filter(p => p.length);

const VIAS = { 'Major Highway': 1, 'Secondary Highway': 2, Road: 2, 'Ferry Route': 3, 'Ferry, seasonal': 3, Beltway: 1, Bypass: 1 };
const vias = ne('ne_10m_roads').filter(f => VIAS[f.properties.type]).flatMap(f => lineas(f.geometry).filter(l => toca(l, [-19, 27, 5.2, 44.6])).map(l => [VIAS[f.properties.type], ...junta(simple(l, 0.0012))])).filter(l => l.length > 4);
const rios = [...ne('ne_10m_rivers_europe'), ...ne('ne_10m_rivers_lake_centerlines')].flatMap(f => lineas(f.geometry)).filter(l => toca(l, [-10, 35, 5.2, 44.6])).map(l => junta(simple(l, 0.002))).filter(l => l.length > 4);

const GRANDES = ['Barcelona', 'Madrid', 'Valencia', 'Sevilla', 'Málaga', 'Bilbao', 'Zaragoza'], MEDIANAS = ['Girona', 'Tarragona', 'Lleida', 'Granada', 'Palma', 'Alicante', 'Murcia', 'Córdoba', 'Cádiz', 'Valladolid', 'Vigo', 'A Coruña', 'Santiago', 'Gijón', 'Oviedo', 'Santander', 'San Sebastián', 'Pamplona', 'Logroño', 'Salamanca', 'Castellón'];
const nombres = ciudades.map(c => ({ ...c, r: GRANDES.includes(c.n) ? 1 : MEDIANAS.includes(c.n) ? 2 : 4 }));
// Más pueblos con bolos: su nombre oficial y cómo se dice
const PUEBLOS = `Vilanova i la Geltrú, Vilafranca del Penedès, Calafell, El Vendrell, Cambrils, Salou, Tortosa, Igualada, Manresa, Vic, Berga, Ripoll, Olot, Figueres, Roses, Cadaqués, Palamós, Palafrugell, Begur, Tossa de Mar, Blanes, Calella, Arenys de Mar, Rubí, Cerdanyola del Vallès, Gavà, Viladecans, Martorell, Sant Boi de Llobregat, Sant Feliu de Guíxols, Platja d'Aro=Castell-Platja d'Aro, La Bisbal d'Empordà, Banyoles, Puigcerdà, La Seu d'Urgell, Solsona, Cardona, Montblanc, Valls, Gandia, Dénia=Dénia, Benidorm, Elche=Elx, Torrevieja, Sagunto=Sagunt, Xàtiva, Alcoy=Alcoi, Marbella, Fuengirola, Estepona, Ronda, Nerja, Jerez=Jerez de la Frontera, Tarifa, Huelva, Almería, Jaén, Badajoz, Cáceres, Mérida, Toledo, Cuenca, Guadalajara, Segovia, Ávila, Burgos, León, Palencia, Zamora, Soria, Huesca, Teruel, Albacete, Ciudad Real, Cartagena, Vitoria=Vitoria-Gasteiz, Pontevedra, Ourense, Lugo, Avilés, Alcalá de Henares, Getafe, Móstoles, Aranjuez, Manacor, Inca, Sóller, Eivissa, Maó, Ciutadella=Ciutadella de Menorca, Las Palmas=Las Palmas de Gran Canaria, Santa Cruz de Tenerife, Arrecife`.split(', ');
const MEDIOS = new Set(['Burgos', 'León', 'Badajoz', 'Almería', 'Huelva', 'Toledo', 'Albacete', 'Vitoria', 'Cartagena', 'Las Palmas', 'Santa Cruz de Tenerife', 'Ourense', 'Huesca', 'Teruel', 'Cáceres', 'Jaén', 'Figueres', 'Manresa', 'Tortosa', 'Eivissa', 'Vic']);
const faltan = [];
for (const p of PUEBLOS) {
    const [n, oficial] = p.split('='), m = municipios.find(x => x.nombre.toLowerCase() === (oficial || n).toLowerCase());
    if (!m) { faltan.push(n); continue; }
    const [x, y] = centroDe(m.g);
    if (!cerca(x, y, 3, nombres)) nombres.push({ n, x, y, r: MEDIOS.has(n) ? 3 : 4 });
}
const FUERA = { Porto: 'Oporto', Lisbon: 'Lisboa', Marseille: 'Marsella', Toulouse: 'Toulouse', Bordeaux: 'Burdeos', Paris: 'París', London: 'Londres', Milan: 'Milán', Rome: 'Roma', Lyon: 'Lyon', Geneva: 'Ginebra', Algiers: 'Argel', Tangier: 'Tánger', Rabat: 'Rabat', Brussels: 'Bruselas', Amsterdam: 'Ámsterdam', Berlin: 'Berlín', Dublin: 'Dublín', Montpellier: 'Montpellier', Perpignan: 'Perpiñán', Faro: 'Faro', Coimbra: 'Coímbra', 'Andorra la Vella': 'Andorra', Nice: 'Niza', Genoa: 'Génova', Turin: 'Turín', Biarritz: 'Biarritz', Bayonne: 'Bayona', Braga: 'Braga', Evora: 'Évora', Vienna: 'Viena', Munich: 'Múnich' };
const lugares = ne('ne_10m_populated_places_simple');
for (const [de, n] of Object.entries(FUERA)) { const f = lugares.find(f => f.properties.nameascii === de && toca([f.geometry.coordinates], EUROPA)); if (f) nombres.push({ n, x: f.geometry.coordinates[0], y: f.geometry.coordinates[1], r: ['Lisboa', 'París', 'Londres', 'Roma', 'Berlín'].includes(n) ? 1 : 3 }); }

const sale = {
    fuente: 'España: es-atlas, del IGN (CC BY 4.0). Lo demás: Natural Earth', m: M, tierra, vias, rios,
    lindes: [...linderos].filter(i => !usos.has(i)).map(i => junta(arcos[i])).filter(l => l.length >= 4), regiones: fronteras.map(l => junta(simple(l, 0.002))),
    nombres: nombres.sort((a, b) => a.r - b.r).map(({ n, x, y, r }) => [n, +x.toFixed(3), +y.toFixed(3), r]),
};
const texto = JSON.stringify(sale), a = fileURLToPath(new URL('../../public/datos/mapa.json', import.meta.url));
writeFileSync(a, texto);
console.log(`${(texto.length / 1024).toFixed(0)} KB · tierra ${tierra.length} · vías ${vias.length} · ríos ${rios.length} · lindes ${sale.lindes.length} · nombres ${nombres.length}${faltan.length ? ` · sin encontrar: ${faltan.join(', ')}` : ''}`);
for (const k of ['tierra', 'vias', 'rios', 'lindes', 'regiones', 'nombres']) console.log(k, (JSON.stringify(sale[k]).length / 1024).toFixed(0), 'KB');
