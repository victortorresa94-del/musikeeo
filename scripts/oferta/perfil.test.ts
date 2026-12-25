import assert from 'node:assert/strict';
import { contestados, cuantosContestan, guardado, pistaDe, publicado, quienContesta } from '../../src/lib/perfil';
import type { Ficha } from '../../src/lib/persona';
import type { ApplicationWithApplicant } from '../../src/services/applicationService';
import type { Event, Listing } from '../../src/types';

let bien = 0;
const prueba = (que: string, f: () => void) => { f(); bien++; console.log(`  ✓ ${que}`); };
const hoy = new Date(2026, 11, 24, 12);
const papel = (id: string, x: Partial<Event> = {}) => ({ id, title: id, organizerId: 'yo', date: '2027-01-09', location: 'Girona', description: '', eventType: 'Boda', status: 'published', ...x }) as unknown as Event;
const correa = papel('correa', { title: 'Correa de guitarra', para: 'grupo', falta: 'equipo', pide: 'una correa de guitarra' } as unknown as Partial<Event>);
const quien = (eventId: string, nombre: string, segundos: number, x: Partial<ApplicationWithApplicant> = {}) =>
    ({ id: `${eventId}-${nombre}`, eventId, applicantId: nombre, organizerId: 'yo', status: 'pending', createdAt: { seconds: segundos }, applicant: { uid: nombre, displayName: nombre }, ...x }) as unknown as ApplicationWithApplicant;
const cosa = (id: string, x: Partial<Listing> = {}) => ({ id, title: id, userId: 'yo', category: 'instrumentos', type: 'sell', available: true, images: [], createdAt: '2026-12-01', ...x }) as unknown as Listing;

prueba('quién espera respuesta, papel a papel y lo último primero', () => {
    const l = contestados([papel('boda'), papel('bar'), papel('lleno', { cubierto: true })], [quien('boda', 'Marc', 10), quien('bar', 'Sara', 30), quien('boda', 'Lucía', 20), quien('boda', 'Ana', 40, { status: 'rejected' }), quien('lleno', 'Joan', 50)]);
    assert.deepEqual(l.map(x => [x.e.id, x.gente.map(g => g.applicantId)]), [['bar', ['Sara']], ['boda', ['Lucía', 'Marc']]]);
});
prueba('dicho como se diría', () => {
    assert.equal(quienContesta({ e: papel('boda'), gente: [quien('boda', 'Marc', 1)] }), 'Marc se ha apuntado');
    assert.equal(quienContesta({ e: papel('boda'), gente: [quien('boda', 'Marc', 2), quien('boda', 'Sara', 1)] }), 'Marc y Sara se han apuntado');
    assert.equal(quienContesta({ e: papel('boda'), gente: [quien('boda', 'Marc', 3), quien('boda', 'Sara', 2), quien('boda', 'Ana', 1)] }), 'Marc y 2 más se han apuntado');
    assert.equal(cuantosContestan(papel('boda'), 0), undefined);
    assert.equal(cuantosContestan(papel('boda'), 1), '1 apuntado');
    assert.equal(cuantosContestan(papel('boda'), 3), '3 apuntados');
});
prueba('a una correa no se apunta nadie: se tiene', () => {
    assert.match(quienContesta({ e: correa, gente: [quien('correa', 'Marc', 1)] }), /^Marc: «Tengo una»$/);
    assert.equal(cuantosContestan(correa, 1), '1 respuesta');
});
prueba('lo que tienes publicado: los bolos por fecha, los anuncios y, al final, lo de antes', () => {
    const s = publicado({ bolos: [papel('tarde', { date: '2027-02-01' }), papel('pronto'), papel('ayer', { date: '2026-12-20' }), papel('lleno', { cubierto: true })], posts: [], anuncios: [cosa('ampli'), cosa('vendido', { available: false })] }, hoy);
    assert.deepEqual(s.map(x => x.titulo), ['Bolos', 'Anuncios', 'De antes']);
    assert.deepEqual(s[0].piezas.map(p => p.clave), ['bolo_pronto', 'bolo_tarde']);
    assert.deepEqual(s[1].piezas.map(p => p.clave), ['anuncio_ampli']);
    assert.deepEqual(s[2].piezas.map(p => p.clave), ['bolo_lleno', 'bolo_ayer', 'anuncio_vendido']);
    assert.deepEqual(publicado({ bolos: [], posts: [], anuncios: [] }, hoy), []);
});
prueba('lo que has guardado de otros, si sigue en pie', () => {
    const s = guardado({ bolos: [papel('ajeno', { organizerId: 'otro' }), papel('ajeno-pasado', { organizerId: 'otro', date: '2026-12-01' }), papel('sin-dia', { organizerId: 'otro', sinDia: true, date: '2026-12-01' })], anuncios: [cosa('ampli'), cosa('vendido', { available: false })] }, hoy);
    assert.deepEqual(s.map(x => [x.titulo, x.piezas.map(p => p.clave)]), [['Bolos', ['bolo_sin-dia', 'bolo_ajeno']], ['Equipo', ['anuncio_ampli']]]);
});
prueba('una cosa que falta cada vez, la que más se nota', () => {
    const f = (x: Partial<Ficha> = {}) => ({ publica: true, fotos: ['a.jpg'], videos: ['v.mp4'], precio: 'Desde 300 €', ...x }) as unknown as Ficha;
    assert.equal(pistaDe(null, 'musician', { conFicha: false })?.urge, true);
    assert.equal(pistaDe(null, 'organizer', { conFicha: false }), null);
    assert.equal(pistaDe(f({ publica: false, fotos: [] }), 'musician', { conFicha: true })?.boton, 'Publicarla');
    assert.equal(pistaDe(f({ fotos: [], videos: [] }), 'musician', { conFicha: true })?.boton, 'Poner mi foto');
    assert.equal(pistaDe(f({ videos: [] }), 'musician', { conFicha: true })?.a, '/panel/multimedia');
    assert.equal(pistaDe(f({ videos: [] }), 'provider', { conFicha: true }), null);
    assert.equal(pistaDe(f({ precio: undefined }), 'musician', { conFicha: true })?.boton, 'Poner mi precio');
    assert.equal(pistaDe(f(), 'musician', { conFicha: true }), null);
});
console.log(`\n${bien} pruebas bien`);
