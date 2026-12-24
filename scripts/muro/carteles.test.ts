// Los carteles del muro. Se prueba solo:
//   node_modules/.bin/esbuild scripts/muro/carteles.test.ts --bundle --platform=node '--define:import.meta.env={"MODE":"test"}' | node
import assert from 'node:assert/strict';
import { anchoAnton, colorDe, enRenglones, giroDe } from '../../src/lib/carteles';

let n = 0;
const prueba = (que: string, f: () => void) => { f(); n++; console.log(`✓ ${que}`); };

prueba('los renglones llenan el papel sin salirse', () => {
    for (const t of ['DJ', 'Boda en Sitges', 'Jazz en la terraza', 'Banda de versiones para fiesta de empresa en Barcelona', 'Electroencefalografista', 'Violinista ceremonia civil · Montserrat 18:00']) {
        const { lineas, talla } = enRenglones(t);
        assert.equal(lineas.join(' '), t);
        for (const l of lineas) assert.ok(anchoAnton(l) * talla <= 85.5, `${l} se sale`);
        assert.ok(lineas.length * talla * 1.09 <= 75);
        assert.ok(talla > 7, `${t}: letra de hormiga (${talla})`);
    }
    assert.deepEqual(enRenglones('Boda en Sitges').lineas, ['Boda en', 'Sitges']);
    assert.deepEqual(enRenglones('Jazz en la terraza').lineas, ['Jazz', 'en la', 'terraza']);
});
prueba('cada bolo, su color y su giro, siempre los mismos', () => {
    const e = (title: string, tags: string[] = []) => ({ id: title, title, tags, type: 'gig' as const });
    assert.equal(colorDe(e('Boda en Sitges')), 'amarillo');
    assert.equal(colorDe(e('DJ para unos 40')), 'coral');
    assert.equal(colorDe(e('Jazz en la terraza')), 'azul');
    assert.equal(colorDe(e('Algo raro')), colorDe(e('Algo raro')));
    assert.equal(giroDe('abc'), giroDe('abc'));
    for (const id of ['a', 'b', 'c', 'dd', 'zz9']) assert.ok(Math.abs(giroDe(id)) >= 0.5 && Math.abs(giroDe(id)) <= 2.2);
});
console.log(`${n} pruebas bien`);
