// Hacerse la cuenta: qué se pregunta, en qué paso se está y qué se dice si algo falla. Se prueba solo:
//   node_modules/.bin/esbuild scripts/entrar/miPase.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { alternar, completo, correoVale, EN_BLANCO, errorDe, esBanda, falta, pasoDe, razonDe, rolDe, ROLES, type Relleno } from '../../src/lib/miPase';
import { fichaDe } from '../../src/lib/persona';
import type { Artist } from '../../src/types';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log('✓', que); };
const x = (c: Partial<Relleno>): Relleno => ({ ...EN_BLANCO, ...c });

prueba('cada uno tiene su dibujo y sus tres preguntas', () => {
    for (const r of ROLES) {
        assert.ok(existsSync(`public/images/figuras/${r.figura}.webp`), r.figura);
        assert.ok(r.pide.every(Boolean) && r.palabras.length > 2 && r.ejemplo, r.id);
        assert.equal(new Set(r.palabras.map(w => w.guarda)).size, r.palabras.length, `${r.id} repite una palabra`);
    }
    assert.equal(rolDe('nadie'), undefined);
});
prueba('una banda habla en plural', () => {
    assert.ok(esBanda(x({ rol: 'musico', que: ['Banda'] })));
    assert.ok(esBanda(x({ rol: 'musico', que: ['dúo acústico'] })));
    assert.ok(!esBanda(x({ rol: 'musico', que: ['Bajista'] })));
    assert.ok(!esBanda(x({ rol: 'cliente', que: ['Banda'] })));
});
prueba('hasta tres palabras: la cuarta empuja a la primera', () => {
    assert.deepEqual(alternar(['a', 'b'], 'c'), ['a', 'b', 'c']);
    assert.deepEqual(alternar(['a', 'b', 'c'], 'd'), ['b', 'c', 'd']);
    assert.deepEqual(alternar(['a', 'b'], 'a'), ['b']);
});
prueba('se puede guardar con el nombre y lo que hace; la ciudad no obliga', () => {
    assert.deepEqual(falta(x({ rol: 'musico' })), ['nombre', 'que']);
    assert.ok(completo(x({ rol: 'musico', nombre: 'Nuria', que: ['Bajista'] })));
    assert.ok(!completo(x({ nombre: 'Nuria', que: ['Bajista'] })));
});
prueba('en qué pantalla se está', () => {
    const lleno = x({ rol: 'musico', nombre: 'Nuria', que: ['Bajista'] });
    assert.equal(pasoDe('/login', '', EN_BLANCO), 'entrar');
    assert.equal(pasoDe('/register', '', EN_BLANCO), 'rol');
    assert.equal(pasoDe('/register', '?paso=datos', EN_BLANCO), 'rol');
    assert.equal(pasoDe('/register', '?paso=datos', x({ rol: 'sala' })), 'datos');
    assert.equal(pasoDe('/register', '?paso=cuenta', x({ rol: 'sala' })), 'datos');
    assert.equal(pasoDe('/register', '?paso=cuenta', lleno), 'cuenta');
    assert.equal(pasoDe('/onboarding', '', EN_BLANCO), 'rol');
    assert.equal(pasoDe('/onboarding', '', lleno), 'datos');
    assert.equal(pasoDe('/onboarding', '?paso=rol', lleno), 'rol');
    assert.equal(pasoDe('/onboarding', '', { ...lleno, listo: true }), 'listo');
});
prueba('se dice por qué hay que entrar', () => {
    assert.match(razonDe('/publicar?para=grupo'), /está guardado/);
    assert.match(razonDe('/eventos/abc'), /apuntas/);
    assert.match(razonDe('/artist/rumba-sur?pedir=1'), /se lo pides/);
    assert.equal(razonDe('/panel/perfil'), '');
    assert.equal(razonDe(undefined), '');
});
prueba('los errores, en cristiano; cerrar la ventana de Google no es un error', () => {
    assert.equal(errorDe('auth/popup-closed-by-user'), '');
    assert.match(errorDe('auth/invalid-credential'), /no van juntos/);
    assert.match(errorDe('auth/unauthorized-domain'), /musikeeo\.com.*correo/);
    assert.ok(errorDe('lo-que-sea').length > 0);
    assert.ok(correoVale(' nuria@correo.es ') && !correoVale('nuria@correo') && !correoVale('nuria correo.es'));
});
prueba('lo que se guarda se entiende luego al buscar: cada palabra de quien toca es un oficio', () => {
    for (const w of rolDe('musico')!.palabras) {
        const a = { id: 'a', userId: 'u', artistName: 'Nuria Soler', city: 'Girona', tags: [w.guarda.toLowerCase()], genres: [], rating: 0, reviewCount: 0, multimedia: { photos: [], videos: [] } } as unknown as Artist;
        const f = fichaDe({ artista: a, proveedor: null, perfil: null });
        assert.notEqual(f?.falta, 'musico', `${w.guarda} no se reconoce`);
    }
});
console.log(`${n} pruebas pasadas`);
