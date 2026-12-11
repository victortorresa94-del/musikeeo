// Pruebas de las canciones repetidas (11-dic-2026).
// node_modules/.bin/esbuild scripts/importar/duplicadas.test.ts --bundle --platform=node --define:import.meta.env='{"MODE":"test"}' | node
import { buscarDuplicadas, planJuntar } from '../../src/lib/duplicadas';
import type { Cancion, Lista, Repertorio, Tarea } from '../../src/types/cancionero';

let fallos = 0;
const igual = (nombre: string, a: unknown, b: unknown) => {
    const ok = JSON.stringify(a) === JSON.stringify(b);
    if (!ok) fallos++;
    console.log(`${ok ? '✓' : '✗'} ${nombre}${ok ? '' : `\n   esperaba ${JSON.stringify(b)}\n   salió    ${JSON.stringify(a)}`}`);
};
const aj = { semitonos: 0, cejilla: 0, tamano: 18, columnas: 1 } as Cancion['ajustes'];
const c = (id: string, titulo: string, artista = '', texto = '', extra: Partial<Cancion> = {}): Cancion => ({
    id, titulo, artista, texto, ajustes: aj, creadaEn: '2026-11-01T10:00:00Z', actualizadaEn: '2026-11-01T10:00:00Z', ...extra,
});
const letra = 'Am G\nUna línea\nF E\nOtra línea';

const canciones = [
    c('a1', 'Bamboléo', 'Gipsy Kings', letra, { ficha: { tono: 'Em' } }),
    c('a2', 'Bamboleo (Remastered)', 'Gipsy Kings', '', { bpm: 120, portada: 'p.jpg' }),
    c('a3', 'BAMBOLÉO', '', ''),                                  // ficha sin artista: se junta
    c('b1', 'Hoy', 'Gloria Estefan', letra),
    c('b2', 'Hoy', 'Otro', letra),
    c('b3', 'Hoy', '', ''),                                       // dos artistas: no se sabe, se deja
    c('v1', 'Bamboléo', 'Gipsy Kings', letra, { version: 'Víctor', original: 'a2' }),   // tu versión: no es repetida
    c('s1', 'Sola', '', letra),
];
const repertorios: Repertorio[] = [
    { id: 'r1', nombre: 'Pallejà', fecha: '2026-11-14', canciones: ['s1', 'a2', 'a3'], extras: ['a1'], creadaEn: '', actualizadaEn: '' },
    { id: 'r2', nombre: 'Otro', fecha: '', canciones: ['b1'], creadaEn: '', actualizadaEn: '' },
];
const listas: Lista[] = [{ id: 'l1', nombre: 'Rumba', canciones: ['a3', 'a1'], creadaEn: '', actualizadaEn: '' }];
const tareas: Tarea[] = [{ id: 't1', texto: 'Ensayar', prioridad: 'alta', cancionId: 'a2', creadaEn: '', actualizadaEn: '' }];

const grupos = buscarDuplicadas(canciones, repertorios);
igual('un grupo (Bamboléo); Hoy con dos artistas se deja; la versión aparte', grupos.map(g => g.canciones.map(x => x.id).sort()), [['a1', 'a2', 'a3']]);
igual('se propone la que tiene letra', grupos[0].canciones[0].id, 'a1');

const plan = planJuntar(grupos.map(g => ({ canciones: g.canciones })), { canciones, repertorios, listas, tareas }, 'T');
igual('se borran las otras', plan.borrar.sort(), ['a2', 'a3']);
const a1 = plan.guardar.find(x => x.id === 'a1')!;
igual('la que queda coge bpm, portada y conserva su letra y tono', [a1.bpm, a1.portada, a1.texto === letra, a1.ficha?.tono], [120, 'p.jpg', true, 'Em']);
igual('la versión apunta a la que queda', plan.guardar.find(x => x.id === 'v1')?.original, 'a1');
igual('repertorio: ocupa el primer sitio, sin repetir, y sale de extras', [plan.repertorios[0].canciones, plan.repertorios[0].extras], [['s1', 'a1'], []]);
igual('solo cambia el repertorio afectado', plan.repertorios.map(r => r.id), ['r1']);
igual('lista sin repetir', plan.listas[0].canciones, ['a1']);
igual('tarea pasa a la que queda', plan.tareas[0].cancionId, 'a1');

// Elegir otra para que se quede
const plan2 = planJuntar([{ canciones: grupos[0].canciones, queda: 'a2' }], { canciones, repertorios, listas, tareas }, 'T');
const a2 = plan2.guardar.find(x => x.id === 'a2')!;
igual('elegida sin letra: coge la letra más larga y la ficha', [a2.texto === letra, a2.ficha?.tono], [true, 'Em']);
igual('repertorio con la elegida', plan2.repertorios[0].canciones, ['s1', 'a2']);

if (fallos) { console.log(`\n${fallos} fallos`); process.exit(1); } else console.log('\nTodo bien');
