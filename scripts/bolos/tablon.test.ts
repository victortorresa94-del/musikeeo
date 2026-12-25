// Pruebas del tablón de bolos (src/lib/tablonBolos.ts). Se lanza con:
//   node_modules/.bin/esbuild scripts/bolos/tablon.test.ts --bundle --platform=node | node
import assert from 'node:assert/strict';
import type { Event } from '../../src/types';
import { grupoDe, porGrupos, proximosFindes } from '../../src/lib/tablonBolos';

let n = 0;
const prueba = (nombre: string, f: () => void) => { f(); n++; console.log(`✓ ${nombre}`); };
const JUEVES = new Date(2026, 11, 24, 16, 0);       // jueves 24 de diciembre de 2026
const DOMINGO = new Date(2026, 11, 27, 10, 0);
const bolo = (id: string, date: string, mas: Partial<Event> = {}): Event =>
    ({ id, date, title: 'Bolo', organizerId: 'o', organizerName: 'Sala', location: 'Barcelona', type: 'gig', ...mas });

prueba('cada bolo cae en su grupo, también con la semana a medias', () => {
    const g = (s: string, hoy = JUEVES) => grupoDe(hoy, s).nombre;
    assert.equal(g('2026-12-24T22:00'), 'Hoy');
    assert.equal(g('2026-12-26T21:00'), 'Este finde');
    assert.equal(g('2026-12-27'), 'Este finde');
    assert.equal(g('2026-12-28'), 'La semana que viene');
    assert.equal(g('2027-01-03'), 'La semana que viene');
    assert.equal(g('2027-01-04'), 'En enero');
    assert.equal(g('2026-12-28', DOMINGO), 'La semana que viene');
    assert.equal(g('2026-12-23', new Date(2026, 11, 21)), 'Esta semana');
    assert.equal(g(''), 'Fecha por fijar');
});

prueba('los grupos salen por fecha y los sin fecha, al final', () => {
    const r = porGrupos(JUEVES, [bolo('d', ''), bolo('c', '2027-02-01'), bolo('a', '2026-12-26T21:00'), bolo('b', '2026-12-26T12:00')]);
    assert.deepEqual(r.map(x => [x.nombre, x.bolos.map(b => b.id)]), [['Este finde', ['b', 'a']], ['En febrero', ['c']], ['Fecha por fijar', ['d']]]);
});

prueba('los findes que vienen, con Nochevieja y Reyes si caen entre semana', () => {
    const f = proximosFindes(JUEVES, 3);
    assert.deepEqual(f.map(x => [x.dia, x.mes, x.senalado ?? '']), [[26, 'dic', ''], [31, 'dic', 'Nochevieja'], [2, 'ene', ''], [5, 'ene', 'Noche de Reyes'], [9, 'ene', '']]);
    assert.deepEqual(f[0].dias, ['2026-12-25', '2026-12-26', '2026-12-27']);
    assert.equal(proximosFindes(DOMINGO, 1)[0].clave, '2026-12-26');      // el domingo aún es este finde
    assert.equal(proximosFindes(new Date(2026, 11, 28), 1).at(-1)!.clave, '2027-01-02');
});

console.log(`\n${n} pruebas pasadas`);
