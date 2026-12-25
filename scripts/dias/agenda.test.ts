// Tu agenda. Se prueba sola:
//   node_modules/.bin/esbuild scripts/dias/agenda.test.ts --bundle --platform=node | node
import assert from 'node:assert/strict';
import { tuSemana } from '../../src/lib/agenda';
import type { Bolo, Repertorio, Tarea } from '../../src/types/cancionero';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const hoy = new Date('2026-12-24T18:00:00');     // jueves
const base = { creadaEn: '', actualizadaEn: '' };
const bolo = (x: Partial<Bolo>): Bolo => ({ id: 'b1', titulo: 'RTF Pallejà', fecha: '2026-12-26', horario: [], sets: [], ...base, ...x });
const rep = (x: Partial<Repertorio>): Repertorio => ({ id: 'r1', nombre: 'Lady Jarana · Sitges 12:30', fecha: '2026-12-26', canciones: ['a'], ...base, ...x });
const tarea = (x: Partial<Tarea>): Tarea => ({ id: 't1', texto: 'Ensayar Volare', prioridad: 'alta', para: '2026-12-25', ...base, ...x });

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
console.log(`\n${n} pruebas`);
