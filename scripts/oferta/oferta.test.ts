// Lo que hay: lo que se pide ordena sin esconder y nada se inventa. Se prueba solo:
//   node_modules/.bin/esbuild scripts/oferta/oferta.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { ciudadesDe, componer, esNota, mensajeDe, OFERTA_VACIA, rotulo, type DatosOferta, type Pieza } from '../../src/lib/oferta';
import { FRASE_VACIA, type Frase } from '../../src/lib/frase';
import type { Artist, Event, Listing, Post } from '../../src/types';
import type { ProviderConFoto } from '../../src/services/explorarService';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const HOY = new Date(2026, 11, 24, 12);
const artista = (x: Partial<Artist>) => ({ id: x.artistName, userId: `u_${x.artistName}`, slug: 'x', city: 'Barcelona', genres: ['Soul'], tags: [], bio: '', availability: [], ...x }) as Artist;
const bolo = (x: Partial<Event>) => ({ id: x.title, organizerId: 'o', organizerName: 'O', date: '2026-12-26T21:00', location: 'Sitges, Barcelona', type: 'gig', tags: [], ...x }) as Event;
const anuncio = (x: Partial<Listing>) => ({ id: x.title, userId: 'v', userName: 'V', userLocation: 'Barcelona', description: '', category: 'guitarras', type: 'venta', price: 100, images: [], ...x }) as Listing;
const d: DatosOferta = {
    ...OFERTA_VACIA,
    artistas: [
        artista({ artistName: 'Javi', tags: ['Bajista'], availability: [{ date: '2026-12-26', status: 'available' }] as Artist['availability'] }),
        artista({ artistName: 'Nora', tags: ['Bajista'], city: 'Girona' }),
        artista({ artistName: 'Leo', tags: ['Bajista'], city: 'Girona, España', availability: [{ date: '2026-12-26', status: 'blocked' }] as Artist['availability'] }),
        artista({ artistName: 'Rumba Sur', tags: ['Banda'], genres: ['Rumba'], clipUrl: 'v.mp4', ficha: { musicos: 5 } }),
        artista({ artistName: 'Marta Vidal', tags: ['Cantante'], ficha: { musicos: 1 } }),
    ],
    tecnicos: [{ userId: 'tec', businessName: 'Ruido Blanco', services: ['Sonido'], coverageAreas: ['Girona'], equipmentTypes: [] } as unknown as ProviderConFoto],
    bolos: [
        bolo({ title: 'Boda en Sitges', price: 1200 }), bolo({ title: 'Jazz en la terraza', date: '2027-01-03T18:00', location: 'Girona' }),
        bolo({ title: 'DJ para unos 40', date: '2027-01-09T23:00' }), bolo({ title: 'Bajista para gira', date: '2027-01-05', tags: ['Bajista'] }),
        bolo({ title: 'Se busca batería', para: 'grupo', sinDia: true, date: '2027-02-20', tags: ['Batería'] }),
    ],
    anuncios: [anuncio({ title: 'Telecaster' }), anuncio({ title: 'PA para 150', category: 'pa_sonido', type: 'alquiler', userLocation: 'Girona' })],
    posts: [{ id: 'p1', authorId: 'a', authorName: 'Velvet Jam', mediaType: 'video', mediaUrl: 'x', mediaPath: '', caption: 'Ensayo de soul', createdAt: '' } as Post],
};
const con = (f: Partial<Frase>, talCual = false) => componer({ ...FRASE_VACIA, ...f }, d, HOY, talCual);
const nombre = (p: Pieza) => p.tipo === 'gente' ? p.g.nombre : p.tipo === 'bolo' || p.tipo === 'nota' ? p.e.title : p.tipo === 'anuncio' ? p.l.title : p.tipo === 'post' ? p.p.authorName : p.s.displayName;
const dicho = (f: Partial<Frase>, talCual = false) => con(f, talCual).secciones.map(s => `${s.titulo}: ${s.piezas.map(nombre).join(', ')}`);

prueba('un bajista para el sábado en Girona: los de allí, los de más lejos, quien ya toca y quien también busca', () => {
    assert.deepEqual(dicho({ falta: 'bajista', cuando: '2026-12-26', donde: 'Girona' }), [
        ': Nora', 'Un poco más lejos: Javi', 'El sábado ya tocan: Leo', 'También buscan bajistas: Bajista para gira',
    ]);
    assert.equal(con({ falta: 'bajista', donde: 'Girona' }).resumen, '3 bajistas, 2 en Girona');
    assert.equal(con({ falta: 'bajista', donde: 'Barcelona' }).cuantos, 1);
});
prueba('el resumen no deja frases a medias', () => {
    assert.equal(con({ falta: 'bajista', cuando: '2026-12-26' }).resumen, '3 bajistas, 1 con el sábado libre');
    assert.equal(con({ falta: 'bajista', q: 'nora' }).resumen, '3 bajistas, 1 con «nora»');
    assert.equal(con({ falta: 'bajista', q: 'nora', donde: 'Girona' }).resumen, '3 bajistas, 1 con «nora» en Girona');
    assert.equal(con({ falta: 'tecnico', donde: 'Girona' }).resumen, '1 técnico en Girona');
    for (const f of [{ falta: 'banda' }, { falta: 'dj', cuando: 'finde' }, { falta: 'bolo', cuando: '2027-01' }, { falta: 'sala', donde: 'Girona' }, { falta: 'alquiler', q: 'pa' }, { q: 'soul' }] as Partial<Frase>[])
        assert.doesNotMatch(con(f).resumen, / [,.]|\s{2}|undefined|«»/, JSON.stringify(f));
});
prueba('si no hay nadie se dice, y no se inventa', () => {
    assert.equal(con({ falta: 'trompetista' }).resumen, 'Aún no hay trompetistas en Musikeeo.');
    assert.deepEqual(con({ falta: 'trompetista' }).secciones, []);
    assert.equal(con({ falta: 'cantante', donde: 'Girona' }).resumen, 'En Girona aún no hay voces. Hay más lejos.');
    assert.equal(con({ falta: 'bajista', q: 'zarzuela' }).resumen, 'No hay bajistas con «zarzuela».');
    assert.equal(con({ falta: 'bajista', q: 'zarzuela' }).secciones[0].titulo, 'Más bajistas');
    assert.deepEqual(componer(FRASE_VACIA, OFERTA_VACIA, HOY).secciones, []);
    assert.equal(componer({ ...FRASE_VACIA, falta: 'bolo' }, OFERTA_VACIA, HOY).resumen, 'Ahora mismo no hay bolos abiertos.');
});
prueba('los bolos, por fechas; con día o sitio, primero esos', () => {
    assert.equal(con({ falta: 'bolo' }).resumen, '5 bolos abiertos, 1 este finde');
    assert.deepEqual(con({ falta: 'bolo' }).secciones.map(s => s.titulo), ['Este finde', 'La semana que viene', 'En enero', 'Sin fecha fija']);
    assert.deepEqual(dicho({ falta: 'bolo', donde: 'Girona' })[0], ': Jazz en la terraza');
    assert.equal(con({ falta: 'bolo', donde: 'Girona' }).resumen, '1 bolo en Girona');
    assert.equal(con({ falta: 'bolo', cuando: 'finde' }).resumen, '1 bolo este finde');
    assert.equal(con({ falta: 'bolo', cuando: '2027-01' }).resumen, '3 bolos en enero');
    assert.equal(con({ falta: 'bolo', cuando: '2026-12-26', donde: 'Girona' }).secciones[0].titulo, 'El sábado, un poco más lejos');
    assert.equal(con({ falta: 'bolo', donde: 'Cádiz' }).resumen, 'En Cádiz no hay bolos. Mira estos otros.');
});
prueba('el mercado: lo pedido y, si no está cerca, lo demás', () => {
    assert.deepEqual(dicho({ falta: 'alquiler' }), [': PA para 150']);
    assert.deepEqual(dicho({ falta: 'equipo', q: 'telecaster' }), [': Telecaster', 'También hay esto: PA para 150']);
    assert.equal(con({ falta: 'alquiler', donde: 'Madrid' }).resumen, 'En Madrid aún no hay nada. Esto está más lejos.');
    assert.equal(con({ falta: 'viento' }).resumen, 'De eso aún no hay nada.');
    assert.equal(con({ falta: 'equipo' }).resumen, '2 anuncios');
});
prueba('buscar lo que sea: cada cosa con las suyas, una sola vez, y con el camino a todas', () => {
    const l = con({ donde: 'Girona' }), claves = con({}).secciones.flatMap(s => s.piezas.map(p => p.clave));
    assert.deepEqual(l.secciones.map(s => s.titulo), ['Bandas y músicos', 'Bolos', 'En el mercado', 'Sonido y luces']);
    assert.equal(l.secciones[1].a, '/eventos?donde=Girona');
    assert.equal(l.secciones[2].a, '/market?donde=Girona');
    assert.equal(new Set(claves).size, claves.length);
    assert.equal(claves.length, 5 + 5 + 2 + 1 + 1);
    assert.equal(con({ q: 'rumba' }).resumen, '1 resultado');
    assert.equal(con({ q: 'zarzuela' }).resumen, 'No hay nada con «zarzuela».');
    assert.equal(con({ donde: 'Cuenca', cuando: '2026-12-26' }).resumen, 'No hay nada para el sábado en Cuenca.');
});
prueba('con un orden pedido (más barato, lo último), ese orden manda', () => {
    const alReves: DatosOferta = { ...d, artistas: [...d.artistas].reverse() }, orden = (talCual: boolean) => componer({ ...FRASE_VACIA, falta: 'bajista' }, alReves, HOY, talCual).secciones[0].piezas.map(nombre);
    assert.deepEqual(orden(true), ['Leo', 'Nora', 'Javi']);
});
prueba('un «se busca» se llama así aunque su título diga solo «Bajista»', () => {
    assert.ok(esNota({ title: 'Se busca bajista' })); assert.ok(esNota({ title: 'Técnico para la gira' })); assert.ok(esNota({ title: 'Lo que sea', para: 'grupo' }));
    assert.ok(!esNota({ title: 'DJ para unos 40' })); assert.ok(!esNota({ title: 'Boda en Sitges' }));
    assert.equal(rotulo({ title: 'Bajista' }), 'Se busca bajista'); assert.equal(rotulo({ title: 'Se busca bajista' }), 'Se busca bajista'); assert.equal(rotulo({ title: 'Boda en Sitges' }), 'Boda en Sitges');
});
prueba('lo que se escribe al preguntar a varios', () => {
    assert.match(mensajeDe({ ...FRASE_VACIA, falta: 'bajista', cuando: '2026-12-26', donde: 'Girona' }, HOY), /bolo el sábado \(Girona\) y me falta alguien que toque el bajo/);
    assert.match(mensajeDe({ ...FRASE_VACIA, falta: 'banda', donde: 'Girona' }, HOY), /Me falta una banda en Girona\./);
});
prueba('las ciudades, las que más salen antes', () => assert.deepEqual(ciudadesDe(d).slice(0, 2), ['Barcelona', 'Girona']));
console.log(`${n} pruebas bien`);
