// Los filtros del mercado: solo se ofrece lo que hay, y lo que se aprieta se cumple. Se prueba solo:
//   node_modules/.bin/esbuild scripts/oferta/afinar.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { faltaDe } from '../../src/config/faltas';
import { afinar, cuantosPuestos, escribirAfinado, facetasDe, leerAfinado, llevaSonido, sePuedeAfinar, SIN_AFINAR, type Afinado } from '../../src/lib/afinar';
import { FRASE_VACIA } from '../../src/lib/frase';
import { componer, OFERTA_VACIA, type DatosOferta } from '../../src/lib/oferta';
import type { Artist, Event, Listing } from '../../src/types';
import type { ProviderConFoto } from '../../src/services/explorarService';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const artista = (x: Partial<Artist>) => ({ id: x.artistName, userId: `u_${x.artistName}`, slug: 'x', city: 'Barcelona', genres: [], tags: ['Banda'], bio: '', availability: [], ...x }) as Artist;
const anuncio = (x: Partial<Listing>) => ({ id: x.title, userId: 'v', userName: 'V', userLocation: 'Barcelona', description: '', category: 'guitarras', type: 'venta', condition: 'bueno', price: 100, images: [], ...x }) as Listing;
const bolo = (x: Partial<Event>) => ({ id: x.title, organizerId: 'o', organizerName: 'O', date: '2026-12-26T21:00', location: 'Barcelona', type: 'gig', tags: [], ...x }) as Event;
const d: DatosOferta = {
    ...OFERTA_VACIA,
    artistas: [
        artista({ artistName: 'Rumba Sur', genres: ['Rumba', 'Pop'], priceFrom: 900, clipUrl: 'v.mp4', ficha: { musicos: 5, equipo: 'Llevamos sonido para 150', idealPara: ['Bodas', 'Fiestas'] }, createdAt: '2026-10-01' }),
        artista({ artistName: 'Quartet Nocturn', genres: ['Jazz'], priceFrom: 600, ficha: { musicos: 4, equipo: 'Lo pone la sala', idealPara: ['Bodas'] }, createdAt: '2026-12-01' }),
        artista({ artistName: 'Los Tremendos', genres: ['Rock', 'Pop'], priceFrom: 1500, ficha: { musicos: 7, viaja: 'Toda España' }, createdAt: '2026-11-01' }),
        artista({ artistName: 'Dúo sin precio', genres: ['pop'], ficha: { musicos: 2 } }),
    ],
    tecnicos: [{ userId: 'tec', businessName: 'Ruido Blanco', services: ['Sonido'], coverageAreas: ['Barcelona'], equipmentTypes: [] } as unknown as ProviderConFoto],
    anuncios: [anuncio({ title: 'Telecaster', price: 700 }), anuncio({ title: 'Ampli', price: 300, condition: 'nuevo' }), anuncio({ title: 'PA', category: 'pa_sonido', type: 'alquiler', price: 90, urgent: true }), anuncio({ title: 'Micro', type: 'prestamo', price: 0 })],
    bolos: [bolo({ title: 'Boda en Sitges', price: 1200 }), bolo({ title: 'Noche de jazz en el bar', price: 200 }), bolo({ title: 'Festival de verano', price: 800 })],
};
const con = (x: Partial<Afinado>): Afinado => ({ ...SIN_AFINAR, ...x });
const banda = faltaDe('banda')!, equipo = faltaDe('equipo')!, elBolo = faltaDe('bolo')!;
const bandas = (x: Partial<Afinado>) => afinar(d, con(x), banda).artistas.map(a => a.artistName);

prueba('solo se ofrece lo que hay y distingue', () => {
    const b = facetasDe(banda, d);
    assert.equal(b.estilos[0].toLowerCase(), 'pop');               // el que más sale, primero
    assert.equal(b.estilos.filter(x => x.toLowerCase() === 'pop').length, 1);
    assert.deepEqual(b.formaciones, ['duo', '3-5', '6+']);
    assert.deepEqual(b.extras, ['sonido', 'viajan', 'video']);
    assert.deepEqual(b.precios, [900, 600, 1500]);
    assert.deepEqual(b.tipos, []);
    const e = facetasDe(equipo, d);
    assert.deepEqual([e.tipos, e.urge, e.formaciones], [['venta', 'alquiler', 'prestamo'], true, []]);
    assert.ok(sePuedeAfinar(b) && sePuedeAfinar(e));
    assert.ok(!sePuedeAfinar(facetasDe(undefined, d)) && !sePuedeAfinar(facetasDe(banda, OFERTA_VACIA)));
});
prueba('lo que se aprieta se cumple', () => {
    assert.deepEqual(bandas({ estilos: ['Pop'] }), ['Rumba Sur', 'Los Tremendos', 'Dúo sin precio']);
    assert.deepEqual(bandas({ estilos: ['Pop'], musicos: '6+' }), ['Los Tremendos']);
    assert.deepEqual(bandas({ extras: ['sonido'] }), ['Rumba Sur']);
    assert.deepEqual(bandas({ max: 1000 }), ['Rumba Sur', 'Quartet Nocturn']);       // sin precio, no se sabe
    assert.ok(llevaSonido(d.artistas[0]) && !llevaSonido(d.artistas[1]));
});
prueba('más barato, más caro y lo último; quien no dice precio, al final', () => {
    assert.deepEqual(bandas({ orden: 'barato' }), ['Quartet Nocturn', 'Rumba Sur', 'Los Tremendos', 'Dúo sin precio']);
    assert.deepEqual(bandas({ orden: 'caro' })[0], 'Los Tremendos');
    assert.deepEqual(bandas({ orden: 'nuevo' })[0], 'Quartet Nocturn');
    const p = componer({ ...FRASE_VACIA, falta: 'banda' }, afinar(d, con({ orden: 'barato' }), banda), new Date(2026, 11, 24), true);
    assert.deepEqual(p.secciones[0].piezas.filter(x => x.tipo === 'gente').map(x => x.g.nombre), ['Quartet Nocturn', 'Rumba Sur', 'Los Tremendos', 'Dúo sin precio']);
});
prueba('equipo: lo que se presta es gratis y cabe en cualquier precio', () => {
    assert.deepEqual(afinar(d, con({ max: 300 }), equipo).anuncios.map(l => l.title), ['Ampli', 'PA', 'Micro']);
    assert.deepEqual(afinar(d, con({ tipo: 'alquiler' }), equipo).anuncios.map(l => l.title), ['PA']);
    assert.deepEqual(afinar(d, con({ estado: ['nuevo'], urge: false }), equipo).anuncios.map(l => l.title), ['Ampli']);
});
prueba('bolos: por clase y por lo que pagan', () => {
    assert.deepEqual(afinar(d, con({ clase: 'bodas' }), elBolo).bolos.map(e => e.title), ['Boda en Sitges']);
    assert.deepEqual(afinar(d, con({ min: 500 }), elBolo).bolos.map(e => e.title), ['Boda en Sitges', 'Festival de verano']);
});
prueba('va y vuelve en la dirección, sin fiarse de lo que venga escrito', () => {
    const a = con({ min: 300, max: 900, estilos: ['Rumba', 'Pop'], musicos: '3-5', extras: ['video'], orden: 'caro', clase: 'bodas' });
    assert.deepEqual(leerAfinado(escribirAfinado(a)), a);
    assert.equal(escribirAfinado(SIN_AFINAR, new URLSearchParams('donde=Girona')).toString(), 'donde=Girona');
    assert.deepEqual(leerAfinado(new URLSearchParams('min=-3&max=x&sois=nueve&extras=nada,video&orden=raro')), con({ extras: ['video'] }));
    assert.equal(cuantosPuestos(a), 6);
});
console.log(`${n} pruebas bien`);
