import assert from 'node:assert/strict';
import { comoSeLee, losDe, marcar, marcasDe, mesesDesde, sinTachar } from '../../src/lib/miCalendario';
import { hojasPara } from '../../src/lib/hojas';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log('✓', que); };
const hoy = new Date('2026-12-25T10:00:00');

prueba('los meses empiezan en lunes y cruzan el año', () => {
    const [dic, ene, feb] = mesesDesde(hoy, 3);
    // Del mes en el que se está, solo desde el lunes de esta semana (el 21)
    assert.deepEqual([dic.nombre, dic.empieza, dic.dias[0].n, dic.dias.length], ['diciembre', 0, 21, 11]);
    const [ago] = mesesDesde(new Date('2026-08-01T10:00:00'), 1);
    assert.deepEqual([ago.empieza, ago.dias.length], [5, 31]);                            // sábado 1
    assert.deepEqual([ene.nombre, ene.anio, ene.empieza], ['enero', 2027, 4]);            // el 1 es viernes
    assert.equal(feb.dias.length, 28);
    assert.equal(dic.dias.find(d => d.n === 24)!.pasado, true);
    assert.equal(dic.dias.find(d => d.n === 25)!.pasado, false);
});
prueba('la columna de los sábados, sin los que ya pasaron', () => {
    const [dic, ene] = mesesDesde(hoy, 2);
    assert.deepEqual(losDe(dic, 5), ['2026-12-26']);
    assert.deepEqual(losDe(ene, 5), ['2027-01-02', '2027-01-09', '2027-01-16', '2027-01-23', '2027-01-30']);
});
prueba('se marca, se cambia de rotulador y se borra', () => {
    let av = marcar([{ date: '2026-12-01', status: 'blocked' }, { date: '2027-01-02', status: 'occupied', eventName: 'Boda de Ana' }], ['2027-01-09', '2026-12-26'], 'si', hoy);
    // Lo pasado se tira y el nombre del bolo no se publica
    assert.deepEqual(av, [{ date: '2026-12-26', status: 'available' }, { date: '2027-01-02', status: 'occupied' }, { date: '2027-01-09', status: 'available' }]);
    av = marcar(av, ['2027-01-09'], 'no', hoy);
    assert.equal(marcasDe(av).get('2027-01-09'), 'no');
    av = marcar(av, ['2027-01-09', '2027-01-02'], null, hoy);
    assert.deepEqual(av.map(a => a.date), ['2026-12-26']);
});
prueba('tus bolos que aún salen libres', () => {
    const m = marcasDe([{ date: '2027-01-02', status: 'occupied' }, { date: '2027-01-09', status: 'available' }]);
    assert.deepEqual(sinTachar(['2027-01-16', '2027-01-02', '2027-01-09', '2027-01-16'], m), ['2027-01-09', '2027-01-16']);
});
prueba('lo que se marca es lo que ve quien te pide', () => {
    const av = marcar([], ['2027-01-02'], 'no', hoy), estados = new Map(marcar(av, ['2027-01-09'], 'si', hoy).map(a => [a.date, a.status as string]));
    const h = hojasPara({ hoy, estados });
    assert.equal(h.find(x => x.fecha === '2027-01-02')?.estado, 'ocupado');
    assert.equal(h.find(x => x.fecha === '2027-01-09')?.estado, 'libre');
    assert.equal(comoSeLee('2027-01-02', 'no', 'Boda en Sitges'), 'sábado, 2 de enero, tienes Boda en Sitges, no puedes');
});
console.log(`${n} pruebas`);
