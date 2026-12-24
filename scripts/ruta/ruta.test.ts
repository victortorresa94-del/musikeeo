// La ruta (tus fechas en la carretera). Se prueba sola:
//   node_modules/.bin/esbuild scripts/ruta/ruta.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { diaDe, esDeNoche, horarioDe, paradaDeHoy, pueblo, rotuloDe, sitioDe, titularDe, tuRuta } from '../../src/lib/ruta';
import type { Event } from '../../src/types';
import type { Bolo, Repertorio } from '../../src/types/cancionero';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const hoy = new Date('2026-12-24T18:00:00');     // jueves
const base = { creadaEn: '', actualizadaEn: '' };
const bolo = (x: Partial<Bolo>): Bolo => ({ id: 'b1', titulo: 'Boda en Sitges', fecha: '2026-12-26', horario: [], sets: [], ...base, ...x });
const rep = (x: Partial<Repertorio>): Repertorio => ({ id: 'r1', nombre: 'Lady Jarana · Pallejà 12:30', fecha: '2026-12-27', canciones: ['a'], ...base, ...x });
const ev = (x: Partial<Event>): Event => ({ id: 'e1', title: 'Rumba para la verbena', organizerId: 'sala', organizerName: 'La Fragua', date: '2027-01-02T21:00', location: 'Girona', type: 'gig', ...x });

prueba('sin nada apuntado: los seis sábados que vienen y Nochevieja, libres', () => {
    const r = tuRuta({ hoy });
    assert.deepEqual(r.map(f => f.dia), ['2026-12-26', '2026-12-31', '2027-01-02', '2027-01-05', '2027-01-09', '2027-01-16', '2027-01-23', '2027-01-30']);
    assert.ok(r.every(f => f.clase === 'libre' && !f.encajan.length));
    assert.equal(titularDe(r[1], hoy), 'Nochevieja, libre');
    assert.equal(paradaDeHoy(r), 0);
});
prueba('lo tuyo ocupa su día y la furgoneta se para ahí', () => {
    const r = tuRuta({ hoy, bolos: [bolo({ fecha: '2027-01-09', sets: [{ repertorioId: 'r1' }] })], repertorios: [rep({})] });
    assert.equal(r[paradaDeHoy(r)].titulo, 'Boda en Sitges');
    assert.ok(!r.some(f => f.clase === 'set'), 'un repertorio que ya va en un bolo no sale dos veces');
    assert.equal(r.filter(f => f.dia === '2027-01-09').length, 1);
});
prueba('un repertorio con fecha es una parada, con su hora', () => {
    const r = tuRuta({ hoy, repertorios: [rep({})] });
    const f = r.find(x => x.clase === 'set')!;
    assert.deepEqual([f.titulo, f.hora, f.dia], ['Lady Jarana · Pallejà', '12:30', '2026-12-27']);
});
prueba('los bolos abiertos caen en su día libre; el viernes solo sale si hay algo', () => {
    const r = tuRuta({ hoy, abiertos: [ev({}), ev({ id: 'e2', date: '2027-01-08' }), ev({ id: 'e3', organizerId: 'yo' }), ev({ id: 'e4', title: 'Técnico de sonido', date: '2027-01-02' })], yo: 'yo' });
    assert.deepEqual(r.find(f => f.dia === '2027-01-02')!.encajan.map(e => e.id), ['e1']);
    assert.ok(r.some(f => f.dia === '2027-01-08' && f.clase === 'libre'));
    assert.equal(r[paradaDeHoy(r)].dia, '2027-01-02', 'sin fechas tuyas, se para donde hay bolos');
    assert.deepEqual(tuRuta({ hoy, abiertos: [ev({ id: 'e4', title: 'Técnico de sonido', date: '2027-01-02' })], modo: 'provider' }).find(f => f.dia === '2027-01-02')!.encajan.length, 1);
});
prueba('lo que ya pasó: las dos últimas, a la izquierda', () => {
    const r = tuRuta({ hoy, bolos: ['2026-11-01', '2026-11-14', '2026-12-12', '2026-08-01'].map((fecha, i) => bolo({ id: `p${i}`, fecha })) });
    assert.deepEqual(r.slice(0, 2).map(f => f.dia), ['2026-11-14', '2026-12-12']);
    assert.ok(r[0].pasada && !r[2].pasada);
});
prueba('los bolos de otros: aceptado y pendiente sí, rechazado no', () => {
    const r = tuRuta({ hoy, apuntados: [{ evento: ev({}), estado: 'accepted' }, { evento: ev({ id: 'e5', date: '2027-01-09' }), estado: 'rejected' }] });
    assert.equal(r.filter(f => f.clase === 'apuntado').length, 1);
    assert.equal(titularDe(r.find(f => f.clase === 'apuntado')!, hoy), 'Sábado 2 de enero, Girona');
});
prueba('qué sitio es cada fecha', () => {
    assert.deepEqual([sitioDe('Boda en el Hotel Casa Fuster'), sitioDe('Vermut en la terraza'), sitioDe('Fiesta', 'Plaza Mayor'), sitioDe('Ensayo'), sitioDe('Grabación del disco'), sitioDe('Los de siempre')], ['boda', 'bar', 'plaza', 'local', 'estudio', 'bar']);
});
prueba('el pueblo de un bolo, y si no se sabe, no se inventa', () => {
    assert.deepEqual([pueblo('Masía Can Ribes, Sitges'), pueblo('Plaça del Sol, Barcelona'), pueblo('Sala Apolo', 'Carrer Nou de la Rambla 113, 08004 Barcelona, España'), pueblo('Can Roca', '', 'Boda en Sitges'), pueblo('', '', "Fiesta en L'Hospitalet"), pueblo('La Fragua', '', 'Jazz en la terraza'), pueblo('La Fragua')],
        ['Sitges', 'Barcelona', 'Barcelona', 'Sitges', "L'Hospitalet", '', '']);
});
prueba('lo que ya has pasado a tus bolos no sale dos veces', () => {
    const r = tuRuta({ hoy, bolos: [bolo({ titulo: 'Rumba para la verbena', fecha: '2027-01-02' })], apuntados: [{ evento: ev({}), estado: 'accepted' }] });
    assert.equal(r.filter(f => f.dia === '2027-01-02').length, 1);
});
prueba('cómo se dice', () => {
    const [sab] = tuRuta({ hoy, bolos: [bolo({ horario: [{ hora: '17:00', que: 'Llegada' }], sets: [{ repertorioId: 'x', hora: '21:00' }] })] });
    assert.equal(rotuloDe(sab, hoy), 'SÁB 26');
    assert.equal(diaDe(sab, hoy), 'Sábado');
    assert.equal(titularDe(sab, hoy), 'Sábado, Boda en Sitges');
    assert.deepEqual(horarioDe(sab), [{ hora: '17:00', que: 'Llegada' }, { hora: '21:00', que: 'Concierto' }]);
    assert.equal(rotuloDe({ ...sab, dia: '2027-02-13' }, hoy), 'SÁB 13 FEB');
});
prueba('de día y de noche, según el mes', () => {
    assert.deepEqual([esDeNoche(new Date('2026-12-24T19:00')), esDeNoche(new Date('2026-06-24T20:00')), esDeNoche(new Date('2026-06-24T23:00')), esDeNoche(new Date('2026-12-24T12:00'))], [true, false, true, false]);
});
console.log(`${n} pruebas bien`);
