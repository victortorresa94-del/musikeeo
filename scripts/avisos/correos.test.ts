// Los correos de los avisos: que se lean enteros sin imágenes, que nada de lo que escribe la gente se
// convierta en código o en un enlace, y las muestras en /tmp/musikeeo-correos para verlas en el navegador
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { correo, paginaSuelta, sinEnlaces, type Contenido } from '../../api/_correos';

const DONDE = '/tmp/musikeeo-correos', baja = 'https://www.musikeeo.com/api/avisos?baja=avisos-x.y', motivo = 'Te escribimos porque tienes cuenta en Musikeeo y esto estaba sin ver.';
const boton = { texto: 'Contestar', a: 'https://www.musikeeo.com/messages?chat=a_b' };
const MUESTRAS: Record<string, Omit<Contenido, 'baja' | 'motivo'>> = {
    pedido: {
        asunto: 'Marta Vidal te pide para el sábado 13 de febrero', titulo: 'Marta Vidal te pide para el sábado 13 de febrero', previo: 'Hola, nos casamos en Sitges', quien: { nombre: 'Marta Vidal' },
        dice: ['Hola, nos casamos en Sitges y os queremos para el baile. Somos 120 y hay patio.', '¿Lleváis vosotros el sonido?'], filas: [['Qué', 'Boda en Sitges'], ['Cuándo', 'Sábado 13 de febrero, 21:30'], ['Dónde', 'Sitges'], ['Precio', '600 €']], boton,
    },
    trato: {
        asunto: 'La Fragua te propone un trato', titulo: 'La Fragua te propone un trato', previo: '900 €, jue 31 dic a las 22:00, Vic', quien: { nombre: 'La Fragua' },
        filas: [['Qué', 'Banda para Nochevieja'], ['Cuándo', 'Jueves 31 de diciembre, 22:00'], ['Dónde', 'La Fragua, Vic'], ['Precio', '900 €']], boton: { ...boton, texto: 'Ver el trato' },
    },
    apuntados: {
        asunto: 'Pau Riba y 3 más se han apuntado a «Banda para Nochevieja»', titulo: 'Pau Riba y 3 más se han apuntado a «Banda para Nochevieja»', previo: 'Vamos cinco, con equipo propio.', quien: { nombre: 'Pau Riba' },
        dice: ['Vamos cinco, con equipo propio. Tocamos allí el año pasado.'], filas: [['Cuándo', 'Jueves 31 de diciembre, 22:00'], ['Dónde', 'La Fragua, Vic'], ['Precio', '900 €']], boton: { ...boton, texto: 'Ver quiénes son' },
    },
    dentro: {
        asunto: 'Estás dentro de «Banda para Nochevieja»', titulo: 'Estás dentro de «Banda para Nochevieja»', previo: '900 €, jue 31 dic a las 22:00, Vic', quien: { nombre: 'La Fragua', linea: 'Te ha dicho que sí' },
        filas: [['Cuándo', 'Jueves 31 de diciembre, 22:00'], ['Dónde', 'La Fragua, Vic'], ['Precio', '900 €']], boton: { ...boton, texto: 'Ver el bolo' },
    },
    sinConfirmar: { asunto: 'Tienes algo nuevo en Musikeeo', titulo: 'Tienes algo nuevo en Musikeeo', previo: 'Ábrelo para ver quién es.', parrafo: 'Ábrelo desde aquí para ver quién es y qué te dice. Los próximos correos ya te lo contarán.', boton: { ...boton, texto: 'Ver quién es' } },
};
mkdirSync(DONDE, { recursive: true });
for (const [nombre, m] of Object.entries(MUESTRAS)) {
    const c = correo({ ...m, motivo, baja });
    writeFileSync(`${DONDE}/${nombre}.html`, c.html); writeFileSync(`${DONDE}/${nombre}.txt`, c.texto);
    assert.equal(c.asunto, m.asunto);
    // Lo mismo en texto que en HTML: hay quien los lee sin imágenes o con lector de pantalla
    for (const t of [m.titulo, ...(m.dice ?? []), m.parrafo ?? '', ...(m.filas ?? []).flat(), m.boton.texto, baja]) assert.ok(c.texto.includes(t) && c.html.includes(t), `${nombre}: ${t}`);
    assert.ok(c.html.startsWith('<!DOCTYPE html>\n<html lang="es"') && /<h1[ >]/.test(c.html) && !/<img(?![^>]* alt=)/.test(c.html), nombre);
    assert.ok(c.html.length < 100_000, 'Gmail corta los de más de 102 kB');
}
console.log('✓ dicen lo mismo en texto y en HTML');

const malo = correo({ ...MUESTRAS.pedido, asunto: 'x', titulo: '<script>a()</script>', dice: [sinEnlaces('Mira <b>esto</b>: HTTPS://trampa.es/a?b=1 y www.otra.com/x, vale?\nAdiós')], quien: { nombre: '"><img src=x onerror=a()>', foto: 'https://x.es/"onload="a()' }, motivo, baja });
assert.ok(!/<script|onerror=a\(\)>|"onload="|<b>|trampa\.es|otra\.com/i.test(malo.html), malo.html.match(/.{60}(<script|onerror=a\(\)>|"onload="|<b>|trampa\.es|otra\.com).{60}/i)?.[0]);
assert.ok(malo.texto.includes('[enlace] y [enlace] vale?') && malo.html.includes('vale?<br>Adiós'));
console.log('✓ lo que escribe la gente es solo texto, y sin enlaces');

writeFileSync(`${DONDE}/baja.html`, paginaSuelta('¿Dejamos de escribirte?', '<p>No te llegará ningún correo cuando te escriban, te propongan un trato o se apunten a tu bolo.</p><form method="post"><button>No quiero estos correos</button></form>'));
console.log(`Las muestras, en ${DONDE}`);
