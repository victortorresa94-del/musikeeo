import assert from 'node:assert/strict';
import { boloDeHoy, enPalabras, esElDia, momentoDe, pasoDe, setDeAhora } from '../../src/lib/elDia';
import { deBolo, horarioDe, type Fecha } from '../../src/lib/misBolos';
import type { Bolo, Repertorio } from '../../src/types/cancionero';

let bien = 0;
const prueba = (que: string, f: () => void) => { f(); bien++; console.log(`  ✓ ${que}`); };
const a = (s: string) => new Date(`${s}:00`);
const bolo = (x: Partial<Bolo> = {}): Bolo => ({ id: 'b', titulo: 'Boda en Sitges', fecha: '2026-12-26', horario: [{ hora: '17:00', que: 'Llegada' }, { hora: '18:30', que: 'Prueba' }, { hora: '21:00', que: 'Concierto' }], sets: [], creadaEn: '', actualizadaEn: '', ...x });
const de = (x: Partial<Bolo> = {}) => deBolo(bolo(x), a('2026-12-26T12:00'));

prueba('el día del bolo, y la madrugada siguiente si es de noche', () => {
    const f = de();
    assert.equal(esElDia(f, a('2026-12-26T00:10')), true);
    assert.equal(esElDia(f, a('2026-12-27T01:30')), true, 'a la una y media sigues en el bolo');
    assert.equal(esElDia(f, a('2026-12-27T06:00')), false);
    assert.equal(esElDia(f, a('2026-12-25T23:59')), false);
    assert.equal(esElDia(de({ horario: [{ hora: '12:30', que: 'Vermut' }] }), a('2026-12-27T01:30')), false, 'el de mediodía ya acabó');
    assert.equal(esElDia({ ...f, clase: 'apuntado', estado: 'pending' } as Fecha, a('2026-12-26T12:00')), false);
    assert.equal(esElDia({ ...f, clase: 'apuntado', estado: 'accepted' } as Fecha, a('2026-12-26T12:00')), true);
});
prueba('con dos bolos el mismo día, el que no ha terminado', () => {
    const r = [de({ horario: [{ hora: '12:30', que: 'Concierto' }] }), de({ id: 'c' })];
    assert.equal(boloDeHoy(r, a('2026-12-26T11:00')), r[0]);
    assert.equal(boloDeHoy(r, a('2026-12-26T13:00')), r[0], 'tocando el primero');
    assert.equal(boloDeHoy(r, a('2026-12-26T15:00')), r[1]);
    assert.equal(boloDeHoy(r, a('2026-12-24T15:00')), undefined);
});
prueba('cuánto falta', () => {
    const f = de(), h = horarioDe(f), frase = (s: string, tocas = true) => momentoDe(f, h, a(s), tocas).frase;
    assert.equal(frase('2026-12-26T17:40'), 'Tocas en 3 h 20 min');
    assert.equal(frase('2026-12-26T20:00'), 'Tocas en 1 hora');
    assert.equal(frase('2026-12-26T20:15'), 'Tocas en 45 minutos');
    assert.equal(frase('2026-12-26T20:59'), 'Tocas en 1 minuto');
    assert.equal(frase('2026-12-26T21:00'), 'Te toca');
    assert.equal(frase('2026-12-26T23:30'), 'Bolo hecho');
    assert.equal(frase('2026-12-26T20:15', false), 'Empieza en 45 minutos');
    assert.equal(momentoDe(de({ horario: [] }), [], a('2026-12-26T20:15')).frase, 'Hoy tocas');
    assert.equal(enPalabras(120), '2 horas');
});
prueba('si se sabe hasta cuándo, hasta entonces; también pasada la medianoche', () => {
    const f = de({ horario: [{ hora: '22:30', que: 'Concierto', hasta: '1:00' }] }), h = horarioDe(f);
    assert.equal(momentoDe(f, h, a('2026-12-27T00:40')).fase, 'ya');
    assert.equal(momentoDe(f, h, a('2026-12-27T01:05')).fase, 'hecho');
});
prueba('por dónde vais en el horario', () => {
    const f = de(), h = horarioDe(f), paso = (s: string) => pasoDe(h, f, a(s));
    assert.deepEqual(paso('2026-12-26T12:00'), { pasadas: [false, false, false], ahora: 0 });
    assert.deepEqual(paso('2026-12-26T17:20'), { pasadas: [false, false, false], ahora: 0 }, 'acabáis de llegar');
    assert.deepEqual(paso('2026-12-26T18:10'), { pasadas: [true, false, false], ahora: 1 }, 'la prueba es dentro de nada');
    assert.deepEqual(paso('2026-12-26T21:30'), { pasadas: [true, true, false], ahora: 2 });
});
prueba('el set que hay que abrir', () => {
    const r = (id: string) => ({ id, nombre: id, canciones: ['x'] }) as unknown as Repertorio, f = de();
    const sets = [{ hora: '12:30', r: r('vermut') }, { hora: '21:00', r: r('noche') }];
    assert.equal(setDeAhora(sets, f, a('2026-12-26T10:00')), 0);
    assert.equal(setDeAhora(sets, f, a('2026-12-26T14:00')), 0);
    assert.equal(setDeAhora(sets, f, a('2026-12-26T20:10')), 1);
    assert.equal(setDeAhora([{ hora: '', r: r('solo') }], f, a('2026-12-26T20:10')), 0);
});
console.log(`\n${bien} pruebas bien`);
