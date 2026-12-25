// Lo que se escribe en el buscador («bajista el sábado en Girona»). Se prueba solo:
//   node_modules/.bin/esbuild scripts/frase/frase.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { aDonde, decirCuando, decirFrase, deDireccion, diasDe, leerFrase } from '../../src/lib/frase';
import { DE_EXPLORAR, FALTAS, faltaDe } from '../../src/config/faltas';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };
const HOY = new Date(2026, 11, 24, 19, 0);     // jueves 24 de diciembre de 2026
const CIUDADES = ['Barcelona', 'Girona', 'Sitges', 'L\'Hospitalet', 'Valencia'];
const lee = (t: string) => leerFrase(t, HOY, CIUDADES);

prueba('qué, cuándo y dónde, escrito de cualquier manera', () => {
    assert.deepEqual(lee('Me falta un bajista para el sábado en Girona'), { falta: 'bajista', cuando: '2026-12-26', donde: 'Girona', q: '' });
    assert.deepEqual(lee('bajista sabado girona'), { falta: 'bajista', cuando: '2026-12-26', donde: 'Girona', q: '' });
    assert.deepEqual(lee('técnico de sonido esta noche'), { falta: 'tecnico', cuando: '2026-12-24', donde: '', q: '' });
    assert.deepEqual(lee('banda de flamenco para el 14 de febrero en sevilla'), { falta: 'banda', cuando: '2027-02-14', donde: 'Sevilla', q: 'flamenco' });
    assert.deepEqual(lee('bolos en enero'), { falta: 'bolo', cuando: '2027-01', donde: '', q: '' });
    assert.deepEqual(lee('dj este finde valencia'), { falta: 'dj', cuando: 'finde', donde: 'Valencia', q: '' });
    assert.deepEqual(lee('un cable ya'), { falta: 'alquiler', cuando: '2026-12-24', donde: '', q: '' });
});
prueba('el músico y su instrumento no se confunden', () => {
    assert.equal(lee('un batería').falta, 'baterista');
    assert.equal(lee('una batería').falta, 'bateria');
    assert.equal(lee('guitarrista').falta, 'guitarrista');
    assert.equal(lee('guitarra').falta, 'guitarra');
    assert.equal(lee('un bajo').falta, 'guitarra');
    assert.equal(lee('productor para grabar un disco').falta, 'estudio');
});
prueba('lo que no se entiende se busca tal cual', () => {
    assert.deepEqual(lee('La Fragua'), { falta: '', cuando: '', donde: '', q: 'fragua' });
    assert.deepEqual(lee(''), { falta: '', cuando: '', donde: '', q: '' });
});
prueba('dicho de vuelta', () => {
    assert.equal(decirFrase(lee('bajista sabado girona'), HOY), 'Me falta un bajista para el sábado en Girona');
    assert.equal(decirFrase(lee('banda flamenco 14/2'), HOY), 'Me falta una banda flamenco para el 14 de febrero');
    assert.equal(decirCuando('2026-12-31', HOY), 'Nochevieja');
    assert.equal(decirCuando('2026-12-25', HOY), 'mañana');
    assert.equal(decirCuando('2027-01', HOY), 'enero');
});
prueba('los días que cubre', () => {
    assert.deepEqual(diasDe('finde', HOY), ['2026-12-25', '2026-12-26', '2026-12-27']);
    assert.equal(diasDe('2027-02', HOY).length, 28);
    assert.deepEqual(diasDe('', HOY), []);
});
prueba('va a su dirección y vuelve', () => {
    const f = lee('bajista sabado girona');
    assert.equal(aDonde(f), '/explorar/bajista?cuando=2026-12-26&donde=Girona');
    assert.deepEqual(deDireccion('bajista', new URLSearchParams('cuando=2026-12-26&donde=Girona')), f);
    assert.deepEqual(deDireccion('nada', new URLSearchParams('cuando=ayer')), { falta: '', cuando: '', donde: '', q: '' });
});
prueba('cada cosa vive en su sitio: los bolos, el mercado y la gente', () => {
    assert.equal(aDonde(lee('bolos en enero')), '/eventos?cuando=2027-01');
    assert.equal(aDonde(lee('una guitarra en valencia')), '/market?cat=guitarra&donde=Valencia');
    assert.equal(aDonde({ falta: 'alquiler' }), '/market?modo=alquiler');
    assert.equal(aDonde({ falta: 'equipo' }), '/market');
    assert.equal(aDonde(lee('La Fragua')), '/explorar?q=fragua');
    assert.equal(aDonde({}), '/explorar');
});
prueba('las direcciones viejas tienen la suya nueva, y no hay claves repetidas', () => {
    for (const slug of ['bandas', 'musicos', 'djs', 'tecnicos', 'salas', 'guitarras', 'cuerdas', 'altavoces', 'teclados', 'bateria', 'alquiler', 'segunda-mano']) assert.ok(faltaDe(DE_EXPLORAR[slug]), slug);
    assert.equal(new Set(FALTAS.map(f => f.id)).size, FALTAS.length);
});
console.log(`${n} pruebas bien`);
