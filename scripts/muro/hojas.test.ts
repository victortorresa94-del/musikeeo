// Las hojas del calendario y los textos de un anuncio: node_modules/.bin/esbuild scripts/muro/hojas.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' --log-level=error | node
import assert from 'node:assert/strict';
import { comoSale, preguntaPor } from '../../src/lib/anuncio';
import { elDiaDe, hojasPara } from '../../src/lib/hojas';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const hoy = new Date('2026-12-24T19:00:00');         // jueves

prueba('sin nada más, los sábados que vienen', () => {
    assert.deepEqual(hojasPara({ hoy, max: 4 }).map(h => h.fecha), ['2026-12-26', '2027-01-02', '2027-01-09', '2027-01-16']);
});
prueba('en sábado, el primero es hoy', () => {
    assert.equal(hojasPara({ hoy: new Date('2026-12-26T10:00:00'), max: 2 })[0].fecha, '2026-12-26');
});
prueba('lo pedido y tus fechas entran, con lo que tienes ese día y en orden de calendario', () => {
    const h = hojasPara({ hoy, pedidos: ['2027-01-15'], citas: [{ tipo: 'bolo', fecha: '2026-12-31', titulo: 'Nochevieja' }, { tipo: 'tarea', fecha: '2026-12-28', titulo: 'Ensayar' }], max: 5 });
    assert.deepEqual(h.map(x => x.fecha), ['2026-12-26', '2026-12-31', '2027-01-02', '2027-01-09', '2027-01-15']);
    assert.equal(h[1].tuya, 'Nochevieja');
    assert.equal(h.some(x => x.fecha === '2026-12-28'), false);
});
prueba('sus días libres, antes los de fin de semana; los ocupados se ven tachados', () => {
    const estados = new Map([['2026-12-25', 'occupied'], ['2026-12-26', 'occupied'], ['2026-12-29', 'available'], ['2027-01-08', 'available'], ['2027-01-09', 'available'], ['2020-01-01', 'available']]);
    const h = hojasPara({ hoy, estados, max: 5 });
    assert.deepEqual(h.map(x => [x.fecha, x.estado]), [['2026-12-26', 'ocupado'], ['2026-12-29', 'libre'], ['2027-01-02', undefined], ['2027-01-08', 'libre'], ['2027-01-09', 'libre']]);
});
prueba('el día, dicho', () => {
    assert.equal(elDiaDe('2027-01-02'), 'el sábado 2 de enero');
    assert.equal(elDiaDe('2027-01-02', true), 'el sábado 2');
});
prueba('cómo sale un anuncio', () => {
    const base = { userLocation: 'Girona, España', condition: 'bueno', price: 25 } as const;
    assert.equal(comoSale({ ...base, type: 'alquiler', priceUnit: 'dia' }), 'Se alquila a 25 € al día en Girona. En buen estado.');
    assert.equal(comoSale({ ...base, type: 'venta', price: 1250, condition: 'como_nuevo' }), 'Se vende por 1.250 € en Girona. Casi sin uso.');
    assert.equal(comoSale({ ...base, type: 'prestamo', price: 0, userLocation: '' }), 'Se presta gratis. En buen estado.');
    assert.equal(comoSale({ ...base, type: 'venta', price: 0 }), 'Se vende en Girona. El precio se habla. En buen estado.');
});
prueba('la pregunta, con el día y para qué', () => {
    assert.equal(preguntaPor({ type: 'alquiler', title: 'PA de 2 kW ' }, { fecha: '2026-12-26', para: 'Boda en Sitges' }), '¡Hola! Te escribo por «PA de 2 kW». ¿Está libre el sábado 26 de diciembre? Es para «Boda en Sitges». ¿Cómo hacemos para recogerlo?');
    assert.match(preguntaPor({ type: 'venta', title: 'Korg' }), /¿Sigue a la venta\?/);
});
console.log(`${n} pruebas bien`);
