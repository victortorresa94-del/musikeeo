import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { acciones, DONDE, PUEBLO, QUIEN } from '../../src/lib/web/cartel';
import { PLATOS } from '../../src/lib/web/platos';
import { RUTA_WEB } from '../../src/lib/web/ruta';
import { BORRADORES, conParametros, faltaDecir } from '../../src/lib/colgar';
import { faltaDe } from '../../src/config/faltas';

let bien = 0;
const prueba = (que: string, f: () => void) => { f(); bien++; console.log(`  ✓ ${que}`); };
const HOY = new Date(2026, 11, 24, 12);

prueba('cada cartel de la web llega a la app con todo puesto', () => {
    for (const q of QUIEN.filter(x => x.falta !== 'bolo')) for (const para of q.para) for (const donde of DONDE) {
        const [ruta, resto] = acciones(q, donde, para)[0].destino.split('?'), p = new URLSearchParams(resto), clase = p.get('para') === 'grupo' ? 'grupo' : 'bolo';
        assert.equal(ruta, '/publicar');
        const b = conParametros(BORRADORES, clase, p, HOY)[clase];
        assert.deepEqual([b.falta, b.pide, b.motivo, b.donde, b.color], [q.falta, q.texto, para, donde === PUEBLO ? '' : donde, 'amarillo'], `${q.texto} ${para}`);
        // Solo queda por decir lo que la web no pregunta
        assert.deepEqual(faltaDecir({ ...BORRADORES, [clase]: b }, clase), [...(clase === 'bolo' ? ['cuando'] : []), ...(donde === PUEBLO ? ['donde'] : []), ...(clase === 'bolo' ? ['cuanto'] : [])]);
    }
});
prueba('quien busca un bolo va a verlos', () => assert.deepEqual(acciones(QUIEN.find(q => q.falta === 'bolo')!, 'Sitges', 'mi trío').map(a => a.destino), ['/muro/bolo?donde=Sitges', '/register']));
prueba('todo lo que sale en la portada tiene su sitio en el muro, y su dibujo', () => {
    for (const d of [...PLATOS, ...RUTA_WEB].map(x => x.destino)) assert.ok(faltaDe(/^\/muro\/([a-z]+)/.exec(d)?.[1]), d);
    for (const f of [...QUIEN.map(q => q.figura), ...RUTA_WEB.map(p => p.figura.n)]) assert.ok(existsSync(`public/images/figuras/${f}.webp`), f);
});
console.log(`\n${bien} pruebas bien`);
