// Los días. Se prueba solo:
//   node_modules/.bin/esbuild scripts/dias/dias.test.ts --bundle --platform=node | node
import assert from 'node:assert/strict';
import { cuandoEs, diaLargo, esEsteFinde } from '../../src/lib/dias';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const hoy = new Date('2026-12-24T18:00:00');     // jueves

prueba('la fecha, larga y corta', () => {
    assert.equal(diaLargo(hoy), 'Jueves 24 de diciembre');
    assert.equal(diaLargo(hoy, true), 'Jueves 24');
});
prueba('hoy, mañana, el sábado o el 3 de enero', () => {
    assert.deepEqual(['2026-12-24', '2026-12-25', '2026-12-26', '2027-01-03'].map(s => cuandoEs(hoy, s)), ['Hoy', 'Mañana', 'El sábado', 'El 3 de enero']);
});
prueba('el finde: de viernes a domingo, y el domingo solo el domingo', () => {
    assert.deepEqual(['2026-12-24', '2026-12-25', '2026-12-27', '2026-12-28'].map(s => esEsteFinde(hoy, s)), [false, true, true, false]);
    const domingo = new Date('2026-12-27T10:00:00');
    assert.deepEqual(['2026-12-26', '2026-12-27', '2027-01-01'].map(s => esEsteFinde(domingo, s)), [false, true, false]);
    const sabado = new Date('2026-12-26T10:00:00');
    assert.deepEqual(['2026-12-26', '2026-12-27', '2027-01-02'].map(s => esEsteFinde(sabado, s)), [true, true, false]);
});
console.log(`\n${n} pruebas`);
