// Mis bolos: tus fechas, juntas y por orden. Se prueba sola:
//   node_modules/.bin/esbuild scripts/bolos/misBolos.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { diaDe, faltan, horarioDe, paginaDe, paraTusDiasLibres, pueblo, setsDe, sitioDe, tusFechas } from '../../src/lib/misBolos';
import type { Event } from '../../src/types';
import type { Bolo, Repertorio } from '../../src/types/cancionero';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const hoy = new Date('2026-12-24T18:00:00');     // jueves
const base = { creadaEn: '', actualizadaEn: '' };
const bolo = (x: Partial<Bolo>): Bolo => ({ id: 'b1', titulo: 'Boda en Sitges', fecha: '2026-12-26', horario: [], sets: [], ...base, ...x });
const rep = (x: Partial<Repertorio>): Repertorio => ({ id: 'r1', nombre: 'Lady Jarana · Pallejà 12:30', fecha: '2026-12-27', canciones: ['a'], ...base, ...x });
const ev = (x: Partial<Event>): Event => ({ id: 'e1', title: 'Rumba para la verbena', organizerId: 'sala', organizerName: 'La Fragua', date: '2027-01-02T21:00', location: 'Girona', type: 'gig', ...x });

prueba('sin nada apuntado, nada', () => assert.deepEqual(tusFechas({ hoy }), { vienen: [], pasadas: [] }));
prueba('por orden, y un repertorio que ya va en un bolo no sale dos veces', () => {
    const { vienen } = tusFechas({ hoy, bolos: [bolo({ id: 'b2', fecha: '2027-01-09', sets: [{ repertorioId: 'r1' }] }), bolo({})], repertorios: [rep({}), rep({ id: 'r2', nombre: 'Vermut 13:00', fecha: '2026-12-26' })] });
    assert.deepEqual(vienen.map(f => f.id), ['set_r2', 'bolo_b1', 'bolo_b2'], 'el que tiene hora, antes que el que no');
});
prueba('un repertorio con fecha es un bolo, con su hora', () => {
    const [f] = tusFechas({ hoy, repertorios: [rep({})] }).vienen;
    assert.deepEqual([f.titulo, f.hora, f.dia, f.clase], ['Lady Jarana · Pallejà', '12:30', '2026-12-27', 'set']);
    assert.deepEqual(setsDe(f, []).map(s => [s.r.id, s.hora]), [['r1', '12:30']]);
});
prueba('para tus días libres: los que te van y no caen en un día ocupado', () => {
    const { vienen } = tusFechas({ hoy, bolos: [bolo({ fecha: '2027-01-08' })] });
    const abiertos = [ev({ date: '2027-01-15' }), ev({ id: 'e2', date: '2027-01-08' }), ev({ id: 'e3', organizerId: 'yo' }), ev({ id: 'e4', title: 'Técnico de sonido' }), ev({ id: 'e5' }), ev({ id: 'e6', cubierto: true }), ev({ id: 'e7', date: '2026-12-20' })];
    assert.deepEqual(paraTusDiasLibres({ hoy, vienen, abiertos, yo: 'yo' }).map(e => e.id), ['e5', 'e1'], 'del más cercano al más lejano');
    assert.deepEqual(paraTusDiasLibres({ hoy, vienen, abiertos, yo: 'yo', modo: 'provider' }).map(e => e.id), ['e4']);
});
prueba('lo que ya pasó, aparte y lo último primero', () => {
    const { vienen, pasadas } = tusFechas({ hoy, bolos: ['2026-11-01', '2026-11-14', '2026-12-12', '2026-12-24'].map((fecha, i) => bolo({ id: `p${i}`, fecha })) });
    assert.deepEqual(pasadas.map(f => f.dia), ['2026-12-12', '2026-11-14', '2026-11-01']);
    assert.deepEqual(vienen.map(f => f.dia), ['2026-12-24'], 'el de hoy aún viene');
});
prueba('los bolos de otros: aceptado y pendiente sí, rechazado no; sin contestar y pasado, tampoco', () => {
    const { vienen, pasadas } = tusFechas({ hoy, apuntados: [{ evento: ev({}), estado: 'accepted' }, { evento: ev({ id: 'e5', date: '2027-01-09' }), estado: 'rejected' }, { evento: ev({ id: 'e6', date: '2027-01-10' }), estado: 'pending' }, { evento: ev({ id: 'e7', date: '2026-12-12' }), estado: 'pending' }] });
    assert.deepEqual(vienen.map(f => f.id), ['evento_e1', 'evento_e6']);
    assert.equal(pasadas.length, 0);
});
prueba('a dónde lleva cada uno', () => {
    const { vienen } = tusFechas({ hoy, yo: 'yo', bolos: [bolo({})], publicados: [ev({ id: 'mio', organizerId: 'yo', date: '2026-12-28' })], apuntados: [{ evento: ev({}), estado: 'accepted' }, { evento: ev({ id: 'e6', date: '2027-01-10' }), estado: 'pending' }] });
    assert.deepEqual(vienen.map(paginaDe), ['/mis-bolos/bolo_b1', '/eventos/mio', '/mis-bolos/evento_e1', '/eventos/e6']);
});
prueba('qué sitio es cada fecha', () => {
    assert.deepEqual([sitioDe('Boda en el Hotel Casa Fuster'), sitioDe('Vermut en la terraza'), sitioDe('Fiesta', 'Plaza Mayor'), sitioDe('Ensayo'), sitioDe('Grabación del disco'), sitioDe('Los de siempre')], ['boda', 'bar', 'plaza', 'local', 'estudio', 'bar']);
});
prueba('el pueblo de un bolo, y si no se sabe, no se inventa', () => {
    assert.deepEqual([pueblo('Masía Can Ribes, Sitges'), pueblo('Plaça del Sol, Barcelona'), pueblo('Sala Apolo', 'Carrer Nou de la Rambla 113, 08004 Barcelona, España'), pueblo('Can Roca', '', 'Boda en Sitges'), pueblo('', '', "Fiesta en L'Hospitalet"), pueblo('La Fragua', '', 'Jazz en la terraza'), pueblo('La Fragua')],
        ['Sitges', 'Barcelona', 'Barcelona', 'Sitges', "L'Hospitalet", '', '']);
});
prueba('lo que ya has pasado a tus bolos no sale dos veces', () => {
    const { vienen } = tusFechas({ hoy, bolos: [bolo({ titulo: 'Rumba para la verbena', fecha: '2027-01-02' })], apuntados: [{ evento: ev({}), estado: 'accepted' }] });
    assert.deepEqual(vienen.map(f => f.id), ['bolo_b1']);
});
prueba('cómo se dice', () => {
    const [sab] = tusFechas({ hoy, bolos: [bolo({ horario: [{ hora: '17:00', que: 'Llegada' }], sets: [{ repertorioId: 'x', hora: '21:00' }] })] }).vienen;
    assert.deepEqual([diaDe(sab, hoy), diaDe({ ...sab, dia: '2027-02-13' }, hoy), diaDe({ ...sab, dia: '2026-12-25' }, hoy)], ['Sábado', 'Sábado 13 de febrero', 'Mañana']);
    assert.deepEqual(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-23', '2026-12-14'].map(dia => faltan({ ...sab, dia }, hoy)), ['Es hoy', 'Es mañana', 'Quedan 2 días', 'Fue ayer', 'Hace 10 días']);
    assert.deepEqual(horarioDe(sab), [{ hora: '17:00', que: 'Llegada' }, { hora: '21:00', que: 'Concierto' }]);
});
console.log(`${n} pruebas bien`);
