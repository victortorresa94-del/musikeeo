import assert from 'node:assert/strict';
import { nombreMarca, type Linea } from '../../src/lib/acordes';
import { CANCION, enTono, SALITRE } from '../../src/lib/web/musicos';
import { enOtroTono, HOJA, trozos } from '../../src/lib/web/tono';

let bien = 0;
const prueba = (que: string, f: () => void) => { f(); bien++; console.log(`  ✓ ${que}`); };

prueba('la hoja de la portada cambia de tono como el cancionero, en los doce', () => {
    const marcas = CANCION.lineas.flatMap((l: Linea) => l.tipo === 'acordes' ? l.marcas : l.tipo === 'mixta' ? l.trozos.flatMap(t => t.marca ? [t.marca] : []) : []);
    for (let s = -6; s <= 6; s++) {
        const { nombre, opciones } = enTono(s);
        assert.equal(enOtroTono('Am', s), nombre, `el tono, ${s}`);
        for (const m of marcas) assert.equal(enOtroTono(nombreMarca(m, { ...opciones, semitonos: 0, bemoles: false }), s), nombreMarca(m, opciones), `${s}`);
    }
});
prueba('la letra es la misma que la del atril', () => {
    const limpia = (t: string) => t.replace(/\s+/g, ' ').trim();
    for (const v of HOJA.flatMap(p => p.versos)) assert.ok(SALITRE.includes(limpia(trozos(v).map(t => t[1]).join(''))), v);
});
console.log(`\n${bien} pruebas bien`);
