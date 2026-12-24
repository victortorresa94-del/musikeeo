import assert from 'node:assert/strict';
import { anuncioDe, borradorDe, BORRADORES, categoriaDe, conParametros, decirDia, decirMotivo, EN_BLANCO, eventoDe, faltaDecir, leerPide, otroColor, tituloDe, type Borrador } from '../../src/lib/colgar';
import { titularDe, contestar } from '../../src/components/detalle-bolo/ficha';
import type { Event } from '../../src/types';

let bien = 0;
const prueba = (que: string, f: () => void) => { f(); bien++; console.log(`  ✓ ${que}`); };
const HOY = new Date(2026, 11, 24, 12);       // jueves, Nochebuena
const DE = { uid: 'u1', nombre: 'Nau 9' };
const con = (x: Partial<Borrador>): Borrador => ({ ...EN_BLANCO, ...x });
const evento = (b: Borrador, clase: 'bolo' | 'grupo' = 'bolo') => ({ id: 'e1', ...eventoDe(b, clase, DE, HOY) }) as Event;

prueba('lo que se escribe se queda como se ha dicho', () => {
    assert.deepEqual(leerPide('banda de rumba', HOY), { falta: 'banda', pide: 'una banda de rumba' });
    assert.deepEqual(leerPide('Busco un DJ', HOY), { falta: 'dj', pide: 'un DJ' });
    assert.deepEqual(leerPide('una correa de guitarra', HOY), { falta: 'alquiler', pide: 'una correa de guitarra' });
    assert.deepEqual(leerPide('gaitero', HOY), { falta: '', pide: 'un gaitero' });
    assert.deepEqual(leerPide('altavoces', HOY), { falta: 'altavoces', pide: 'altavoces' });
});
prueba('para una boda, una guitarra es quien la toca; para el grupo puede ser la cosa', () => {
    assert.deepEqual(leerPide('guitarra y cajón', HOY, [], 'bolo'), { falta: 'guitarrista', pide: 'guitarra y cajón' });
    assert.deepEqual(leerPide('piano', HOY, [], 'bolo'), { falta: 'teclista', pide: 'un piano' });
    assert.equal(leerPide('guitarra', HOY, [], 'grupo').falta, 'guitarra');
});
prueba('para qué es, dicho como se dice', () => {
    for (const [a, b] of [['inauguración', 'una inauguración'], ['Mi bar', 'mi bar'], ['Nochevieja', 'Nochevieja'], ['grabar un disco', 'grabar un disco'], ['ensayar', 'ensayar'], ['esta noche', 'esta noche'], ['bar de copas', 'un bar de copas'], ['taller de rumba', 'un taller de rumba'], ['para el vermut', 'el vermut'], ['', '']]) assert.equal(decirMotivo(a), b);
});
prueba('si dice el día y el sitio, se ponen en su hueco', () => {
    assert.deepEqual(leerPide('bajista el sábado en Girona', HOY, ['Girona']), { falta: 'bajista', pide: 'un bajista', dia: '2026-12-26', sinDia: false, donde: 'Girona' });
});
prueba('el titular sale de la frase', () => {
    assert.equal(tituloDe(con({ falta: 'banda', pide: 'una banda de rumba', motivo: 'una boda', donde: 'Sitges, Barcelona' }), 'bolo'), 'Banda de rumba para boda en Sitges');
    assert.equal(tituloDe(con({ falta: 'bajista', pide: 'un bajista', motivo: 'mi grupo de rumba', donde: 'Girona' }), 'grupo'), 'Bajista para grupo de rumba');
    assert.equal(tituloDe(con({ falta: 'bajista', pide: 'un bajista', motivo: 'mi grupo' }), 'grupo'), 'Bajista');
    assert.equal(tituloDe(con({ falta: 'dj', pide: 'un DJ', motivo: 'un cumpleaños', donde: 'Madrid' }), 'bolo'), 'DJ para cumpleaños en Madrid');
    assert.equal(tituloDe(EN_BLANCO, 'bolo'), '');
});
prueba('un bolo se guarda con lo que se ha dicho y nada más', () => {
    const e = evento(con({ falta: 'banda', pide: 'una banda de rumba', motivo: 'una boda', dia: '2027-01-02', hora: '21:00', donde: 'Sitges', precio: 1500, negociable: true, color: 'coral' }));
    assert.equal(e.date, '2027-01-02T21:00');
    assert.equal(e.type, 'Boda / Social');
    assert.deepEqual(e.tags, ['Banda', 'Rumba', 'Negociable']);
    assert.equal(e.price, 1500);
    assert.equal(e.papel, 'coral');
    assert.ok(!('para' in e) && !('sinDia' in e) && !('detalles' in e) && !Object.values(e).includes(undefined as never));
    assert.equal(titularDe(e, { hoy: HOY }), 'Nau 9 busca una banda de rumba para una boda, el sábado 2 de enero.');
});
prueba('sin hora no se inventa una', () => assert.equal(evento(con({ falta: 'dj', pide: 'un DJ', motivo: 'mi bar', dia: '2027-01-02', donde: 'Reus', precio: 0 })).date, '2027-01-02'));
prueba('un «se busca» sin fecha caduca a los 60 días', () => {
    const e = evento(con({ falta: 'bajista', pide: 'un bajista', motivo: 'mi grupo de rumba', sinDia: true, donde: 'Girona', precio: 0 }), 'grupo');
    assert.equal(e.para, 'grupo'); assert.equal(e.sinDia, true); assert.equal(e.date, '2027-02-22'); assert.ok(!('price' in e));
    assert.deepEqual(e.tags, ['Bajista']);
    assert.equal(titularDe(e, { hoy: HOY }), 'Nau 9 busca un bajista para su grupo de rumba.');
    assert.equal(titularDe(e, { hoy: HOY, mio: true }), 'Buscas un bajista para tu grupo de rumba.');
    assert.equal(contestar(e).boton, 'Apuntarme');
});
prueba('lo que falta puede ser una cosa: entonces se contesta que se tiene', () => {
    const e = evento(con({ falta: 'alquiler', pide: 'una correa de guitarra', motivo: 'esta noche', dia: '2026-12-24', donde: 'Barcelona', precio: 5 }), 'grupo');
    assert.equal(e.title, 'Correa de guitarra'); assert.deepEqual(e.tags, ['Correa de guitarra']);
    assert.equal(contestar(e).boton, 'Tengo una');
    assert.equal(titularDe(e, { hoy: HOY }), 'Nau 9 busca una correa de guitarra para esta noche.');
    assert.equal(contestar({ pide: 'altavoces', falta: 'altavoces' }).tira, 'Yo tengo');
    assert.equal(contestar({ pide: 'un estudio', falta: 'estudio' }).tira, 'Tengo uno');
});
prueba('dice qué falta, en el orden de la frase', () => {
    assert.deepEqual(faltaDecir(BORRADORES, 'bolo'), ['que', 'motivo', 'cuando', 'donde', 'cuanto']);
    assert.deepEqual(faltaDecir(BORRADORES, 'grupo'), ['que', 'donde']);
    assert.deepEqual(faltaDecir(BORRADORES, 'equipo'), ['que', 'cuanto', 'donde']);
    assert.deepEqual(faltaDecir({ ...BORRADORES, equipo: { ...BORRADORES.equipo, trato: 'prestamo', cosa: 'Un cable', donde: 'Vic' } }, 'equipo'), []);
});
prueba('se puede retocar: del bolo a la frase y de vuelta', () => {
    const b = con({ falta: 'banda', pide: 'una banda de rumba', motivo: 'una boda', dia: '2027-01-02', hora: '21:00', donde: 'Sitges', precio: 1500, negociable: true, color: 'coral', cuenta: 'En la playa' });
    assert.deepEqual(borradorDe(evento(b)), b);
    const viejo = borradorDe({ id: 'x', title: 'Boda en la playa', organizerId: 'u', organizerName: 'Ana', date: '2027-03-06T12:30', location: 'Tarragona', type: 'Boda / Social', price: 900 }, 'dj');
    assert.equal(viejo.titulo, 'Boda en la playa'); assert.equal(viejo.pide, 'un DJ'); assert.equal(viejo.motivo, 'una boda'); assert.equal(viejo.hora, '12:30');
});
prueba('el muro y el escenario mandan lo que ya se sabe', () => {
    const b = conParametros(BORRADORES, 'grupo', new URLSearchParams('papel=bajo&dia=2027-01-02&donde=Girona'), HOY).grupo;
    assert.equal(b.falta, 'bajista'); assert.equal(b.dia, '2027-01-02'); assert.equal(b.sinDia, false); assert.equal(b.donde, 'Girona');
    assert.equal(conParametros(BORRADORES, 'bolo', new URLSearchParams('dia=2020-01-01'), HOY), BORRADORES);
});
prueba('la web manda la frase entera en la dirección', () => {
    const b = conParametros(BORRADORES, 'bolo', new URLSearchParams({ pide: 'una banda de rumba', motivo: 'mi boda', donde: 'Sitges' }), HOY).bolo;
    assert.deepEqual([b.falta, b.pide, b.motivo, b.donde], ['banda', 'una banda de rumba', 'mi boda', 'Sitges']);
    const n = conParametros(BORRADORES, 'grupo', new URLSearchParams({ falta: 'alquiler', pide: 'una correa', motivo: 'esta noche', donde: 'Sitges' }), HOY).grupo;
    assert.deepEqual([n.falta, n.pide, n.motivo, n.dia, n.sinDia], ['alquiler', 'una correa', 'esta noche', '2026-12-24', false]);
    const e = conParametros(BORRADORES, 'equipo', new URLSearchParams({ cosa: 'mi ampli', trato: 'alquiler', donde: 'Reus' }), HOY).equipo;
    assert.deepEqual([e.cosa, e.trato, e.donde], ['Ampli', 'alquiler', 'Reus']);
});
prueba('cada cartel nuevo sale de otro color', () => {
    for (const n of [0, 0.3, 0.6, 0.99]) assert.notEqual(otroColor('amarillo', n), 'amarillo');
    assert.equal(otroColor('', 0), 'amarillo');
});
prueba('el día, dicho como se dice', () => {
    assert.equal(decirDia({ dia: '2026-12-26', hora: '21:00', sinDia: false }, HOY), 'el sábado 26, a las 21:00');
    assert.equal(decirDia({ dia: '2027-01-02', hora: '', sinDia: false }, HOY), 'el sábado 2 de enero');
    assert.equal(decirDia({ dia: '2027-06-12', hora: '', sinDia: false }, HOY), 'el 12 de junio');
    assert.equal(decirDia({ dia: '2026-12-31', hora: '', sinDia: false }, HOY), 'en Nochevieja');
    assert.equal(decirDia({ dia: '', hora: '', sinDia: true }, HOY), 'cuando sea');
    assert.equal(decirDia({ dia: '', hora: '', sinDia: false }, HOY), '');
});
prueba('la categoría del equipo sale de lo que se escribe', () => {
    for (const [cosa, id] of [['Fender Telecaster 2015', 'guitarras'], ['Ampli Fender Blues Junior', 'pa_sonido'], ['Pie de micro', 'accesorios'], ['Shure SM58', 'recording'], ['Micros para batería', 'recording'], ['Altavoces QSC', 'pa_sonido'], ['Nord Stage 3', 'teclados'], ['Correa de cuero', 'accesorios'], ['Funda de guitarra', 'accesorios'], ['Fender Jazz Bass', 'bajos'], ['Contrabajo 3/4', 'bajos'], ['Cosa rara', 'otros']] as const)
        assert.equal(categoriaDe(cosa), id, cosa);
});
prueba('prestar no tiene precio, y alquilar dice cada cuánto', () => {
    const base = { ...BORRADORES.equipo, cosa: 'PA QSC', donde: 'Badalona', precio: 350 };
    assert.deepEqual([anuncioDe({ ...base, trato: 'prestamo' }, DE, []).price, anuncioDe({ ...base, trato: 'prestamo' }, DE, []).priceUnit], [0, null]);
    assert.deepEqual([anuncioDe({ ...base, trato: 'alquiler' }, DE, []).price, anuncioDe({ ...base, trato: 'alquiler' }, DE, []).priceUnit], [350, 'dia']);
});
console.log(`\n${bien} pruebas bien`);
