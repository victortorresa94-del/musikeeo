import assert from 'node:assert/strict';
import { conPapel, enLaPared, fraseDe, leerRespuesta, loDicho, sinEl, tituloDe, type Turno } from '../../src/lib/rodrigo';
import { OFERTA_VACIA, type DatosOferta } from '../../src/lib/oferta';
import { eventoDe, faltaDecir, BORRADORES } from '../../src/lib/colgar';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log('✓', que); };
const hoy = new Date(2026, 11, 25, 12);

prueba('lo que encuentra llega con su enlace y su porqué, y no se repite en el texto', () => {
    const r = leerRespuesta(`Para bodas en la costa, estos dos.

[ARTISTA]
Nombre: Rumba Sur
Por qué encaja: Tocan rumba y traen su sonido.
Link: /artist/rumba-sur
[/ARTISTA]

[TECNICO]
**Nombre:** Marc Soler
- Por qué encaja: Está en Barcelona
Link: https://www.musikeeo.com/profile/3K7FUfWI
[/TECNICO]`, hoy);
    assert.equal(r.texto, 'Para bodas en la costa, estos dos.');
    assert.deepEqual(r.hallazgos, [{ a: '/artist/rumba-sur', porque: 'Tocan rumba y traen su sonido' }, { a: '/profile/3K7FUfWI', porque: 'Está en Barcelona' }]);
    assert.equal(r.preparado, undefined);
});
prueba('sin enlace no hay nadie, y uno repetido sale una vez', () => {
    const r = leerRespuesta('[ARTISTA]\nNombre: Los Inventados\n[/ARTISTA][BOLO]\nLink: /eventos/a1\n[/BOLO][BOLO]\nLink: /eventos/a1\n[/BOLO]', hoy);
    assert.deepEqual(r.hallazgos.map(h => h.a), ['/eventos/a1']);
});
prueba('un bolo escrito cae en la misma frase que se rellena a mano', () => {
    const r = leerRespuesta(`Te lo he dejado escrito.
[PUBLISH_EVENT]
Título: Banda de rumba para boda en Sitges
Busca: una banda de rumba
Para: una boda
Fecha: 2027-06-12
Hora: 19:30
Ubicación: Sitges
Descripción: Ceremonia y baile, dos pases.
Presupuesto: 1.500 €
[/PUBLISH_EVENT]`, hoy);
    assert.equal(r.preparado?.clase, 'bolo');
    const p = r.preparado as Extract<typeof r.preparado, { clase: 'bolo' | 'grupo' }>;
    assert.deepEqual([p.b.falta, p.b.pide, p.b.motivo, p.b.dia, p.b.hora, p.b.donde, p.b.precio], ['banda', 'una banda de rumba', 'una boda', '2027-06-12', '19:30', 'Sitges', 1500]);
    assert.deepEqual(faltaDecir({ ...BORRADORES, bolo: p.b }, 'bolo'), []);
    const e = eventoDe(p.b, 'bolo', { uid: 'u', nombre: 'N' }, hoy);
    assert.deepEqual([e.title, e.date, e.price], ['Banda de rumba para boda en Sitges', '2027-06-12T19:30', 1500]);
});
prueba('para el grupo es un «se busca», sin día ni precio', () => {
    const p = leerRespuesta('[PUBLISH_EVENT]\nTítulo: Bajista para grupo de rumba\nBusca: un bajista\nPara: mi grupo de rumba\nFecha: vacío\nHora:\nUbicación: Girona\nPresupuesto:\n[/PUBLISH_EVENT]', hoy).preparado!;
    assert.equal(p.clase, 'grupo');
    if (p.clase !== 'grupo') return;
    assert.deepEqual([p.b.falta, p.b.dia, p.b.sinDia, p.b.precio], ['bajista', '', true, 0]);
    assert.deepEqual(faltaDecir({ ...BORRADORES, grupo: p.b }, 'grupo'), []);
});
prueba('a un bolo sin día ni precio le falta decirlo', () => {
    const p = leerRespuesta('[PUBLISH_EVENT]\nTítulo: DJ para cumpleaños\nBusca: un DJ\nPara: un cumpleaños\nUbicación: Madrid\n[/PUBLISH_EVENT]', hoy).preparado!;
    assert.ok(p.clase === 'bolo' && faltaDecir({ ...BORRADORES, bolo: p.b }, 'bolo').join() === 'cuando,cuanto');
});
prueba('equipo: alquiler, venta y préstamo', () => {
    const de = (t: string) => { const p = leerRespuesta(`[CREAR_ANUNCIO]\n${t}\n[/CREAR_ANUNCIO]`, hoy).preparado!; assert.equal(p.clase, 'equipo'); return p.clase === 'equipo' ? p.b : null!; };
    const x = de('Título: Behringer X32\nTipo: alquiler\nCategoría: pa_sonido\nEstado: como nuevo\nPrecio: 60\nUnidad: día\nCiudad: Barcelona\nDescripción: Con su maleta.\nUrgente: no');
    assert.deepEqual([x.trato, x.categoria, x.estado, x.precio, x.unidad, x.urge], ['alquiler', 'pa_sonido', 'como_nuevo', 60, 'dia', false]);
    const y = de('Título: Correa de guitarra\nTipo: préstamo\nCategoría: otros\nPrecio: 0\nCiudad: Girona\nUrgente: sí');
    assert.deepEqual([y.trato, y.categoria, y.precio, y.urge], ['prestamo', 'accesorios', 0, true]);
    assert.equal(de('Título: Fender Precision\nTipo: venta\nCategoría: bajos\nPrecio: 1.200').precio, 1200);
});
prueba('la ficha usa las palabras que luego se rodean', () => {
    const p = leerRespuesta('[CREAR_PERFIL]\nNombre artístico: Nuria Soler\nQué toca: Bajista y cantante, DJ\nEstilos: Rumba, Latin\nCiudad: Girona\nBio: Toco el bajo desde los quince.\nPrecio desde: vacío\n[/CREAR_PERFIL]', hoy).preparado!;
    assert.equal(p.clase, 'ficha');
    if (p.clase !== 'ficha') return;
    assert.deepEqual(p.f.que.map(x => x.toLowerCase()), ['bajista', 'cantante', 'dj']);
    assert.deepEqual([p.f.estilos, p.f.desde], [['rumba', 'latino'], null]);
    // Antes se llamaban «Formato» y «Géneros»
    const q = leerRespuesta('[CREAR_PERFIL]\nNombre artístico: Rumba Sur\nFormato: banda\nGéneros: rumba\nCiudad: Sitges\nPrecio desde: 900 €\n[/CREAR_PERFIL]', hoy).preparado!;
    assert.ok(q.clase === 'ficha' && q.f.desde === 900 && q.f.que[0].toLowerCase().includes('banda'));
});
prueba('sin asteriscos ni bloques a medias', () => {
    assert.equal(leerRespuesta('**Vale.** ¿Qué día es?\n\n\n[ARTISTA]\nNombre: Rum', hoy).texto, 'Vale. ¿Qué día es?');
});
prueba('lo hablado cabe en lo que admite el servidor y empieza por la persona', () => {
    const larga = Array.from({ length: 40 }, (_, i) => ({ mio: i % 2 === 0, texto: 'x'.repeat(300) }));
    const h = loDicho(larga);
    assert.ok(h.length <= 18 && h.reduce((a, m) => a + m.content.length, 0) <= 5400);
    assert.equal(h[0].role, 'user');
    assert.deepEqual(loDicho([{ mio: false, texto: 'hola' }]), []);
});
prueba('se le recuerda lo que escribió, y lo que salió sin él no cuenta', () => {
    assert.deepEqual(loDicho([{ mio: true, texto: 'una banda' }, { mio: false, texto: 'Estos dos.', crudo: 'Estos dos. [ARTISTA]…' }, { mio: true, texto: '¿y un DJ?' }, { mio: false, texto: 'No puedo.', solo: true }]),
        [{ role: 'user', content: 'una banda' }, { role: 'assistant', content: 'Estos dos. [ARTISTA]…' }, { role: 'user', content: '¿y un DJ?' }]);
});
prueba('de qué se habla: el día y el sitio se van sumando, y una petición nueva empieza de cero', () => {
    const c = ['Sitges', 'Girona'];
    assert.deepEqual(fraseDe(['Busco una banda para una boda', 'En Sitges', 'el 12 de junio'], hoy, c), { falta: 'banda', cuando: '2027-06-12', donde: 'Sitges', q: 'boda' });
    assert.deepEqual(fraseDe(['Una banda en Sitges el 12 de junio', 'y ahora un DJ en Girona'], hoy, c), { falta: 'dj', cuando: '', donde: 'Girona', q: '' });
    assert.deepEqual(fraseDe(['Una banda en Sitges el 12 de junio', '¿y un técnico?'], hoy, c), { falta: 'tecnico', cuando: '2027-06-12', donde: 'Sitges', q: '' });
});
prueba('el título dice lo que se busca o, si no se entiende, lo que se escribió sin alargarse', () => {
    const f = fraseDe(['Una banda en Sitges el 12 de junio'], hoy, ['Sitges']);
    assert.equal(tituloDe('El 12 de junio', f, hoy), 'Bandas para el 12 de junio en Sitges');
    const nada = fraseDe(['Hola'], hoy, []);
    assert.equal(tituloDe('Hola, ¿qué me recomiendas para empezar?', nada, hoy), '«¿qué me recomiendas para empezar»');
    assert.ok(tituloDe('Quiero que toquen algo que haga bailar a mi abuela y a mis primos pequeños a la vez', nada, hoy).length <= 56);
});
prueba('en la pared, lo último arriba y una sola versión de cada papel', () => {
    const b = leerRespuesta('[PUBLISH_EVENT]\nTítulo: Bajista\nBusca: un bajista\nPara: mi grupo\nUbicación: Girona\n[/PUBLISH_EVENT]', hoy).preparado!;
    const t = (id: string, x: Partial<Turno>): Turno => ({ id, mio: false, texto: '', ...x });
    const ids = (ts: Turno[]) => enLaPared(ts).map(x => x.id).join('');
    assert.equal(ids([t('a', { hallazgos: [{ a: '/x', porque: '' }] }), t('b', { preparado: b }), t('c', {}), t('d', { preparado: b })]), 'da');
    assert.equal(ids([t('a', { preparado: b, colgado: '/eventos/1' }), t('b', { preparado: b })]), 'ba');
});
prueba('al reescribirlo, el mismo papel; el siguiente cartel, de otro color', () => {
    const b = leerRespuesta('[PUBLISH_EVENT]\nTítulo: Banda\nBusca: una banda\nPara: una boda\nFecha: 2027-06-12\nUbicación: Sitges\n[/PUBLISH_EVENT]', hoy).preparado!;
    const color = (p: typeof b) => p.clase === 'bolo' ? p.b.color : 'no';
    const uno = conPapel(b, []), t = (x: Partial<Turno>): Turno => ({ id: 'a', mio: false, texto: '', ...x });
    assert.ok(color(uno));
    assert.equal(color(conPapel(b, [t({ preparado: uno }), t({ mio: true, texto: 'más tarde' })])), color(uno));
    assert.notEqual(color(conPapel(b, [t({ preparado: uno, colgado: '/eventos/1' })])), color(uno));
});
prueba('sin él, lo que hay en el muro; y si no hay, se dice', () => {
    const d = { ...OFERTA_VACIA, artistas: ['Rumba Sur', 'Velvet Jam'].map((artistName, i) => ({ id: `a${i}`, userId: `u${i}`, artistName, slug: `s${i}`, city: i ? 'Sitges' : 'Madrid', tags: ['banda'], genres: [], isPublic: true })) } as unknown as DatosOferta;
    const f = fraseDe(['Una banda en Sitges'], hoy, ['Sitges']);
    const r = sinEl(f, d, hoy);
    assert.deepEqual(r.hallazgos?.map(h => h.a), ['/artist/s1', '/artist/s0']);
    assert.match(r.texto, /no puedo contestarte\. Mientras, esto/);
    assert.match(sinEl(f, OFERTA_VACIA, hoy).texto, /aún no hay bandas/);
    assert.match(sinEl(fraseDe(['hola'], hoy, []), d, hoy).texto, /otra vez en un rato/);
    assert.match(sinEl(f, d, hoy, true).texto, /^Dame un minuto/);
});
console.log(`${n} pruebas`);
