// El titular y el resumen de la página de un bolo. node_modules/.bin/esbuild scripts/bolos/ficha.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { filasDe, queBusca, resumenDe, titularDe } from '../../src/components/detalle-bolo/ficha';
import type { Event } from '../../src/types';

const hoy = new Date('2026-12-24T18:00:00');
const bolo = (x: Partial<Event>): Event => ({ id: 'x', title: 'Cena con jazz', organizerId: 'o', organizerName: 'Nau 9', date: '2027-01-02T21:00', location: 'Calafell', type: 'gig', ...x });
let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };

prueba('dice quién busca, a quién y para cuándo', () => {
    assert.equal(titularDe(bolo({ tags: ['Banda', 'Jazz'], price: 900 }), { hoy }), 'Nau 9 busca una banda para el sábado 2 de enero.');
    assert.equal(titularDe(bolo({ tags: ['DJ'] }), { hoy, mio: true }), 'Buscas un DJ para el sábado 2 de enero.');
    assert.equal(titularDe(bolo({ organizerName: '', tags: ['Banda'] }), { hoy }), 'Se busca una banda para el sábado 2 de enero.');
    assert.equal(titularDe(bolo({ tags: [] }), { hoy }), 'Nau 9 busca músicos para el sábado 2 de enero.');
});
prueba('para un grupo, con día y sin día', () => {
    assert.equal(titularDe(bolo({ title: 'Se busca bajista', para: 'grupo', organizerName: 'Javi' }), { hoy }), 'Javi busca un bajista para su grupo el sábado 2 de enero.');
    assert.equal(titularDe(bolo({ title: 'Se busca batería', para: 'grupo', sinDia: true, organizerName: 'Javi' }), { hoy }), 'Javi busca un batería para su grupo.');
    assert.equal(titularDe(bolo({ title: 'Se busca batería', para: 'grupo', sinDia: true }), { hoy, mio: true }), 'Buscas un batería para tu grupo.');
    assert.match(resumenDe(bolo({ sinDia: true }), { hoy }), /Sin fecha fija\.$/);
});
prueba('manda el título, y los nombres en plural concuerdan', () => {
    const e = bolo({ title: 'Se busca bajista', type: 'grupo', para: 'grupo', organizerName: 'Los del Puerto', tags: ['Bajista', 'Rumba'], location: 'Sala La Fragua, Girona' });
    assert.equal(titularDe(e, { hoy }), 'Los del Puerto buscan un bajista para su grupo el sábado 2 de enero.');
    assert.deepEqual(filasDe(e, hoy).map(x => `${x.etiqueta}: ${x.valor}`), ['Estilos: Rumba']);
    assert.equal(queBusca(bolo({ title: 'Boda en Begur, busco banda', tags: ['DJ'] })), 'banda');
    assert.equal(titularDe(bolo({ title: 'Festival de invierno', tags: ['Flamenco', 'Sonido incluido'] }), { hoy }), 'Nau 9 busca músicos para el sábado 2 de enero.');
});
prueba('lo que ya pasó, en pasado; lo cubierto, cubierto', () => {
    assert.equal(titularDe(bolo({ date: '2026-12-12T21:00', tags: ['Banda'] }), { hoy }), 'Nau 9 buscaba una banda para el sábado 12 de diciembre.');
    assert.equal(titularDe(bolo({ cubierto: true, tags: ['Banda'] }), { hoy }), 'Nau 9 ya tiene banda para el sábado 2 de enero.');
    assert.equal(titularDe(bolo({ cubierto: true, tags: ['Banda'] }), { hoy, mio: true }), 'Ya tienes banda para el sábado 2 de enero.');
});
prueba('una jam no busca: se monta', () => {
    assert.equal(titularDe(bolo({ title: 'Jam de los jueves', type: 'jam', organizerName: 'Sala La Fragua', date: '2027-01-07T21:00' }), { hoy }), 'Sala La Fragua monta una jam el jueves 7 de enero.');
});
prueba('el resumen: hora, sitio, dinero y cuánto queda', () => {
    assert.equal(resumenDe(bolo({ price: 900, tags: ['Negociable'] }), { hoy }), 'A las 21:00 en Calafell. Pagan 900 €, negociable. Quedan 9 días.');
    assert.equal(resumenDe(bolo({ date: '2026-12-25' }), { hoy }), 'En Calafell. El caché se habla. Es mañana.');
    assert.equal(resumenDe(bolo({ price: 1200, detalles: { lugar: 'Masía Can Ribes' } }), { hoy, mio: true }), 'A las 21:00 en Masía Can Ribes, Calafell. Pagas 1.200 €. Quedan 9 días.');
});
prueba('las filas no repiten lo que ya dice el titular', () => {
    const f = filasDe(bolo({ tags: ['Banda', 'Jazz', 'Swing'], detalles: { duracion: '2 pases de 45 min', repertorio: 'Clásicos' } }), hoy);
    assert.deepEqual(f.map(x => x.etiqueta), ['Dura', 'Estilos', 'Repertorio']);
    assert.equal(queBusca(bolo({ tags: ['Banda'] })), 'banda');
});
console.log(`${n} pruebas bien`);
