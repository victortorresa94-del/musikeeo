// El dibujo del mapa: se abre lo que prepara scripts/mapa/dibujo.mjs y los nombres no se pisan.
//   npx --yes tsx scripts/mapa/dibujo.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirMapa, aMundo, letrerosA, ZOOM_MAX, ZOOM_MIN, type DatosMapa } from '../../src/lib/mapaDibujo';

let bien = 0;
const prueba = (que: string, f: () => void) => { f(); bien++; console.log(`  ✓ ${que}`); };
const datos = JSON.parse(readFileSync('public/datos/mapa.json', 'utf8')) as DatosMapa, d = abrirMapa(datos);
const mide = (t: string, talla: number) => t.length * talla * 0.52;
/** ¿Hay tierra en ese punto? Dentro del borde y fuera de los agujeros */
const enTierra = (lat: number, lng: number) => {
    const [x, y] = aMundo(lng, lat);
    return d.tierra.some(anillos => anillos.reduce((dentro, { p }) => {
        for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > y !== p[j + 1] > y && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) dentro = !dentro;
        return dentro;
    }, false));
};

prueba('Mercator: el centro del mundo y Barcelona', () => {
    assert.deepEqual(aMundo(0, 0).map(n => +n.toFixed(6)), [0.5, 0.5]);
    const [x, y] = aMundo(2.17, 41.39);
    assert.ok(Math.abs(x - 0.506028) < 1e-5 && Math.abs(y - 0.373447) < 1e-3, `${x} ${y}`);
});
prueba('la tierra está donde tiene que estar', () => {
    for (const [que, lat, lng] of [['Barcelona', 41.40, 2.15], ['Madrid', 40.42, -3.70], ['Sevilla', 37.39, -5.98], ['Palma', 39.60, 2.68], ['Las Palmas', 28.08, -15.45], ['París', 48.85, 2.35], ['Lisboa', 38.75, -9.18]] as const) assert.ok(enTierra(lat, lng), que);
    for (const [que, lat, lng] of [['frente a Barcelona', 41.30, 2.45], ['golfo de Vizcaya', 44.8, -4.5], ['entre Valencia e Ibiza', 39.2, 0.6]] as const) assert.ok(!enTierra(lat, lng), que);
});
prueba('de lejos, solo las grandes; de cerca, los barrios y sin el nombre de la ciudad encima', () => {
    const lejos = letrerosA(d, ZOOM_MIN, mide).map(l => l.t), cerca = letrerosA(d, 13, mide).map(l => l.t);
    assert.ok(lejos.includes('Barcelona') && lejos.includes('Madrid'));
    assert.ok(!lejos.includes('Sitges') && !lejos.includes('Gràcia'));
    assert.ok(cerca.includes('Gràcia') && cerca.includes('Badalona') && !cerca.includes('Barcelona'));
});
prueba('ningún nombre pisa a otro, a ninguna distancia', () => {
    for (let z = ZOOM_MIN; z <= ZOOM_MAX; z++) {
        const lado = 256 * 2 ** z, cajas = letrerosA(d, z, mide).map(l => ({ t: l.t, x0: l.x * lado - (l.aMano ? l.ancho / 2 : 0), x1: l.x * lado + (l.aMano ? l.ancho / 2 : l.ancho), y: l.y * lado, h: l.talla / 2 }));
        cajas.forEach((a, i) => cajas.slice(i + 1).forEach(b => assert.ok(a.x1 < b.x0 || b.x1 < a.x0 || Math.abs(a.y - b.y) > Math.min(a.h, b.h), `${a.t} y ${b.t} a ${z}`)));
    }
});
prueba('pesa poco', () => assert.ok(JSON.stringify(datos).length < 460_000));
console.log(`${bien} pruebas del dibujo, bien`);
