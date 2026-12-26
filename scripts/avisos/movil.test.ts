// Los avisos en el móvil: si puede sonar, a dónde lleva cada uno y lo que se avisa más tarde.
//   npm test avisos/movil
import assert from 'node:assert/strict';
import { aBytes, aRuta, apuntar, avisosNuevos, mismaClave, porAvisar, queAparato, quePuede, tachar, tocaDecirlo, type Datos, type Entorno } from '../../src/lib/avisos';
import { haceNada } from '../../src/lib/dias';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };

const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
const iphone = (ua: string, mas: Partial<Entorno> = {}): Entorno => ({ ua, plataforma: 'iPhone', dedos: 5, instalada: false, tieneTodo: false, ...mas });
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

prueba('un iPhone suena desde la pantalla de inicio, y en Safari se dice cómo ponerlo ahí', () => {
    assert.equal(quePuede(iphone(SAFARI)), 'instalar');
    assert.equal(quePuede(iphone(SAFARI, { instalada: true, tieneTodo: true, permiso: 'default' })), 'si');
    assert.equal(quePuede(iphone(SAFARI, { instalada: true, tieneTodo: true, permiso: 'denied' })), 'bloqueado');
});
prueba('Chrome del iPhone también sabe ponerlo; la ventana de Instagram y un iPhone viejo, no', () => {
    assert.equal(quePuede(iphone('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.0.0 Mobile/15E148 Safari/604.1')), 'instalar');
    assert.equal(quePuede(iphone('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22G86 Instagram 410.0.0.1')), 'no');
    assert.equal(quePuede(iphone('Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1')), 'no');
    assert.equal(quePuede(iphone(SAFARI.replace('26.1', '16.3'))), 'no');
    assert.equal(quePuede(iphone(SAFARI.replace('26.1', '16.4'))), 'instalar');
});
prueba('en Android y en el ordenador, sin instalar nada', () => {
    const otro = (ua: string, permiso: string): Entorno => ({ ua, plataforma: 'Linux armv81', dedos: 5, instalada: false, tieneTodo: true, permiso });
    assert.deepEqual([quePuede(otro(ANDROID, 'default')), quePuede(otro(PC, 'granted')), quePuede(otro(PC, 'denied'))], ['si', 'si', 'bloqueado']);
    assert.equal(quePuede({ ...otro(PC, ''), tieneTodo: false }), 'no');
});
prueba('se dice por su nombre: móvil, tableta u ordenador (el iPad se hace pasar por un Mac)', () => {
    const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';
    assert.deepEqual([
        queAparato(iphone(SAFARI)), queAparato({ ua: ANDROID, plataforma: '', dedos: 5 }), queAparato({ ua: ANDROID.replace(' Mobile', ''), plataforma: '', dedos: 5 }),
        queAparato({ ua: MAC, plataforma: 'MacIntel', dedos: 5 }), queAparato({ ua: MAC, plataforma: 'MacIntel', dedos: 0 }), queAparato({ ua: PC, plataforma: 'Win32', dedos: 10 }),
    ], ['este móvil', 'este móvil', 'esta tableta', 'esta tableta', 'este ordenador', 'este ordenador']);
    assert.equal(quePuede({ ua: MAC, plataforma: 'MacIntel', dedos: 5, instalada: false, tieneTodo: false }), 'instalar');
});
prueba('la clave del servidor, y si el móvil se apuntó con esa', () => {
    const clave = Buffer.from([4, 251, 255, 190, 0, 1]), b = aBytes(clave.toString('base64url'));
    assert.deepEqual([...b], [...clave]);
    assert.ok(mismaClave(new Uint8Array(clave).buffer, b));
    assert.ok(!mismaClave(new Uint8Array([4, 251]).buffer, b) && !mismaClave(null, b) && !mismaClave(undefined, b));
});
prueba('al tocarla se va a la ruta de dentro, y nunca a otro sitio', () => {
    const o = 'https://www.musikeeo.com';
    assert.equal(aRuta(`${o}/messages?chat=a_b`, o), '/messages?chat=a_b');
    assert.equal(aRuta('/eventos/1#gente', o), '/eventos/1#gente');
    assert.deepEqual([aRuta('https://otra.com/messages', o), aRuta('javascript:alert(1)', o), aRuta('http://[', o)], [null, null, null]);
});
prueba('se dice que sigue aquí cada cinco minutos, o al momento si ha llegado algo', () => {
    const t = 1_000_000_000;
    assert.equal(tocaDecirlo(t + 60_000, t, 0), false);
    assert.equal(tocaDecirlo(t + 301_000, t, 0), true);
    assert.equal(tocaDecirlo(t + 60_000, t, t + 30_000), true);
    assert.equal(tocaDecirlo(t + 60_000, t, t - 30_000), false, 'ya lo sabía');
    assert.equal(tocaDecirlo(t + 5_000, t, t + 4_000), false, 'sin atosigar');
});
prueba('nuevos son los que han llegado después de mirar la lista', () => {
    const x = (cuando: number) => ({ id: String(cuando), que: 'comentario' as const, titulo: '', texto: '', a: '/', cuando, quien: 'Ana' });
    assert.equal(avisosNuevos({ lista: [x(30), x(20), x(10)], vistoEl: 10 }), 2);
    assert.equal(avisosNuevos(null), 0);
});

// ——— Lo que queda por avisar ———
class Cajon { m = new Map<string, string>(); lleno = false; getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { if (this.lleno) throw new Error('lleno'); this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); } }
const cajon = new Cajon();
(globalThis as { localStorage?: unknown }).localStorage = cajon;
const mensaje = (chat: string, m: string): Datos => ({ que: 'mensaje', chat, mensaje: m });

prueba('de cada conversación queda el último mensaje, y se tacha una sola vez', () => {
    apuntar('yo', mensaje('c1', 'm1')); apuntar('yo', mensaje('c1', 'm2')); apuntar('yo', mensaje('c2', 'm3')); apuntar('yo', { que: 'apuntado', solicitud: 's1' });
    assert.equal(porAvisar('yo').length, 3);
    assert.equal(tachar('yo', mensaje('c1', 'm1')), false, 'ese ya no es el último');
    assert.equal(tachar('yo', mensaje('c1', 'm2')), true);
    assert.equal(tachar('yo', mensaje('c1', 'm2')), false, 'otra pestaña ya lo ha avisado');
    assert.deepEqual(porAvisar('yo'), [mensaje('c2', 'm3'), { que: 'apuntado', solicitud: 's1' }]);
    assert.deepEqual(porAvisar('otro'), []);
});
prueba('con el móvil lleno se queda en la memoria, y no se rompe nada', () => {
    cajon.lleno = true;
    apuntar('lleno', mensaje('c1', 'm1'));
    assert.deepEqual(porAvisar('lleno'), [mensaje('c1', 'm1')]);
    assert.equal(tachar('lleno', mensaje('c1', 'm1')), true);
    cajon.lleno = false;
    cajon.m.set('musikeeo-por-avisar:roto', 'no es json');
    assert.deepEqual(porAvisar('roto'), []);
});
prueba('hace cuánto: la hora, ayer, el día o la fecha', () => {
    const hoy = new Date('2026-12-26T18:00:00'), a = (s: string) => haceNada(new Date(s).getTime(), hoy);
    assert.deepEqual([a('2026-12-26T09:05:00'), a('2026-12-25T23:59:00'), a('2026-12-22T10:00:00'), a('2026-09-12T10:00:00')], ['09:05', 'ayer', 'mar', '12 sept']);
});
console.log(`\n${n} pruebas`);
