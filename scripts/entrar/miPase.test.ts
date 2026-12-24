import assert from 'node:assert/strict';
import { alternar, completo, correoVale, enElPase, EN_BLANCO, errorDe, esBanda, falta, pasoDe, razonDe, rolDe, ROLES, uneDe, type Relleno } from '../../src/lib/miPase';
import { fichaDe } from '../../src/lib/persona';
import type { Artist } from '../../src/types';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log('✓', que); };
const x = (c: Partial<Relleno>): Relleno => ({ ...EN_BLANCO, ...c });

prueba('el pase dice lo que hace y dónde', () => {
    assert.equal(enElPase(x({ rol: 'musico', nombre: 'Nuria', que: ['Bajista', 'Cantante'], ciudad: 'Girona' })).que, 'Bajista y cantante en Girona');
    assert.equal(enElPase(x({ rol: 'musico', que: ['Saxofonista', 'DJ'] })).que, 'Saxofonista y DJ');
    assert.equal(enElPase(x({ rol: 'sala', que: ['Promotor'], ciudad: 'Barcelona' })).que, 'Promotora en Barcelona');
    assert.equal(enElPase(x({ rol: 'cliente', que: ['Boda'], ciudad: 'Sitges' })).que, 'Una boda en Sitges');
    assert.equal(enElPase(x({ rol: 'tecnico', ciudad: 'Girona' })).que, 'Girona');
    assert.equal(enElPase(EN_BLANCO).que, '');
});
prueba('la primera palabra con dibujo manda; una escrita a mano, el rumbero', () => {
    assert.equal(enElPase(x({ rol: 'musico', que: ['Teclista', 'Cantante'] })).figura, 'teclista');
    assert.equal(enElPase(x({ rol: 'musico', que: ['gaita'] })).figura, 'rumbero');
    assert.equal(enElPase(x({ rol: 'musico' })).figura, 'guitarrista');
    assert.equal(enElPase(x({ rol: 'tecnico', que: ['Grabación'] })).figura, 'micro');
});
prueba('una banda habla en plural', () => {
    const banda = x({ rol: 'musico', que: ['Banda'] }), r = rolDe('musico')!;
    assert.ok(esBanda(banda));
    assert.deepEqual(uneDe(r, banda), ['Somos', 'y somos', 'en']);
    assert.equal(uneDe(r, x({ rol: 'musico', que: ['Bajista'] }))[0], 'Me llamo');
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
    assert.match(razonDe('/publicar?para=grupo'), /cartel está guardado/);
    assert.match(razonDe('/eventos/abc'), /apuntas/);
    assert.equal(razonDe('/panel/perfil'), '');
    assert.equal(razonDe(undefined), '');
});
prueba('los errores, en cristiano; cerrar la ventana de Google no es un error', () => {
    assert.equal(errorDe('auth/popup-closed-by-user'), '');
    assert.match(errorDe('auth/invalid-credential'), /no van juntos/);
    assert.ok(errorDe('lo-que-sea').length > 0);
    assert.ok(correoVale(' nuria@correo.es ') && !correoVale('nuria@correo') && !correoVale('nuria correo.es'));
});
prueba('lo que se guarda se entiende luego en el muro: cada palabra de quien toca es un oficio', () => {
    for (const w of rolDe('musico')!.palabras) {
        const a = { id: 'a', userId: 'u', artistName: 'Nuria Soler', city: 'Girona', tags: [w.guarda.toLowerCase()], genres: [], rating: 0, reviewCount: 0, multimedia: { photos: [], videos: [] } } as unknown as Artist;
        const f = fichaDe({ artista: a, proveedor: null, perfil: null });
        assert.notEqual(f?.falta, 'musico', `${w.guarda} no se reconoce`);
    }
    assert.ok(ROLES.every(r => r.palabras.every(w => w.figura)));
});
console.log(`${n} pruebas pasadas`);
