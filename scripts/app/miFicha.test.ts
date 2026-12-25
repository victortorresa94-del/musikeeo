import assert from 'node:assert/strict';
import { artistaNuevo, cartaDe, cifraDe, comoSeDice, deComas, desdeDe, enlaceDeRed, loQueFalta, palabrasPara, platoNuevo, rodeada, rodear, rolDeCara, sonVarios, spotifyDe, videoDe } from '../../src/lib/miFicha';
import { fichaDe } from '../../src/lib/persona';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log('✓', que); };

prueba('se rodea y se borra sin mirar tildes ni mayúsculas', () => {
    assert.deepEqual(rodear(['bajista'], 'Batería', 3), ['bajista', 'Batería']);
    assert.deepEqual(rodear(['bajista', 'bateria'], 'Batería', 3), ['bajista']);
    assert.deepEqual(rodear(['a', 'b', 'c'], 'd', 3), ['b', 'c', 'd']);
    // Quien ya tenía más de la cuenta no las pierde de golpe
    assert.equal(rodear(['a', 'b', 'c', 'd', 'e'], 'f', 3).length, 5);
});
prueba('las que puso a mano salen detrás de las de siempre', () => {
    const ps = palabrasPara('musico', ['bajista', 'gaitero']);
    assert.equal(ps.at(-1)!.dice, 'gaitero');
    assert.equal(ps.filter(p => p.guarda.toLowerCase() === 'bajista').length, 1);
    assert.equal(rolDeCara('tecnico', ['Tienda', 'Guitarras']), 'tienda');
    assert.ok(!palabrasPara('tienda', ['Tienda']).some(p => p.guarda === 'Tienda'));
    assert.equal(rolDeCara('sala', ['Boda']), 'cliente');
    assert.equal(rolDeCara('sala', ['Bodas y eventos', 'Boda']), 'sala');
    assert.equal(comoSeDice('Latin'), 'latino');
    assert.ok(rodeada(['Latin'], 'latino'));
});
prueba('el «desde» sale de lo más barato y un «desde» suelto se ve como un plato', () => {
    assert.equal(desdeDe([{ ...platoNuevo('Boda'), price: 900 }, { ...platoNuevo('Sala'), price: 350 }, { ...platoNuevo('A hablar'), price: 0 }]), 350);
    assert.equal(desdeDe([{ ...platoNuevo('Boda'), price: 0 }]), undefined);
    assert.deepEqual(cartaDe({ priceFrom: 300 }).map(p => [p.id, p.price]), [['desde', 300]]);
    assert.equal(cifraDe('1.200 €'), 1200);
});
prueba('los vídeos se guardan limpios y un canal no vale', () => {
    assert.equal(videoDe('youtu.be/dQw4w9WgXcQ?si=abc')?.url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    assert.equal(videoDe('https://m.youtube.com/shorts/dQw4w9WgXcQ')?.platform, 'youtube');
    assert.equal(videoDe('https://vimeo.com/123456789')?.url, 'https://vimeo.com/123456789');
    assert.equal(videoDe('https://www.youtube.com/@rumbasur'), null);
    assert.equal(videoDe('hola'), null);
    assert.equal(videoDe('https://youtube.com.malo.es/watch?v=dQw4w9WgXcQ'), null);
});
prueba('Spotify, venga como venga', () => {
    assert.equal(spotifyDe('https://open.spotify.com/intl-es/artist/0TnOYISbd1XYRBk9myaseg?si=1'), 'https://open.spotify.com/artist/0TnOYISbd1XYRBk9myaseg');
    assert.equal(spotifyDe('spotify:artist:0TnOYISbd1XYRBk9myaseg'), 'https://open.spotify.com/artist/0TnOYISbd1XYRBk9myaseg');
    assert.equal(spotifyDe('https://spotify.com/es/premium'), null);
    assert.deepEqual(deComas(' Mesa X32,  4 altavoces, , Mesa X32 '), ['Mesa X32', '4 altavoces']);
});
prueba('las redes, con el nombre basta', () => {
    assert.equal(enlaceDeRed('instagram', '@lucia.ferrer'), 'https://instagram.com/lucia.ferrer');
    assert.equal(enlaceDeRed('instagram', 'instagram.com/rumbasur'), 'https://instagram.com/rumbasur');
    assert.equal(enlaceDeRed('youtube', 'rumbasur'), 'https://youtube.com/@rumbasur');
    assert.equal(enlaceDeRed('youtube', 'youtu.be/abc'), 'https://youtu.be/abc');
    assert.equal(enlaceDeRed('bandcamp', 'rumbasur.bandcamp.com'), 'https://rumbasur.bandcamp.com');
    assert.equal(enlaceDeRed('bandcamp', 'rumbasur'), 'https://rumbasur.bandcamp.com');
    assert.equal(enlaceDeRed('web', 'rumbasur.es'), 'https://rumbasur.es');
    assert.equal(enlaceDeRed('tiktok', ' https://www.tiktok.com/@x '), 'https://www.tiktok.com/@x');
    assert.equal(enlaceDeRed('web', '  '), undefined);
});
prueba('lo que falta se dice en orden y desaparece al ponerlo', () => {
    const vacia = artistaNuevo('u1', { artistName: 'Nuria' }), f = (a: typeof vacia) => fichaDe({ artista: a, perfil: null })!;
    assert.deepEqual(loQueFalta(f(vacia), 'musico', vacia.tags).map(x => x.id), ['que', 'foto', 'precio', 'bio']);
    const llena = { ...vacia, tags: ['bajista'], profilePhoto: 'https://x.es/a.jpg', packages: [{ ...platoNuevo('Boda'), price: 300 }], bio: 'Toco el bajo.' };
    assert.deepEqual(loQueFalta(f(llena), 'musico', llena.tags), []);
    assert.equal(vacia.isPublic, false);
    assert.ok(sonVarios(['banda']) && sonVarios([], 4) && !sonVarios(['bajista'], 1));
});
console.log(`${n} pruebas`);
