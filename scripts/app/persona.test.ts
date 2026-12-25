import assert from 'node:assert/strict';
import { comoSePide, enLista, fichaDe, llevaSonido, mensajeA } from '../../src/lib/persona';
import type { Artist } from '../../src/types';
import type { ProviderConFoto } from '../../src/services/explorarService';
import type { PublicUserProfile } from '../../src/services/userService';

let bien = 0;
const prueba = (que: string, f: () => void) => { f(); bien++; console.log(`  ✓ ${que}`); };
const artista = (x: Partial<Artist>) => ({ id: 'a', slug: 'a', userId: 'u', artistName: 'Rumba Sur', city: 'Barcelona, España', country: 'España', bio: '', genres: [], tags: [], rating: 0, reviewCount: 0, gigsCompleted: 0, packages: [], multimedia: { photos: [], videos: [] }, availability: [], isPublic: true, isVerified: false, ...x }) as unknown as Artist;
const de = (x: Partial<Artist>) => fichaDe({ artista: artista(x) })!;
const perfil = (x: Partial<PublicUserProfile>) => fichaDe({ perfil: { uid: 'u', displayName: 'Javi', primaryMode: 'musician', ...x } as PublicUserProfile })!;

prueba('una banda, en tres frases cortas', () => {
    assert.equal(de({ tags: ['banda', 'rumba', 'bodas', 'equipo propio'], genres: ['Rumba', 'Flamenco', 'Pop'], ficha: { musicos: 4 } }).frase, 'Banda de Barcelona. Tocan rumba, flamenco y pop. Son 4 y llevan su sonido.');
    assert.equal(de({ tags: ['cuarteto', 'jazz', 'banda'], genres: ['Jazz', 'Swing'], ficha: { musicos: 4 } }).frase, 'Cuarteto de Barcelona. Tocan jazz y swing. Son 4.');
});
prueba('quien va solo toca, canta o pincha', () => {
    assert.equal(de({ artistName: 'Sara Llop', tags: ['violinista', 'ceremonia', 'bodas'], genres: ['Clásica', 'Pop'], ficha: { musicos: 1, equipo: 'Sonido propio para exterior' } }).frase, 'Violinista de Barcelona. Toca clásica y pop. Lleva su sonido.');
    assert.equal(de({ artistName: 'Lucía Ferrer', city: 'Valencia, España', tags: ['cantautora', 'solista', 'cantante'], genres: ['Pop', 'Folk', 'Acústico'] }).frase, 'Cantautora de Valencia. Canta pop, folk y acústico.');
    assert.equal(de({ artistName: 'DJ Marta Vidal', tags: ['dj'], genres: ['House', 'Disco', 'Electrónica'], ficha: { musicos: 1, equipo: 'Controladora; el sonido lo pone la sala' } }).frase, 'DJ de Barcelona. Pincha house, disco y electrónica.');
    assert.equal(de({ tags: ['Bajista'], genres: ['Soul', 'Funk'] }).frase, 'Bajista de Barcelona. Toca soul y funk.');
    assert.equal(de({ tags: ['Batería'], genres: ['Rumba'] }).falta, 'baterista');
});
prueba('sin etiquetas, lo que se sabe', () => {
    assert.equal(de({ genres: ['Jazz', 'Bossa', 'Soul'], city: 'Madrid' }).frase, 'Toca jazz, bossa y soul en Madrid.');
    assert.equal(de({ genres: ['Dj', 'Electronica', 'Bodas'], city: 'Girona' }).frase, 'DJ de Girona. Pincha electronica.');
    assert.equal(de({ city: '' }).frase, 'Hace música.');
});
prueba('lleva su sonido solo si lo dice', () => {
    const si = (equipo: string) => llevaSonido({ tags: [], ficha: { equipo } });
    for (const e of ['Llevan sonido para 150 personas', 'Sonido propio para exterior', 'Escenario, sonido y luces incluidos', 'Lleva un equipo pequeño para 60 personas']) assert.equal(si(e), true, e);
    for (const e of ['Controladora; el sonido lo pone la sala', 'Backline propio; PA según sala', 'Micrófono propio para la guitarra', 'Tocan con el piano de la sala o llevan uno digital', 'Sin equipo', 'No llevamos sonido', '']) assert.equal(si(e), false, e);
});
prueba('un técnico, una tienda y una sala', () => {
    const t = (x: Partial<ProviderConFoto>) => fichaDe({ proveedor: { id: 'p', userId: 'u', businessName: 'Marc Soler', providerType: 'freelance', services: [], equipmentTypes: [], coverageAreas: [], isPublic: true, createdAt: '', ...x } })!;
    const marc = t({ services: ['Técnico de sonido', 'Monitores'], coverageAreas: ['Madrid', 'Toledo', 'Guadalajara'], priceFrom: 180 });
    assert.equal(marc.frase, 'Sonido para directos en Madrid, Toledo y Guadalajara.'); assert.equal(marc.varios, false); assert.equal(marc.trato, 'Marc');
    const ruido = t({ businessName: 'Ruido Blanco Sonido', providerType: 'empresa', services: ['Técnico de sonido', 'Alquiler de PA', 'Iluminación'], coverageAreas: ['Barcelona', 'Girona'] });
    assert.equal(ruido.frase, 'Sonido y luces para directos en Barcelona y Girona.'); assert.equal(ruido.varios, true);
    const tienda = t({ businessName: 'Guitarras Gràcia', providerType: 'empresa', services: ['Tienda', 'Alquiler de instrumentos'], city: 'Barcelona', bio: 'Tienda de guitarras en el barrio de Gràcia desde 1998.' });
    assert.equal(tienda.clase, 'tienda'); assert.equal(tienda.frase, 'Tienda de guitarras en el barrio de Gràcia desde 1998.'); assert.equal(tienda.bio, '');
    assert.equal(perfil({ displayName: 'Sala La Fragua', primaryMode: 'organizer', location: 'Barcelona' }).frase, 'Sala de conciertos en Barcelona.');
    assert.equal(perfil({ displayName: 'Laia', primaryMode: 'organizer', location: 'Barcelona', bio: 'Wedding planner en el Maresme.' }).clase, 'organizador');
    assert.equal(perfil({ location: 'Barcelona', createdAt: '2026-10-10T00:27:47.000Z' }).frase, 'De Barcelona. En Musikeeo desde octubre de 2026.');
    const cordes = perfil({ displayName: 'Cordes del Raval', primaryMode: 'provider', location: 'Barcelona', bio: 'Tienda de guitarras y luthería.', genres: ['guitarra'] });
    assert.equal(cordes.clase, 'tienda'); assert.equal(cordes.frase, 'Tienda de guitarras y luthería.'); assert.equal(cordes.trato, 'Cordes del Raval');
    assert.equal(perfil({ displayName: 'Marc', primaryMode: 'provider', location: 'Girona' }).frase, 'Sonido para directos en Girona.');
    assert.equal(fichaDe({}), null);
    // Lo que rodea en su ficha manda sobre lo que parezca por el nombre
    const org = (x: Partial<PublicUserProfile>) => perfil({ displayName: 'La Fragua', primaryMode: 'organizer', location: 'Barcelona', ...x });
    assert.equal(org({ skills: ['Bar con música'] }).clase, 'sala'); assert.equal(org({ skills: ['Festival'] }).frase, 'Un festival en Barcelona.');
    assert.equal(org({ displayName: 'Laia', skills: ['Boda'] }).frase, 'Busca música para una boda en Barcelona.');
});
prueba('el botón y el mensaje, de tú o de vosotros', () => {
    const rumba = de({ tags: ['banda'] }), lucia = de({ artistName: 'Lucía Ferrer', tags: ['cantautora'] }), sala = perfil({ displayName: 'Sala La Fragua', primaryMode: 'organizer' });
    assert.equal(comoSePide(rumba), 'Pedir presupuesto'); assert.equal(comoSePide(rumba, '2027-01-02'), 'Preguntar por el sábado 2'); assert.equal(comoSePide(sala), 'Escribir a Sala La Fragua');
    assert.equal(mensajeA(rumba, { fecha: '2027-01-02', para: 'Boda en Sitges' }), '¡Hola, Rumba Sur! ¿Tenéis libre el sábado 2 de enero? Es para «Boda en Sitges». ¿Qué cobráis?');
    assert.equal(mensajeA(lucia, { fecha: '2027-01-02', plato: { nombre: 'Evento completo', precio: 560 } }), '¡Hola, Lucía! ¿Tienes libre el sábado 2 de enero? Me interesa «Evento completo» (560 €). ¿Qué necesitas saber para confirmarlo?');
    assert.equal(mensajeA(lucia), '¡Hola, Lucía! Te escribo para pedirte presupuesto. ¿Qué fechas tienes libres?');
    assert.equal(mensajeA(lucia, { fecha: '2027-01-02', donde: 'Sitges' }), '¡Hola, Lucía! ¿Tienes libre el sábado 2 de enero? Es en Sitges. ¿Qué cobras?');
    assert.equal(mensajeA(rumba, { fecha: '2027-01-02', para: 'Boda en Sitges', donde: 'Sitges' }), '¡Hola, Rumba Sur! ¿Tenéis libre el sábado 2 de enero? Es para «Boda en Sitges». ¿Qué cobráis?');
    assert.match(mensajeA(rumba, { fecha: '2027-01-02', para: 'Boda de Ana', donde: 'Masía Can Ribes' }), /Es para «Boda de Ana», en Masía Can Ribes\./);
    assert.match(mensajeA(sala, { organizo: true }), /¿Alquiláis la sala\?/);
});
prueba('las listas suenan bien', () => { assert.equal(enLista(['rock', 'indie']), 'rock e indie'); assert.equal(enLista(['agua', 'hielo']), 'agua y hielo'); assert.equal(enLista(['pop']), 'pop'); });
console.log(`${bien} de ${bien}`);
