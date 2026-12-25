// El muro: la frase ordena sin esconder, nada se inventa y ninguna pieza pisa a otra. Se prueba solo:
//   node_modules/.bin/esbuild scripts/muro/muro.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { altoDe, ciudadesDe, colgar, componer, esNota, OFERTA_VACIA, rejaDe, type DatosOferta, type Pieza } from '../../src/lib/oferta';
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
const con = (f: Partial<Frase>) => componer({ ...FRASE_VACIA, ...f }, d, HOY);
const nombre = (p: Pieza) => p.tipo === 'gente' ? p.g.nombre : p.tipo === 'bolo' || p.tipo === 'nota' ? p.e.title : p.tipo === 'anuncio' ? p.l.title : p.tipo === 'post' ? p.p.authorName : p.tipo === 'sala' ? p.s.displayName : `(${p.hueco})`;
const dicho = (f: Partial<Frase>) => con(f).secciones.map(s => `${s.titulo}: ${s.piezas.map(nombre).join(', ')}`);

prueba('un bajista para el sábado en Girona: los de allí, los de más lejos, quien ya toca y quien también busca', () => {
    assert.deepEqual(dicho({ falta: 'bajista', cuando: '2026-12-26', donde: 'Girona' }), [
        ': Nora, (grupo)', 'Un poco más lejos: Javi', 'El sábado ya tocan: Leo', 'También buscan bajistas: Bajista para gira',
    ]);
    assert.equal(con({ falta: 'bajista', donde: 'Girona' }).resumen, 'Hay 3 bajistas: 2 en Girona');
    assert.equal(con({ falta: 'bajista', cuando: '2026-12-26' }).resumen, 'Hay 3 bajistas: 1 con el sábado libre');
});
prueba('si no hay nadie, se dice y queda la nota', () => {
    const p = con({ falta: 'trompetista' });
    assert.equal(p.resumen, 'Aún no hay trompetistas en Musikeeo. Cuelga una nota y que te encuentren.');
    assert.deepEqual(p.secciones.flatMap(s => s.piezas).map(nombre), ['(grupo)']);
    assert.equal(con({ falta: 'cantante', donde: 'Girona' }).resumen, 'En Girona aún no hay voces, pero hay una más lejos.');
    assert.equal(con({ falta: 'tecnico' }).resumen, 'Hay un técnico');
    assert.deepEqual(dicho({ falta: 'tecnico', donde: 'Girona' }), [': Ruido Blanco, (grupo)']);
});
prueba('los bolos, por fechas; con día o sitio, primero esos', () => {
    assert.equal(con({ falta: 'bolo' }).resumen, 'Hay 5 bolos abiertos, 1 este finde');
    assert.deepEqual(con({ falta: 'bolo' }).secciones.map(s => s.titulo), ['Este finde', 'La semana que viene', 'En enero', 'Sin fecha fija']);
    assert.deepEqual(dicho({ falta: 'bolo', donde: 'Girona' }).slice(0, 1), [': Jazz en la terraza, (bolo)']);
    assert.equal(con({ falta: 'bolo', donde: 'Girona' }).resumen, 'Hay un bolo abierto en Girona');
    assert.equal(con({ falta: 'bolo', cuando: '2026-12-26', donde: 'Girona' }).secciones[1].titulo, 'El sábado, un poco más lejos');
    assert.equal(con({ falta: 'bolo', donde: 'Cádiz' }).resumen, 'En Cádiz no hay ninguno, pero hay 5 más.');
});
prueba('equipo: lo pedido y, si hay poco, lo demás', () => {
    assert.deepEqual(dicho({ falta: 'alquiler' }), [': PA para 150, (equipo)', 'También hay esto: Telecaster']);
    assert.equal(con({ falta: 'alquiler', donde: 'Madrid' }).resumen, 'En Madrid no hay nada, pero hay una cosa en alquiler más lejos.');
});
prueba('sin pedir nada sale todo, una sola vez y sin tres iguales seguidas', () => {
    const ps = con({}).secciones[0].piezas, claves = ps.map(p => p.clave);
    assert.equal(new Set(claves).size, claves.length);
    assert.equal(ps.length, 5 + 6 + 2 + 1 + 1);
    for (let i = 2; i < ps.length - 4; i++) assert.ok(new Set(ps.slice(i - 2, i + 1).map(p => p.tipo)).size > 1 || ps[i].tipo === 'gente', `tres ${ps[i].tipo} seguidas en ${i}`);
    assert.equal(con({}).resumen, '');
});
prueba('lo que se escribe de más también busca', () => {
    assert.deepEqual(dicho({ q: 'rumba' })[0], ': Rumba Sur, (grupo)');
    assert.equal(con({ q: 'rumba' }).resumen, 'Hay una cosa con «rumba»');
    assert.equal(con({ q: 'zarzuela' }).secciones[0].titulo, 'Lo demás del muro');
});
prueba('un muro vacío invita a colgar', () => {
    const p = componer(FRASE_VACIA, OFERTA_VACIA, HOY);
    assert.deepEqual(p.secciones[0].piezas.map(nombre), ['(bolo)', '(grupo)', '(equipo)']);
});
prueba('nota o cartel', () => {
    assert.ok(esNota({ title: 'Se busca bajista' })); assert.ok(esNota({ title: 'Técnico para la gira' })); assert.ok(esNota({ title: 'Lo que sea', para: 'grupo' }));
    assert.ok(!esNota({ title: 'DJ para unos 40' })); assert.ok(!esNota({ title: 'Boda en Sitges' }));
});
prueba('las ciudades, las que más salen antes', () => assert.deepEqual(ciudadesDe(d).slice(0, 2), ['Barcelona', 'Girona']));
prueba('nada se pisa ni se sale, del móvil a la pantalla grande', () => {
    const muchas = Array.from({ length: 6 }, (_, k) => con({}).secciones[0].piezas.map(p => ({ ...p, clave: `${p.clave}${k}` }))).flat();
    for (const ancho of [320, 358, 700, 1000, 1360, 1480]) {
        const r = rejaDe(ancho), { sitios, alto } = colgar(muchas, r);
        assert.equal(sitios.length, muchas.length);
        for (const a of sitios) {
            assert.ok(a.x >= 0 && a.x + a.ancho <= ancho + 1, `${a.clave} se sale (${ancho})`);
            assert.ok(a.y + a.alto <= alto + 1);
            for (const b of sitios) if (a !== b) assert.ok(a.x + a.ancho <= b.x || b.x + b.ancho <= a.x || a.y + a.alto <= b.y || b.y + b.alto <= a.y, `${a.clave} pisa ${b.clave} (${ancho})`);
        }
        // Sin agujeros: lo que se cuelga llena al menos el 70 % de la pared
        const lleno = sitios.reduce((s, x) => s + (x.ancho + r.hx) * (x.alto + r.hy), 0) / ((ancho + r.hx) * (alto + r.hy));
        assert.ok(lleno > 0.7, `medio vacía a ${ancho}: ${lleno.toFixed(2)}`);
    }
    assert.ok(altoDe(muchas[0]) > 1);
});
console.log(`${n} pruebas bien`);
