// La portada del día. Se prueba sola:
//   node_modules/.bin/esbuild scripts/feed/portada.test.ts --bundle --platform=node | node
import assert from 'node:assert/strict';
import { cuandoEs, diaLargo, esEsteFinde, fraseDelDia, tuSemana } from '../../src/lib/portada';
import type { Bolo, Repertorio, Tarea } from '../../src/types/cancionero';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const hoy = new Date('2026-12-24T18:00:00');     // jueves
const base = { creadaEn: '', actualizadaEn: '' };
const bolo = (x: Partial<Bolo>): Bolo => ({ id: 'b1', titulo: 'RTF Pallejà', fecha: '2026-12-26', horario: [], sets: [], ...base, ...x });
const rep = (x: Partial<Repertorio>): Repertorio => ({ id: 'r1', nombre: 'Lady Jarana · Sitges 12:30', fecha: '2026-12-26', canciones: ['a'], ...base, ...x });
const tarea = (x: Partial<Tarea>): Tarea => ({ id: 't1', texto: 'Ensayar Volare', prioridad: 'alta', para: '2026-12-25', ...base, ...x });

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
prueba('tu semana: por día y hora, sin lo pasado ni lo de dentro de un mes', () => {
    const c = tuSemana({
        hoy,
        bolos: [bolo({ sets: [{ repertorioId: 'r1', hora: '19:00' }, { repertorioId: 'r2', hora: '12:30' }] }), bolo({ id: 'b0', fecha: '2026-12-20' }), bolo({ id: 'b9', fecha: '2027-02-01' })],
        repertorios: [rep({}), rep({ id: 'r3', nombre: 'Terraza 11:00' }), rep({ id: 'r4', canciones: [] }), rep({ id: 'r5', fecha: '' })],
        tareas: [tarea({}), tarea({ id: 't2', hecha: '2026-12-23' }), tarea({ id: 't3', para: undefined })],
    });
    assert.deepEqual(c.map(x => x.clave), ['tarea_t1', 'rep_r3', 'bolo_b1']);      // r1 va dentro del bolo
    assert.equal(c[1].titulo, 'Terraza');
    assert.equal(c[2].hora, '12:30');
    assert.equal(c[2].tocar, '/cancionero/repertorio/r1/tocar');
});
prueba('la frase: lo tuyo manda; hoy lleva el set', () => {
    const f = fraseDelDia({ hoy, citas: tuSemana({ hoy, repertorios: [rep({ fecha: '2026-12-24', nombre: 'Cena de empresa 22:00' })] }), bolos: [{ date: '2026-12-25' }] });
    assert.equal(f.texto, 'Hoy tocas: Cena de empresa, a las 22:00');
    assert.equal(f.tocar, '/cancionero/repertorio/r1/tocar');
});
prueba('la frase: lo nuevo desde tu última visita, el finde o cuántos hay', () => {
    const bolos = [{ date: '2026-12-26', createdAt: '2026-12-24T10:00:00Z' }, { date: '2026-12-31', createdAt: '2026-12-01T10:00:00Z' }];
    assert.equal(fraseDelDia({ hoy, bolos, ultimaVisita: Date.parse('2026-12-23T10:00:00Z') }).texto, 'Un bolo nuevo desde tu última visita');
    assert.equal(fraseDelDia({ hoy, bolos }).texto, 'Un bolo abierto este finde');
    assert.equal(fraseDelDia({ hoy, bolos: [bolos[1], bolos[1]] }).texto, 'Dos bolos abiertos en Musikeeo');
    assert.equal(fraseDelDia({ hoy }).a, undefined);
});
prueba('Santa Cecilia', () => assert.match(fraseDelDia({ hoy: new Date('2026-11-22T09:00:00') }).texto, /Santa Cecilia/));
console.log(`\n${n} pruebas`);
