import assert from 'node:assert/strict';
import { aBorrador, aPropuesta, borradorDe, comoVa, conApuntado, deAhora, EN_BLANCO, enMarcha, huboTrato, leerCharla, leerFecha, leerHora, leerPrecio, loHablado, mismoSobre, pasosDe, preguntasDe, queFalta, sobreAnuncio, sobreBolo, sobreFecha, turnoDe, type Conversacion } from '../../src/lib/trato';
import { resumenPropuesta } from '../../src/lib/propuesta';
import type { ChatMessage, Event, Listing } from '../../src/types';

let bien = 0;
const prueba = (que: string, f: () => void) => { f(); bien++; console.log(`  ✓ ${que}`); };
const hoy = new Date(2026, 11, 24, 12);        // jueves
const dice = (text: string, x: Partial<ChatMessage> = {}): ChatMessage => ({ id: Math.random().toString(36), senderId: 'marc', text, timestamp: hoy.getTime(), ...x });

prueba('el día, contado desde que se escribió', () => {
    assert.equal(leerFecha('Sería el sábado en Sitges', hoy), '2026-12-26');
    assert.equal(leerFecha('el sábado 9 de enero', hoy), '2027-01-09');
    assert.equal(leerFecha('Tengo libre el sábado 9', hoy), '2027-01-09');
    assert.equal(leerFecha('el 26/12 no, mejor otro', hoy), '2026-12-26');
    assert.equal(leerFecha('14 enero', hoy), '2027-01-14');
    assert.equal(leerFecha('para Nochevieja', hoy), '2026-12-31');
    assert.equal(leerFecha('¿Mañana puedes?', hoy), '2026-12-25');
    assert.equal(leerFecha('esta noche', hoy), '2026-12-24');
});
prueba('lo que no es un día no se lee', () => {
    for (const t of ['Montamos por la mañana', 'a las 10 de la mañana', 'Ya te digo algo', 'toco 2 pases', 'los sábados suelo tocar', '31/2']) assert.equal(leerFecha(t, hoy), '', t);
});
prueba('la hora, como se dice', () => {
    assert.equal(leerHora('Empezamos a las 9 y media'), '21:30');
    assert.equal(leerHora('a las nueve de la noche'), '21:00');
    assert.equal(leerHora('a las 10 de la mañana'), '10:00');
    assert.equal(leerHora('Prueba a las 19:30'), '19:30');
    assert.equal(leerHora('sobre las 8 menos cuarto'), '19:45');
    assert.equal(leerHora('a la una'), '13:00');
    assert.equal(leerHora('12:30'), '12:30');
    assert.equal(leerHora('09:30 en la puerta'), '09:30');
    assert.equal(leerHora('empezamos 21h'), '21:00');
    for (const t of ['son 12.50 €', 'cobro 600 €', 'llevo 20 años', 'a las chicas les gusta']) assert.equal(leerHora(t), '', t);
});
prueba('el precio', () => {
    assert.equal(leerPrecio('Lo hago por 600 €'), '600');
    assert.equal(leerPrecio('serían 1.200 euros con sonido'), '1200');
    assert.equal(leerPrecio('350€'), '350');
    assert.equal(leerPrecio('tengo 25 años'), '');
});
prueba('manda lo último que se ha dicho', () => {
    assert.deepEqual(leerCharla([dice('Pagamos 400 €, el sábado'), dice('¿Podrían ser 500 €?'), dice('Vale. A las nueve')]), { cache: '500', hora: '21:00', fecha: '2026-12-26' });
    assert.deepEqual(leerCharla([dice('Hola')]), {});
});
const boda = { id: 'b1', title: 'Boda en Sitges ', date: '2027-01-09T21:00', location: 'Sitges, Barcelona', price: 400, detalles: { lugar: 'Masía Can Ribes' }, organizerId: 'yo' } as unknown as Event;
prueba('el papel manda en el día y el sitio; lo hablado, en el precio', () => {
    const s = sobreBolo(boda);
    assert.deepEqual(s, { clase: 'bolo', id: 'b1', titulo: 'Boda en Sitges', fecha: '2027-01-09', hora: '21:00', sitio: 'Masía Can Ribes, Sitges', precio: 400 });
    assert.deepEqual(borradorDe(s, { cache: '500', fecha: '2026-12-26' }, hoy), { ...EN_BLANCO, que: 'Boda en Sitges', fecha: '2027-01-09', hora: '21:00', sitio: 'Masía Can Ribes, Sitges', cache: '500' });
    assert.equal(sobreBolo({ ...boda, sinDia: true } as Event).fecha, undefined);
    for (const [t, q] of [['Boda en Begur, busco banda', 'Boda en Begur'], ['Vermut musical (se busca dúo)', 'Vermut musical'], ['Busco bajista', 'Busco bajista'], ['Noche de faltas y sobras', 'Noche de faltas y sobras']]) assert.equal(sobreBolo({ ...boda, title: t } as Event).titulo, q);
    assert.equal(borradorDe({ ...s, fecha: '2026-11-01' }, {}, hoy).fecha, '');        // ya pasó
});
prueba('lo que se presta es gratis y puede no tener sitio', () => {
    const l = { id: 'l1', title: 'Correa  de guitarra', type: 'prestamo', userLocation: 'Girona, España', price: 0 } as unknown as Listing, s = sobreAnuncio(l, '2026-12-26');
    assert.equal(s.precio, 0);
    const b = borradorDe(s, {}, hoy);
    assert.equal(queFalta(b, true, hoy), '');
    assert.equal(resumenPropuesta(aPropuesta(b, true)), 'Sáb 26 dic. Girona. Gratis');
    assert.equal(queFalta({ ...b, sitio: '' }, true, hoy), '');
    assert.equal(sobreFecha({ titulo: 'Bajista' }), undefined);
});
prueba('para proponerlo hace falta día, sitio y caché', () => {
    const b = { ...EN_BLANCO, fecha: '2027-01-09', sitio: 'La Fragua', cache: '1.200,50' };
    assert.equal(queFalta(EN_BLANCO, false, hoy), 'fecha');
    assert.equal(queFalta({ ...b, fecha: '2026-12-01' }, false, hoy), 'fecha');
    assert.equal(queFalta({ ...b, sitio: '' }, false, hoy), 'sitio');
    assert.equal(queFalta({ ...b, cache: '0' }, false, hoy), 'cache');
    assert.equal(queFalta(b, false, hoy), '');
    assert.deepEqual(aPropuesta(b, false), { fecha: '2027-01-09', sitio: 'La Fragua', cache: 1200.5 });
    assert.equal(aBorrador(aPropuesta(b, false)).cache, '1200,5');
});
prueba('lo hablado da para un trato cuando hay día, sitio y precio', () => {
    const s = { clase: 'fecha' as const, titulo: 'Bajista', sitio: 'Sitges' };
    assert.equal(loHablado(s, [dice('¿El sábado por 200 €?', { senderId: 'yo' })], 'yo', hoy), null);        // aún no ha contestado
    assert.equal(loHablado(s, [dice('El sábado puedo')], 'yo', hoy), null);
    assert.deepEqual(loHablado(s, [dice('El sábado a las nueve, por 200 €')], 'yo', hoy), { que: 'Bajista', fecha: '2026-12-26', hora: '21:00', sitio: 'Sitges', cache: 200 });
});
prueba('nadie cierra su propia propuesta', () => {
    const p = dice('x', { id: 'p1', senderId: 'yo', tipo: 'propuesta', propuesta: { fecha: '2027-01-09', sitio: 'La Fragua', cache: 600 } });
    assert.equal(comoVa([dice('hola')], 'yo').estado, 'nada');
    assert.equal(comoVa([p], 'yo').estado, 'espera-suya');
    assert.equal(comoVa([p], 'marc').estado, 'espera-mia');
    assert.equal(comoVa([p, dice('', { senderId: 'yo', tipo: 'respuesta', propuestaId: 'p1', aceptada: true })], 'yo').estado, 'espera-suya');
    const si = [p, dice('', { tipo: 'respuesta', propuestaId: 'p1', aceptada: true })];
    assert.equal(comoVa(si, 'yo').estado, 'hecho');
    assert.equal(huboTrato(si), true);
    assert.equal(comoVa([...si, { ...p, id: 'p2', senderId: 'marc' }], 'yo').estado, 'espera-mia');        // otro trato
    assert.equal(comoVa([p, dice('', { tipo: 'respuesta', propuestaId: 'p1', aceptada: false })], 'yo').estado, 'no');
});
prueba('cómo va, paso a paso, como un pedido', () => {
    const va = (ms: ChatMessage[], yo = 'marc') => pasosDe(ms, yo, 'Laia', { clase: 'bolo', id: 'b', titulo: 'Boda', fecha: '2026-12-26' }, hoy).map(p => `${p.hecho ? '✓' : '·'} ${p.dice}`);
    const uno = dice('¡Hola! ¿Te va bien?'), dos = dice('Sí', { senderId: 'laia' });
    assert.deepEqual(va([]), ['· Escríbele', '· Que conteste Laia', '· Cerrar día, sitio y precio', '· El bolo, sábado 26 de diciembre']);
    assert.deepEqual(va([uno]).slice(0, 2), ['✓ Enviado', '· Que conteste Laia']);
    assert.deepEqual(va([dos]).slice(0, 2), ['✓ Laia te ha escrito', '· Te toca contestar']);
    const p = dice('Propuesta', { senderId: 'laia', tipo: 'propuesta', id: 'p', propuesta: { fecha: '2027-01-02', sitio: 'Begur', cache: 600 } }), si = dice('Sí', { tipo: 'respuesta', propuestaId: 'p', aceptada: true });
    assert.equal(va([uno, dos, p])[2], '· Laia te propone un trato');
    assert.deepEqual(va([uno, dos, p, si]).slice(1), ['✓ Laia ha contestado', '✓ Trato hecho', '· El bolo, sábado 2 de enero']);
});
prueba('a quién le toca', () => {
    const c = (text: string, senderId = 'marc', x = {}) => ({ lastMessage: { text, senderId, timestamp: 1 }, ...x });
    assert.equal(turnoDe(c('Hola'), 'yo', true), 'toca');
    assert.equal(turnoDe(c('Perfecto, gracias'), 'yo', false), 'hablando');
    assert.equal(turnoDe(c('¿A qué hora?'), 'yo', false), 'toca');
    assert.equal(turnoDe(c('¿A qué hora?', 'yo'), 'yo', false), 'hablando');
    assert.equal(turnoDe(c('Allí estaré', 'marc', { contactoLibre: true }), 'yo', false), 'hecho');
    assert.equal(turnoDe({}, 'yo', false), 'hablando');
});
prueba('un pedido nuevo empieza de cero, aunque ya hubiera un trato', () => {
    const m = (id: string, senderId: string, timestamp: number, x = {}) => ({ id, senderId, timestamp, text: id, read: true, ...x });
    const trato = { fecha: '2027-01-02', sitio: 'Sitges', cache: 200 };
    const todo = [m('hola', 'yo', 10), m('p1', 'yo', 20, { tipo: 'propuesta', propuesta: trato }), m('si', 'laia', 30, { tipo: 'respuesta', propuestaId: 'p1', aceptada: true }), m('otra', 'laia', 60)] as ChatMessage[];
    const nuevo = { ...sobreFecha({ titulo: 'Boda', fecha: '2027-01-16' })!, de: 'laia', desde: 55 };
    assert.equal(comoVa(todo, 'yo').estado, 'hecho');
    assert.deepEqual(deAhora(todo, nuevo).map(x => x.id), ['otra']);
    assert.equal(comoVa(deAhora(todo, nuevo), 'yo').estado, 'nada');
    assert.equal(huboTrato(todo), true);        // y los teléfonos siguen a la vista
    const c = { lastMessage: { text: 'Hola', senderId: 'yo', timestamp: 60 }, contactoLibre: true, tratoEl: 20 };
    assert.equal(turnoDe({ ...c, sobre: nuevo }, 'yo', false), 'hablando');
    assert.equal(turnoDe({ ...c, tratoEl: 70, sobre: nuevo }, 'yo', false), 'hecho');
    assert.equal(turnoDe(c, 'yo', false), 'hecho');
});
prueba('la conversación empieza por lo que dijo al apuntarse', () => {
    const m = (id: string, senderId: string, timestamp: number) => ({ id, senderId, timestamp, text: id, read: true }) as ChatMessage, hoy2 = new Date(2026, 11, 24);
    const a = { applicantId: 'javi', status: 'pending', message: ' Tengo un trío de rumba. ', createdAt: { seconds: 20 } }, sobre = { ...sobreBolo(boda), de: 'laia', desde: 30_000 };
    const pasos = (ms: ChatMessage[], yo: string, el: string) => pasosDe(ms, yo, el, sobre, hoy2).slice(0, 2).map(x => `${x.hecho ? '✓' : '·'} ${x.dice}`);
    const solo = conApuntado([], a);
    assert.deepEqual(solo.map(x => [x.tipo, x.senderId, x.text]), [['apuntado', 'javi', 'Tengo un trío de rumba.']]);
    assert.deepEqual(pasos(deAhora(solo, sobre), 'laia', 'Javi'), ['✓ Javi se ha apuntado', '· Te toca contestar']);
    assert.deepEqual(pasos(solo, 'javi', 'Laia'), ['✓ Te has apuntado', '· Que conteste Laia']);
    // Lo de antes queda arriba; lo suyo, en su sitio y contando para lo de ahora
    const todo = conApuntado([m('de otra cosa', 'laia', 10_000), m('hola', 'laia', 40_000)], { ...a, status: 'accepted' });
    assert.deepEqual(todo.map(x => x.id), ['de otra cosa', 'apuntado', 'hola']);
    assert.deepEqual(deAhora(todo, sobre).map(x => x.id), ['apuntado', 'hola']);
    assert.deepEqual(pasos(deAhora(todo, sobre), 'laia', 'Javi'), ['✓ Javi se ha apuntado', '✓ Le has dicho que sí']);
    assert.deepEqual(pasos(deAhora(todo, sobre), 'javi', 'Los de Laia'), ['✓ Te has apuntado', '✓ Los de Laia te han dicho que sí']);
    assert.deepEqual(conApuntado(solo.slice(0, 0), null), []);
    assert.deepEqual(conApuntado([], { ...a, createdAt: null }), []);        // aún sin cobertura
});
prueba('lo que se pregunta siempre, sin repetirlo', () => {
    assert.deepEqual(preguntasDe(sobreBolo(boda), false, 'musician', ['¿Que equipo hay en el sitio?']), ['¿A qué hora se monta?', '¿Cuánto rato hay que tocar?', '¿Se cobra ese mismo día?']);
    // A quien se ha apuntado a tu bolo no se le pregunta si está libre, ni cuánto cobra si ya dijiste cuánto pagas
    assert.deepEqual(preguntasDe(sobreBolo({ ...boda, price: 900 }), true, 'musician', []), ['¿Llevas tu propio equipo?', '¿A qué hora puedes llegar?', '¿Tienes algún vídeo en directo?']);
    // Quien pide de una carta pregunta lo suyo, aunque también sea músico; a quien se lo piden le falta saber dónde
    const pedido = sobreFecha({ titulo: 'Boda', fecha: '2027-01-16', precio: 900 }), dicho = ['¿Tienes libre el sábado 16 de enero? Me interesa «Boda» (900 €).'];
    assert.deepEqual(preguntasDe(pedido, true, 'musician', dicho), ['¿Llevas tu propio equipo?', '¿A qué hora puedes llegar?', '¿Tienes algún vídeo en directo?']);
    assert.deepEqual(preguntasDe(pedido, false, 'musician', []), ['¿Dónde es?', '¿Qué equipo hay en el sitio?', '¿A qué hora se monta?']);
    assert.equal(preguntasDe({ ...pedido!, sitio: 'Sitges' }, false, 'musician', [])[0], '¿Qué equipo hay en el sitio?');
    assert.equal(preguntasDe(undefined, undefined, 'organizer', ['¿Tienes libre el 3?'])[0], '¿Cuánto cobras?');
    assert.ok(preguntasDe(undefined, undefined, 'provider', []).includes('¿Cuántos músicos son?'));
    assert.equal(preguntasDe(undefined, undefined, 'provider', [])[0], '¿Qué equipo hay en el sitio?');
});
prueba('de qué se habla, el mismo papel', () => {
    // Firestore devuelve las claves en otro orden, y quién lo pide no cambia de qué se habla
    assert.equal(mismoSobre(sobreFecha({ titulo: 'Boda', fecha: '2027-01-16', precio: 900 }), { precio: 900, fecha: '2027-01-16', desde: 5, de: 'laia', titulo: 'Boda', clase: 'fecha' }), true);
    assert.equal(mismoSobre(sobreFecha({ titulo: 'Boda', fecha: '2027-01-16' }), sobreFecha({ titulo: 'Boda', fecha: '2027-01-23' })), false);
    assert.equal(mismoSobre(sobreBolo(boda), { ...sobreBolo(boda) }), true);
    assert.equal(mismoSobre(undefined, sobreBolo(boda)), false);
    assert.equal(mismoSobre({ clase: 'fecha', titulo: 'Bajista', fecha: '2027-01-02' }, { clase: 'fecha', titulo: 'Bajista', fecha: '2027-01-09' }), false);
});
prueba('lo que está en marcha, como se ve un pedido', () => {
    const ayer = hoy.getTime() - 86_400_000, mio = { ...sobreFecha({ titulo: 'Boda', fecha: '2027-01-16', precio: 900 })!, de: 'yo', desde: ayer };
    const c = (senderId: string, x: Partial<Conversacion> = {}, tipo?: string): Conversacion => ({ id: 'c', participants: ['yo', 'laia'], updatedAt: ayer, sobre: mio, lastMessage: { text: 'Hola', senderId, timestamp: ayer, ...(tipo ? { tipo } : {}) }, ...x });
    const va = (...cs: Conversacion[]) => enMarcha(cs, 'yo', hoy).map(p => `${p.estado} ${p.va}`);
    assert.deepEqual(va(c('yo')), ['espera 1']);
    assert.deepEqual(va(c('laia')), ['dice 2']);
    assert.deepEqual(va(c('yo', { dijo: { laia: ayer + 5 } })), ['espera 2']);                     // ya contestó y le has vuelto a escribir
    assert.deepEqual(va(c('yo', { dijo: { laia: ayer - 5 } })), ['espera 1']);                     // lo que dijo era de otra cosa
    assert.deepEqual(va(c('laia', { sobre: { ...mio, de: 'laia' } })), ['dice 1']);                // te lo piden a ti
    assert.deepEqual(va(c('laia', {}, 'propuesta')), ['propone 2']);
    assert.deepEqual(va(c('laia', {}, 'respuesta')), ['no 2']);
    assert.deepEqual(va(c('yo', {}, 'respuesta')), []);                                            // has dicho que no
    const trato = { fecha: '2027-01-23', sitio: 'Sitges', cache: 1200, que: 'Boda en Sitges' }, hecho = c('laia', { contactoLibre: true, tratoEl: ayer + 1, trato }, 'respuesta');
    assert.deepEqual(enMarcha([hecho], 'yo', hoy).map(p => [p.estado, p.va, p.que, p.fecha, p.precio]), [['hecho', 3, 'Boda en Sitges', '2027-01-23', 1200]]);    // manda lo acordado
    assert.deepEqual(enMarcha([hecho], 'yo', hoy, ['2027-01-23']), []);                            // ya sale en tus bolos
    assert.deepEqual(enMarcha([hecho], 'yo', new Date(2027, 0, 23, 10)).map(p => p.va), [4]);
    assert.deepEqual(enMarcha([hecho], 'yo', new Date(2027, 0, 24, 10)), []);
    assert.deepEqual(va(c('yo', { updatedAt: hoy.getTime() - 40 * 86_400_000 })), []);              // de hace más de un mes
    assert.deepEqual(va(c('yo', { sobre: undefined })), []);
    assert.deepEqual(va(hecho, c('yo'), c('laia', {}, 'propuesta')), ['propone 2', 'hecho 3', 'espera 1']);    // primero lo que te toca
});
console.log(`mensajes/trato: ${bien} bien`);
