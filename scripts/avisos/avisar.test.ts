// /api/avisar y /api/avisos: a quién le suena, qué dice, cuándo se manda un correo y, sobre todo, cuándo no
import assert from 'node:assert/strict';
import { acaba, avanza, como, correos, docs, fallos, gente, llama, mira, movil, pon, prueba, registro, salta, sinVerificar, van, type Movil } from './mundo';

const { default: avisar } = await import('../../api/avisar');
const { default: avisos } = await import('../../api/avisos');
const { sello } = await import('../../api/_avisos');

for (const [uid, nombre] of [['marta', 'Marta Vidal'], ['cataleya', 'Cataleya'], ['pau', 'Pau Riba'], ['sala', 'La Fragua']]) {
    gente[uid] = { email: `${uid}@correo.es`, emailVerified: true };
    pon(`publicProfiles/${uid}`, { uid, displayName: nombre, photoURL: uid === 'marta' ? 'https://fotos.es/marta.jpg' : '' });
}
let n = 0;
const chat = (a: string, b: string) => [a, b].sort().join('_');
/** Lo que hace chatService.sendMessage */
function escribe(de: string, a: string, text: string, extra: Record<string, unknown> = {}) {
    const id = `m${++n}`, c = chat(de, a), timestamp = Date.now() + n;
    pon(`chats/${c}/messages/${id}`, { text, senderId: de, timestamp, read: false, ...extra });
    pon(`chats/${c}`, { participants: [de, a], lastMessage: { text, senderId: de, timestamp }, updatedAt: timestamp });
    return { que: 'mensaje', chat: c, mensaje: id };
}
const pide = (de: string, a: string, sobre: Record<string, unknown>) => pon(`chats/${chat(de, a)}`, { participants: [de, a], sobre: { ...sobre, de, desde: Date.now() } });
const lee = (quien: string, otro: string) => pon(`chats/${chat(quien, otro)}`, { visto: { [quien]: Date.now() + n } });
const abre = (uid: string, mas: Record<string, unknown> = {}) => como(avisos, uid, { accion: 'hola', ...mas });
const suyo = (uid: string) => mira([...docs.keys()].find(k => k.startsWith('chats/avisos-') && mira(k)!.uid === uid)!) as Record<string, never>;
/** Empieza de cero: nadie tiene nada pendiente */
async function deCero() { await acaba(); for (const k of [...docs.keys()]) if (k.startsWith('chats/')) docs.delete(k); correos.length = 0; registro.length = 0; await avanza(700); }
async function enciende(uid: string, m: Movil) { const r = await como(avisos, uid, { accion: 'aparato', suscripcion: m.suscripcion }); m.suena.length = 0; return r; }

await prueba('sin haber abierto la app desde que hay avisos, no se guarda ni se manda nada', async () => {
    const r = await como(avisar, 'marta', escribe('marta', 'cataleya', 'Hola'));
    assert.deepEqual([r.estado, r.cuerpo], [202, { va: true }]);
    await acaba();
    assert.equal(correos.length, 0);
    assert.equal([...docs.keys()].filter(k => k.startsWith('chats/avisos-')).length, 0);
});

await prueba('un pedido: suena con quién es y de qué, y a los cuatro minutos sin abrir, un correo con todo', async () => {
    await deCero();
    const m = movil('cataleya-1');
    await abre('cataleya');
    const alta = await enciende('cataleya', m);
    assert.deepEqual([alta.estado, alta.cuerpo.aqui, alta.cuerpo.aparatos], [200, true, 1]);
    pide('marta', 'cataleya', { clase: 'fecha', titulo: 'Boda en Sitges', fecha: '2027-02-13', hora: '21:30', sitio: 'Sitges', precio: 600 });
    await avanza(60);
    await como(avisar, 'marta', escribe('marta', 'cataleya', 'Hola, nos casamos y os queremos. Mi teléfono es el 612 345 678'));
    await avanza(2);
    assert.equal(m.suena.length, 0, 'antes se mira si lo está leyendo');
    await avanza(1);
    assert.deepEqual(m.suena.map(s => [s.web_push, s.app_badge, s.notification.title, s.notification.body, s.notification.navigate, s.notification.icon]), [
        [8030, 1, 'Marta Vidal te pide para el sábado 13 de febrero', 'Hola, nos casamos y os queremos. Mi teléfono es el [teléfono oculto]', 'https://www.musikeeo.com/messages?chat=cataleya_marta', 'https://fotos.es/marta.jpg'],
    ]);
    await avanza(200);
    assert.equal(correos.length, 0, 'ha sonado: se le da tiempo a abrirla');
    await avanza(60);
    assert.equal(correos.length, 1);
    const [c] = correos;
    assert.deepEqual([c.from, c.to, c.subject, c.clave, c.reply_to], ['Musikeeo <avisos@musikeeo.com>', ['cataleya@correo.es'], 'Marta Vidal te pide para el sábado 13 de febrero', 're_uno', 'hola@musikeeo.com']);
    for (const t of ['Hola, nos casamos', 'Qué: Boda en Sitges', 'Cuándo: Sábado 13 de febrero, 21:30', 'Dónde: Sitges', 'Precio: 600 €', 'Contestar: https://www.musikeeo.com/messages?chat=cataleya_marta']) assert.ok(c.text.includes(t), `${t}\n${c.text}`);
    assert.ok(!/612/.test(c.text + c.html + c.subject), 'el teléfono no sale hasta que hay trato');
    assert.match(c.headers['List-Unsubscribe'], /^<https:\/\/www\.musikeeo\.com\/api\/avisos\?baja=avisos-[\w-]{43}\.[\w-]{43}>$/);
    assert.equal(c.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
});

await prueba('si tiene la conversación abierta, nada', async () => {
    await deCero();
    const m = movil('cataleya-2');
    await abre('cataleya'); await enciende('cataleya', m);
    const x = escribe('marta', 'cataleya', '¿Estás?');
    await como(avisar, 'marta', x); lee('cataleya', 'marta');
    await acaba();
    assert.deepEqual([m.suena.length, correos.length], [0, 0]);
});

await prueba('si abre la app antes de que toque el correo, no hay correo', async () => {
    await deCero();
    const m = movil('cataleya-3');
    await abre('cataleya'); await enciende('cataleya', m);
    await avanza(120);
    await como(avisar, 'marta', escribe('marta', 'cataleya', '¿Estás?'));
    await avanza(30);
    assert.equal(m.suena.length, 1);
    assert.equal(m.suena[0].notification.title, 'Marta Vidal', 'como WhatsApp: quién, y lo que dice');
    assert.equal(suyo('cataleya').sinAbrir[0], 'chat_cataleya_marta');
    await abre('cataleya');
    assert.deepEqual(suyo('cataleya').sinAbrir, []);
    await acaba();
    assert.equal(correos.length, 0);
});

await prueba('tres mensajes seguidos: suenan los tres, un número en el icono y un solo correo con los tres', async () => {
    await deCero();
    const m = movil('cataleya-4');
    await abre('cataleya'); await enciende('cataleya', m); await avanza(120);
    for (const t of ['Hola', '¿Tocáis el 14?', 'Es en Sitges, mira https://trampa.es/x']) { await como(avisar, 'marta', escribe('marta', 'cataleya', t)); await avanza(5); }
    assert.deepEqual(m.suena.map(s => s.app_badge), [1, 1, 1]);
    assert.equal(new Set(m.suena.map(s => s.notification.tag)).size, 1, 'el nuevo tapa al anterior');
    await acaba();
    assert.equal(correos.length, 1);
    assert.ok(correos[0].text.includes('«Hola»\n«¿Tocáis el 14?»\n«Es en Sitges, mira [enlace]»'), correos[0].text);
    assert.equal(correos[0].subject, 'Marta Vidal te ha escrito');
    // Sigue sin abrirla: lo siguiente que le diga no trae otro correo hasta que pase un día
    await como(avisar, 'marta', escribe('marta', 'cataleya', '¿Hola?')); await acaba();
    assert.equal(correos.length, 1);
    salta(24);
    await como(avisar, 'marta', escribe('marta', 'cataleya', '¿Sigues ahí?')); await acaba();
    assert.equal(correos.length, 2);
});

await prueba('sin notificaciones encendidas, el correo sale al minuto', async () => {
    await deCero();
    await abre('pau'); await avanza(120);
    await como(avisar, 'marta', escribe('marta', 'pau', 'Hola Pau'));
    await avanza(50);
    assert.equal(correos.length, 0);
    await avanza(20);
    assert.equal(correos.length, 1);
});

await prueba('mientras toca no suena: le llega el correo', async () => {
    await deCero();
    const m = movil('cataleya-5'), otro = movil('cataleya-6');
    await abre('cataleya'); await enciende('cataleya', m);
    await abre('cataleya', { endpoint: m.suscripcion.endpoint, tocando: true });
    await avanza(120);
    await como(avisar, 'marta', escribe('marta', 'cataleya', 'Hola')); await avanza(70);
    assert.deepEqual([m.suena.length, correos.length], [0, 1]);
    // El ordenador de casa, que no está en el escenario, sí suena
    await enciende('cataleya', otro);
    await como(avisar, 'marta', escribe('marta', 'cataleya', '¿Hola?')); await avanza(5);
    assert.deepEqual([m.suena.length, otro.suena.length], [0, 1]);
    // Y al salir de Tocar vuelve a sonar
    await abre('cataleya', { endpoint: m.suscripcion.endpoint });
    await como(avisar, 'marta', escribe('marta', 'cataleya', 'Vale')); await avanza(5);
    assert.deepEqual([m.suena.length, otro.suena.length], [1, 2]);
});

await prueba('un trato propuesto, aceptado y rechazado', async () => {
    await deCero();
    const m = movil('marta-1'), c = movil('cataleya-7');
    await abre('marta'); await enciende('marta', m); await abre('cataleya'); await enciende('cataleya', c); await avanza(120);
    const p = escribe('cataleya', 'marta', 'Sábado 13…', { tipo: 'propuesta', propuesta: { fecha: '2027-02-13', hora: '21:30', sitio: 'Sitges', cache: 1200, que: 'Boda en Sitges' } });
    await como(avisar, 'cataleya', p); await avanza(5);
    assert.deepEqual([m.suena[0].notification.title, m.suena[0].notification.body], ['Cataleya te propone un trato', '1.200 €, sáb 13 feb a las 21:30, Sitges']);
    const si = escribe('marta', 'cataleya', 'Trato hecho. …', { tipo: 'respuesta', propuestaId: p.mensaje, aceptada: true });
    lee('marta', 'cataleya');
    await como(avisar, 'marta', si); await avanza(5);
    assert.deepEqual([c.suena[0].notification.title, c.suena[0].notification.body], ['Trato hecho con Marta Vidal', '1.200 €, sáb 13 feb a las 21:30, Sitges']);
    await acaba();
    assert.deepEqual(correos.map(x => [x.to[0], x.subject]), [['cataleya@correo.es', 'Trato hecho con Marta Vidal']]);
    assert.ok(correos[0].text.includes('Precio: 1.200 €'));
    const no = escribe('marta', 'cataleya', 'A este trato, no', { tipo: 'respuesta', propuestaId: p.mensaje, aceptada: false });
    await como(avisar, 'marta', no); await avanza(5);
    assert.equal(c.suena[1].notification.title, 'Marta Vidal no ha aceptado el trato');
});

await prueba('se apuntan a su bolo: suena, queda en «Avisos» y va por correo; un segundo no trae otro', async () => {
    await deCero();
    const m = movil('sala-1');
    await abre('sala'); await enciende('sala', m); await avanza(120);
    pon('events/e1', { title: 'Banda para Nochevieja', organizerId: 'sala', date: '2026-12-31T22:00', location: 'Vic, Barcelona', price: 900, detalles: { lugar: 'La Fragua' } });
    pon('applications/s1', { eventId: 'e1', applicantId: 'marta', organizerId: 'sala', status: 'pending', message: 'Vamos cinco. Escríbeme a marta@correo.es' });
    await como(avisar, 'marta', { que: 'apuntado', solicitud: 's1' }); await avanza(5);
    assert.deepEqual([m.suena[0].notification.title, m.suena[0].notification.body, m.suena[0].notification.navigate], ['Marta Vidal se ha apuntado a «Banda para Nochevieja»', 'Vamos cinco. Escríbeme a [email oculto]', 'https://www.musikeeo.com/eventos/e1#postulaciones'], 'lleva a quién se ha apuntado, no al principio del bolo');
    pon('applications/s2', { eventId: 'e1', applicantId: 'pau', organizerId: 'sala', status: 'pending', message: '' });
    await como(avisar, 'pau', { que: 'apuntado', solicitud: 's2' });
    await como(avisar, 'pau', { que: 'apuntado', solicitud: 's2' }); await avanza(5);
    assert.deepEqual(m.suena.map(s => s.app_badge), [1, 1], 'dos veces el mismo aviso suena una');
    const r = await abre('nadie').catch(() => null); assert.equal(r?.estado, 401);
    await acaba();
    assert.deepEqual(correos.map(c => c.subject), ['Marta Vidal y 1 más se han apuntado a «Banda para Nochevieja»']);
    assert.ok(correos[0].text.includes('Dónde: La Fragua, Vic') && correos[0].text.includes('Cuándo: Jueves 31 de diciembre, 22:00'), correos[0].text);
    const { cuerpo } = await abre('sala');
    assert.deepEqual((cuerpo.lista as { titulo: string }[]).map(x => x.titulo), ['Pau Riba se ha apuntado a «Banda para Nochevieja»', 'Marta Vidal se ha apuntado a «Banda para Nochevieja»']);
    assert.ok((cuerpo.lista as { cuando: number }[])[0].cuando > Number(cuerpo.vistoEl), 'salen como nuevos hasta que los mira');
    const visto = await como(avisos, 'sala', { accion: 'visto' });
    assert.ok((visto.cuerpo.lista as { cuando: number }[])[0].cuando <= Number(visto.cuerpo.vistoEl));
});

await prueba('un sí va también por correo; un no, solo a «Avisos»', async () => {
    await deCero();
    await abre('marta'); await abre('pau'); await avanza(120);
    pon('applications/s1', { status: 'accepted' }); pon('applications/s2', { status: 'rejected' });
    await como(avisar, 'sala', { que: 'respuesta', solicitud: 's1' }); await como(avisar, 'sala', { que: 'respuesta', solicitud: 's2' });
    await acaba();
    assert.deepEqual(correos.map(c => [c.to[0], c.subject]), [['marta@correo.es', 'Estás dentro de «Banda para Nochevieja»']]);
    assert.equal((suyo('pau').lista as { titulo: string }[])[0].titulo, 'Esta vez no ha sido: «Banda para Nochevieja»');
});

await prueba('una ventana abierta sin nadie delante no le quita el correo', async () => {
    await deCero();
    await abre('sala'); await avanza(120);
    pon('applications/s9', { eventId: 'e1', applicantId: 'marta', organizerId: 'sala', status: 'pending', message: '' });
    await como(avisar, 'marta', { que: 'apuntado', solicitud: 's9' }); await avanza(5);
    // Lo que hace la app al enseñarlo: trae la lista, y nada más
    const r = await como(avisos, 'sala', { accion: 'lista' });
    assert.deepEqual((r.cuerpo.lista as { titulo: string }[]).map(x => x.titulo), ['Marta Vidal se ha apuntado a «Banda para Nochevieja»']);
    await acaba();
    assert.equal(correos.length, 1);
});

await prueba('un comentario en su vídeo suena y queda en la lista, sin correo', async () => {
    await deCero();
    const m = movil('cataleya-8');
    await abre('cataleya'); await enciende('cataleya', m);
    pon('posts/p1', { authorId: 'cataleya', mediaType: 'video' }); pon('interacciones/post_p1/comentarios/c1', { autorId: 'marta', texto: '¡Qué bien suena!' });
    await como(avisar, 'marta', { que: 'comentario', objetivo: 'post_p1', comentario: 'c1' }); await acaba();
    assert.deepEqual([m.suena[0].notification.title, m.suena[0].notification.navigate, correos.length], ['Marta Vidal ha comentado tu vídeo', 'https://www.musikeeo.com/feed?reel=p1&comentarios=1', 0]);
    // El de presentación de un artista está en su ficha
    pon('artists/a1', { userId: 'cataleya', slug: 'cataleya-7009' }); pon('interacciones/artista_a1/comentarios/c2', { autorId: 'marta', texto: '¿Venís a Vic?' });
    await como(avisar, 'marta', { que: 'comentario', objetivo: 'artista_a1', comentario: 'c2' }); await acaba();
    assert.equal(m.suena[1].notification.navigate, 'https://www.musikeeo.com/artist/cataleya-7009?reel=artista-a1&comentarios=1');
});

await prueba('lo que apaga en Ajustes no le llega, y lo demás sí', async () => {
    await deCero();
    const m = movil('cataleya-9');
    await abre('cataleya'); await enciende('cataleya', m); await avanza(120);
    const r = await como(avisos, 'cataleya', { accion: 'ajustes', comentarios: false, correo: false, loQueSea: true, mensajes: 'no' });
    assert.deepEqual(r.cuerpo.ajustes, { correo: false, mensajes: true, bolos: true, comentarios: false });
    pon('interacciones/post_p1/comentarios/c2', { autorId: 'marta', texto: 'Otra' });
    await como(avisar, 'marta', { que: 'comentario', objetivo: 'post_p1', comentario: 'c2' });
    await como(avisar, 'marta', escribe('marta', 'cataleya', 'Hola')); await acaba();
    assert.deepEqual([m.suena.map(s => s.notification.title), correos.length], [['Marta Vidal'], 0]);
    assert.equal((suyo('cataleya').lista as unknown[]).length, 1, 'el comentario queda en la lista');
});

await prueba('un correo sin confirmar no lleva nombres ni lo que ha escrito nadie, y se confirma al abrirlo', async () => {
    await deCero();
    gente.pau.emailVerified = false;
    await abre('pau'); await avanza(120);
    await como(avisar, 'marta', escribe('marta', 'pau', 'Un secreto')); await acaba();
    const [c] = correos;
    assert.equal(c.subject, 'Tienes algo nuevo en Musikeeo');
    assert.ok(!/Marta|secreto/.test(c.html + c.text + c.subject));
    const enlace = new URL(c.text.match(/Ver quién es: (\S+)/)![1]);
    assert.equal(`${enlace.pathname}?chat=${enlace.searchParams.get('chat')}`, '/messages?chat=marta_pau');
    await abre('marta', { correo: enlace.searchParams.get('correo') });
    assert.equal(suyo('marta').correoOk, true, 'el suyo ya lo estaba');
    await abre('pau', { correo: 'x'.repeat(43) });
    assert.equal(suyo('pau').correoOk, false, 'con un sello inventado, no');
    await abre('pau', { correo: enlace.searchParams.get('correo') });
    assert.equal(suyo('pau').correoOk, true);
    await avanza(120);
    await como(avisar, 'marta', escribe('marta', 'pau', 'Ahora sí')); await acaba();
    assert.equal(correos[1].subject, 'Marta Vidal te ha escrito');
    gente.pau.email = 'otro@correo.es'; await avanza(120); await abre('pau');
    assert.equal(suyo('pau').correoOk, false, 'si cambia de dirección, otra vez sin confirmar');
    // El sello va antes del ancla: detrás no lo leería nadie, y no se llegaría a quien se ha apuntado
    pon('events/ep', { title: 'Boda en Vic', organizerId: 'pau', date: '2026-12-31T22:00' });
    pon('applications/sp', { eventId: 'ep', applicantId: 'marta', organizerId: 'pau', status: 'pending', message: '' });
    await avanza(120); await como(avisar, 'marta', { que: 'apuntado', solicitud: 'sp' }); await acaba();
    const suBolo = new URL(correos.at(-1)!.text.match(/Ver quién es: (\S+)/)![1]);
    assert.deepEqual([suBolo.pathname, suBolo.hash, suBolo.searchParams.get('correo')?.length], ['/eventos/ep', '#postulaciones', 43]);
    gente.pau = { email: 'pau@correo.es', emailVerified: true };
});

await prueba('«No quiero estos correos»: desde el correo, sin entrar, y sin que lo pulse un antivirus', async () => {
    await deCero();
    await abre('cataleya'); await avanza(120);
    await como(avisar, 'marta', escribe('marta', 'cataleya', 'Hola')); await acaba();
    const baja = new URL(correos[0].headers['List-Unsubscribe'].slice(1, -1)).searchParams.get('baja')!;
    const mirar = await llama(avisos, { method: 'GET', query: { baja } });
    assert.ok(mirar.texto.includes('<form method="post">') && (suyo('cataleya').ajustes as { correo: boolean }).correo);
    const mal = await llama(avisos, { method: 'POST', query: { baja: `${baja.slice(0, -1)}x` } });
    assert.ok(mal.estado === 404 && (suyo('cataleya').ajustes as { correo: boolean }).correo);
    const hecho = await llama(avisos, { method: 'POST', query: { baja }, body: 'List-Unsubscribe=One-Click' });
    assert.ok(hecho.texto.includes('Hecho') && !(suyo('cataleya').ajustes as { correo: boolean }).correo);
});

await prueba('mientras el dominio no esté verificado, sale por el de reserva, y vuelve solo', async () => {
    await deCero();
    sinVerificar.add('musikeeo.com');
    await abre('pau'); await avanza(120);
    await como(avisar, 'marta', escribe('marta', 'pau', 'Uno')); await acaba();
    await avanza(120); await abre('pau'); await avanza(1);
    await como(avisar, 'marta', escribe('marta', 'pau', 'Dos')); await acaba();
    sinVerificar.clear(); await avanza(700); await abre('pau'); await avanza(1);
    await como(avisar, 'marta', escribe('marta', 'pau', 'Tres')); await acaba();
    assert.deepEqual(correos.map(c => [c.clave, c.from.match(/@([^>]+)/)![1]]), [['re_dos', 'reserva.es'], ['re_dos', 'reserva.es'], ['re_uno', 'musikeeo.com']]);
});

await prueba('si la clave del primero ya no vale, sale por el de reserva', async () => {
    await deCero();
    await abre('pau'); await avanza(120);
    fallos.push(401);
    await como(avisar, 'marta', escribe('marta', 'pau', 'Uno')); await acaba();
    assert.deepEqual(correos.map(c => c.clave), ['re_dos']);
    await avanza(700);
});

await prueba('si Resend falla un momento se insiste, y si no hay manera no se da por enviado', async () => {
    await deCero();
    await abre('pau'); await avanza(120);
    fallos.push(500, 429);
    await como(avisar, 'marta', escribe('marta', 'pau', 'Uno')); await acaba();
    assert.equal(correos.length, 1);
    await avanza(120); await abre('pau'); await avanza(1);
    fallos.push(422, 422);
    await como(avisar, 'marta', escribe('marta', 'pau', 'Dos')); await acaba();
    assert.equal(correos.length, 1);
    assert.ok(registro.some(r => r.includes('avisos: correo 422')));
    await como(avisar, 'marta', escribe('marta', 'pau', 'Tres')); await acaba();
    assert.equal(correos.length, 2, 'el siguiente lo vuelve a intentar');
});

await prueba('un móvil que ya no está se quita solo', async () => {
    await deCero();
    const m = movil('cataleya-10');
    await abre('cataleya'); await enciende('cataleya', m); m.estado = 410; await avanza(120);
    await como(avisar, 'marta', escribe('marta', 'cataleya', 'Hola')); await avanza(70);
    assert.deepEqual([suyo('cataleya').aparatos, correos.length], [[], 1], 'y como no ha sonado, el correo sale al minuto');
});

await prueba('el mismo móvil encendido en un enlace de prueba y en musikeeo.com suena una vez, no dos', async () => {
    await deCero();
    const enPrueba = movil('cataleya-prueba'), deVerdad = movil('cataleya-verdad'), en = (donde?: string) => { if (donde) process.env.VERCEL_ENV = donde; else delete process.env.VERCEL_ENV; };
    await abre('cataleya');
    en('preview'); await enciende('cataleya', enPrueba);
    en('production'); await enciende('cataleya', deVerdad); await avanza(120);
    await como(avisar, 'marta', escribe('marta', 'cataleya', 'Hola')); await avanza(5);
    assert.deepEqual([enPrueba.suena.length, deVerdad.suena.length], [0, 1]);
    en('preview');
    await como(avisar, 'marta', escribe('marta', 'cataleya', 'Desde el enlace de prueba')); await avanza(5);
    assert.deepEqual([enPrueba.suena.length, deVerdad.suena.length], [1, 2], 'y en el enlace se puede probar entero');
    en();
    await acaba();
});

await prueba('no se puede avisar con lo que ha hecho otro, ni con algo viejo, ni con un bolo que no es suyo', async () => {
    await deCero();
    await abre('cataleya'); await avanza(120);
    const x = escribe('marta', 'cataleya', 'Hola'), no = async (uid: string, b: unknown) => (await como(avisar, uid, b)).estado;
    assert.equal(await no('pau', x), 404, 'no está en esa conversación');
    assert.equal(await no('cataleya', x), 404, 'no lo escribió ella');
    assert.equal(await no('marta', { ...x, mensaje: '../otra' }), 404);
    assert.equal(await no('marta', { que: 'loquesea' }), 404);
    assert.equal(await no('nadie', x), 401);
    pon('applications/s3', { eventId: 'e1', applicantId: 'marta', organizerId: 'cataleya', status: 'pending', message: 'x' });
    assert.equal(await no('marta', { que: 'apuntado', solicitud: 's3' }), 404, 'el bolo es de la sala, no de Cataleya');
    await avanza(601);
    assert.equal(await no('marta', x), 404, 'de hace más de diez minutos');
    await acaba();
    assert.equal(correos.length, 0);
});

await prueba('un aparato que no es un navegador no se apunta, y uno que no suena tampoco', async () => {
    await deCero();
    const m = movil('cataleya-11'), mal = async (s: unknown) => (await como(avisos, 'cataleya', { accion: 'aparato', suscripcion: s })).estado;
    assert.equal(await mal({ ...m.suscripcion, endpoint: 'https://169.254.169.254/latest' }), 400);
    assert.equal(await mal({ ...m.suscripcion, endpoint: 'https://fcm.googleapis.com.trampa.es/x' }), 400);
    assert.equal(await mal({ endpoint: m.suscripcion.endpoint }), 400);
    m.estado = 403;
    assert.equal(await mal(m.suscripcion), 502);
    assert.equal(docs.size && [...docs.keys()].some(k => k.startsWith('chats/avisos-')), false);
});

await prueba('al borrar la cuenta no queda nada suyo', async () => {
    await deCero();
    const m = movil('cataleya-12');
    await abre('cataleya'); await enciende('cataleya', m);
    const donde = [...docs.keys()].find(k => k.startsWith('chats/avisos-'))!;
    assert.equal((await como(avisos, 'cataleya', { accion: 'borrar' })).estado, 200);
    assert.deepEqual(mira(donde), { participants: ['robot', 'robot'], updatedAt: 0 });
    await como(avisar, 'marta', escribe('marta', 'cataleya', 'Hola')); await acaba();
    assert.deepEqual([m.suena.length, correos.length], [0, 0]);
});

await prueba('la prueba de salud dice si se sigue cuatro minutos después de haber contestado', async () => {
    await deCero();
    const salud = sello('salud', 'mira'), detras = async () => (await llama(avisos, { method: 'GET', query: { salud } })).cuerpo.detras;
    assert.equal((await llama(avisar, { method: 'GET', query: { salud: 'x'.repeat(43) } })).estado, 404);
    await detras(); await avanza(1);
    const { estado, cuerpo } = await llama(avisar, { method: 'GET', query: { salud } });
    assert.equal(estado, 202);
    await avanza(230); assert.notEqual(await detras(), cuerpo.desde);
    await avanza(15); assert.equal(await detras(), cuerpo.desde);
});

await prueba('dos a la vez no se pisan', async () => {
    await deCero();
    await abre('sala'); await avanza(120);
    for (let i = 0; i < 6; i++) { gente[`g${i}`] = { email: `g${i}@x.es`, emailVerified: true }; pon(`applications/v${i}`, { eventId: 'e1', applicantId: `g${i}`, organizerId: 'sala', status: 'pending', message: '' }); }
    await Promise.all([0, 1, 2, 3, 4, 5].map(i => como(avisar, `g${i}`, { que: 'apuntado', solicitud: `v${i}` })));
    await acaba();
    assert.equal((suyo('sala').lista as unknown[]).length, 6);
    assert.equal(correos.length, 1);
});

console.log(`\n${van()} pruebas de los avisos`);
