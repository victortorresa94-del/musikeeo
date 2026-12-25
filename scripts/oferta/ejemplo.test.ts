// Lo de muestra: se sabe cuál es, sale detrás de la gente de verdad y no se le puede pedir nada
import assert from 'node:assert/strict';
import { publiDeArtista } from '../../src/components/feed/publi';
import { aPublicar, faltaDe, FALTAS } from '../../src/config/faltas';
import { BORRADORES, conParametros } from '../../src/lib/colgar';
import { deVerdadPrimero, esEjemplo } from '../../src/lib/ejemplo';
import { FRASE_VACIA } from '../../src/lib/frase';
import { componer, gentePara, OFERTA_VACIA, type DatosOferta } from '../../src/lib/oferta';
import { fichaDe } from '../../src/lib/persona';
import type { Artist, Listing } from '../../src/types';
import type { ProviderConFoto, Sala } from '../../src/services/explorarService';
import type { PublicUserProfile } from '../../src/services/userService';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const hoy = new Date(2026, 11, 25);
const artista = (artistName: string, x: Partial<Artist> = {}) => ({ id: artistName, userId: `u_${artistName}`, slug: artistName, artistName, city: 'Barcelona', genres: ['Rumba'], tags: ['Banda'], bio: '', availability: [], ...x }) as Artist;
const anuncio = (title: string, x: Partial<Listing> = {}) => ({ id: title, userId: 'v', userName: 'V', userLocation: 'Barcelona', description: '', title, category: 'guitarras', type: 'venta', condition: 'bueno', price: 100, images: [], ...x }) as Listing;
const d: DatosOferta = {
    ...OFERTA_VACIA,
    artistas: [artista('Rumba Sur', { seed: true, clipUrl: 'v.mp4' }), artista('Los Tremendos', { seed: true }), artista('Cataleya', { city: 'Girona' })],
    tecnicos: [{ userId: 'tec', businessName: 'Ruido Blanco', services: ['Sonido'], coverageAreas: ['Barcelona'], equipmentTypes: [], seed: true } as unknown as ProviderConFoto],
    anuncios: [anuncio('Telecaster', { seed: true }), anuncio('Mi guitarra')],
};

prueba('se sabe cuál es de muestra', () => {
    for (const x of [{ seed: true }, { photoURL: '/seed/la-fragua.webp' }, { photoURL: 'https://www.musikeeo.com/seed/marc-soler.jpg' }]) assert.ok(esEjemplo(x), JSON.stringify(x));
    for (const x of [undefined, null, {}, { photoURL: null }, { photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Dev' }, { photoURL: 'https://lh3.googleusercontent.com/a/foto' }]) assert.ok(!esEjemplo(x), JSON.stringify(x));
});
prueba('la gente de verdad, delante, y cada parte en su orden', () => {
    assert.deepEqual(deVerdadPrimero([{ i: 1, seed: true }, { i: 2 }, { i: 3, seed: true }, { i: 4 }]).map(x => x.i), [2, 4, 1, 3]);
    const banda = faltaDe('banda')!, nombres = (talCual: boolean) => gentePara(banda, d, 'Barcelona', [], talCual).map(g => [g.nombre, g.ejemplo]);
    // Aunque las de muestra estén más cerca, y también cuando manda otro orden
    for (const talCual of [false, true]) assert.deepEqual(nombres(talCual)[0], ['Cataleya', false]);
    assert.equal(nombres(false).filter(([, e]) => e).length, 2);
    const equipo = componer({ ...FRASE_VACIA, falta: 'equipo' }, d, hoy).secciones[0].piezas.flatMap(p => p.tipo === 'anuncio' ? [p.l.title] : []);
    assert.deepEqual(equipo, ['Mi guitarra', 'Telecaster']);
});
prueba('en el feed se dice y no lleva a pedir', () => {
    const [de, , real] = d.artistas.map(publiDeArtista);
    assert.ok(de.linea.startsWith('Ejemplo · ') && !de.pedir);
    assert.ok(!real.linea.includes('Ejemplo') && real.pedir);
});
prueba('la ficha lo sabe por el artista, el técnico o la foto del perfil', () => {
    const perfil = (photoURL: string) => ({ uid: 's', displayName: 'La Fragua', photoURL, primaryMode: 'organizer' }) as unknown as PublicUserProfile;
    assert.ok(fichaDe({ artista: d.artistas[0] })!.ejemplo && fichaDe({ proveedor: d.tecnicos[0] })!.ejemplo && fichaDe({ perfil: perfil('/seed/la-fragua.webp') })!.ejemplo);
    assert.ok(!fichaDe({ artista: d.artistas[2] })!.ejemplo && !fichaDe({ perfil: perfil('https://lh3.googleusercontent.com/a/foto') })!.ejemplo);
});
prueba('una sala de muestra, por su foto', () => {
    const salas = [{ uid: 's1', displayName: 'La Fragua', photoURL: '/seed/la-fragua.webp' }, { uid: 's2', displayName: 'Mi bar' }] as Sala[];
    assert.deepEqual(deVerdadPrimero(salas).map(s => s.uid), ['s2', 's1']);
});
prueba('«Publicar lo que buscas» abre el anuncio con eso puesto', () => {
    const lee = (ruta: string) => { const p = new URL(ruta, 'https://x').searchParams, clase = p.get('para') === 'grupo' ? 'grupo' : 'bolo'; return { clase, b: conParametros(BORRADORES, clase, p, hoy)[clase] }; };
    for (const f of FALTAS.filter(x => x.tipo !== 'bolo')) {
        const { clase, b } = lee(aPublicar(f.id, { donde: 'Sitges', dia: '2027-01-02' }));
        assert.deepEqual([clase, b.falta, b.donde, b.dia], [f.id === 'banda' || f.id === 'dj' ? 'bolo' : 'grupo', f.id, 'Sitges', '2027-01-02'], f.id);
    }
    assert.equal(aPublicar(), '/publicar');
    assert.equal(aPublicar(undefined, { donde: 'Sitges' }), '/publicar?donde=Sitges');
});
console.log(`${n} pruebas de lo de muestra`);
