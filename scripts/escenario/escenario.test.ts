// El escenario de una fecha. Se prueba solo:
//   node_modules/.bin/esbuild scripts/escenario/escenario.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { candidatos, colocar, FORMACIONES, fraseFalta, fraseListos, mensajePara, vocesDelSet } from '../../src/lib/escenario';
import type { Artist } from '../../src/types';
import type { Papel, Puesto } from '../../src/types/cancionero';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const p = (papel: Papel, estado: Puesto['estado'] = 'listo', resto: Partial<Puesto> = {}): Puesto => ({ papel, estado, ...resto });
const artista = (x: Partial<Artist>) => ({ id: x.artistName, userId: x.artistName, slug: 'x', city: 'Barcelona', genres: ['Soul'], tags: [], bio: '', ...x }) as Artist;

prueba('nadie pisa a nadie, ni con dos guitarras y dos voces', () => {
    for (const f of [...FORMACIONES.map(x => x.papeles), ['voz', 'voz', 'voz', 'guitarra', 'guitarra', 'bajo', 'bateria', 'teclas', 'saxo', 'trompeta', 'percusion', 'sonido', 'violin'] as Papel[], ['bateria', 'dj', 'teclas', 'saxo'] as Papel[]]) {
        const c = colocar(f.map(x => p(x)));
        for (const a of c) {
            assert.ok(a.x > 120 && a.x < 1390 && a.y > 340 && a.y < 640, `${a.puesto.papel} fuera de la madera`);
            for (const b of c) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= 100 || Math.abs(a.y - b.y) >= 70, `${a.puesto.papel} encima de ${b.puesto.papel}`);
        }
    }
});
prueba('lo que falta y lo que está, dicho', () => {
    const e = [p('voz'), p('guitarra'), p('bajo', 'falta'), p('bateria'), p('sonido')];
    assert.equal(fraseFalta(e), 'Falta bajista');
    assert.equal(fraseListos(e), 'Voz, guitarra, batería y sonido, listos');
    assert.equal(fraseFalta([p('voz'), p('bajo', 'preguntado'), p('dj', 'falta')]), 'Faltan bajista y DJ');
    assert.equal(fraseFalta([p('voz'), p('guitarra')]), 'Estáis todos');
    assert.equal(fraseFalta([]), '¿Quién toca?');
});
prueba('candidatos: los que tocan eso, los de cerca primero, y nadie inventado', () => {
    const artistas = [
        artista({ artistName: 'Nora', tags: ['Bajista'], city: 'Girona' }),
        artista({ artistName: 'Javi', tags: ['Bajista', 'Funk'] }),
        artista({ artistName: 'La Gran Banda', tags: ['Banda'], ficha: { formacion: 'Voz, guitarra, bajo y batería', musicos: 5 } }),
        artista({ artistName: 'Leo', bio: 'Toco el contrabajo', ficha: { musicos: 1 } }),
    ];
    assert.deepEqual(candidatos('bajo', { artistas, tecnicos: [], donde: 'Girona' }).map(c => c.nombre), ['Nora', 'Javi', 'Leo']);
    assert.deepEqual(candidatos('bajo', { artistas, tecnicos: [], fuera: ['Javi'] }).map(c => c.nombre), ['Nora', 'Leo']);
    assert.deepEqual(candidatos('violin', { artistas, tecnicos: [] }), []);
});
prueba('las voces salen del repertorio', () => {
    assert.deepEqual(vocesDelSet([{ ficha: { canta: 'Víctor' } }, { ficha: { canta: 'Mafe y Víctor' } }, { ficha: { canta: 'Ambos' } }, {}]), ['Víctor', 'Mafe']);
});
prueba('el mensaje, listo para retocar', () => {
    assert.equal(mensajePara('bajo', { cuando: 'El sábado 2 de enero', hora: '21:00', donde: 'Girona', titulo: 'Boda' }),
        '¡Hola! Tengo un bolo el sábado 2 de enero a las 21:00 (Boda, Girona) y me falta alguien que toque el bajo. ¿Te va bien? Dime qué cobras y te paso los detalles.');
});
console.log(`${n} pruebas bien`);
