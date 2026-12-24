// Pruebas del buscador de toda la app (src/lib/buscar.ts).
// node_modules/.bin/esbuild scripts/buscar/buscar.test.ts --bundle --platform=node | node
import { buscarEnTodo, casiIgual, palabrasBuscadas, type Fichable } from '../../src/lib/buscar';

let fallos = 0;
const igual = (nombre: string, a: unknown, b: unknown) => {
    const ok = JSON.stringify(a) === JSON.stringify(b);
    if (!ok) fallos++;
    console.log(`${ok ? '✓' : '✗'} ${nombre}${ok ? '' : `\n   esperaba ${JSON.stringify(b)}\n   salió    ${JSON.stringify(a)}`}`);
};

const fichas: Fichable[] = [
    { id: 'a1', tipo: 'artista', titulo: 'Rumba Sur', a: '/artist/rumba-sur', campos: ['banda rumba bodas', 'Barcelona'] },
    { id: 'a2', tipo: 'artista', titulo: 'Quartet Nocturn', a: '/artist/quartet-nocturn', campos: ['jazz', 'Sitges'] },
    { id: 'b1', tipo: 'bolo', titulo: 'DJ para boda en la playa', a: '/eventos/b1', campos: ['boda', 'Sitges'] },
    { id: 'b2', tipo: 'bolo', titulo: 'Banda de rumba para una boda', a: '/eventos/b2', campos: ['boda', 'Girona'] },
    { id: 'l1', tipo: 'equipo', titulo: 'Guitarra acústica Yamaha', a: '/market/l1', campos: ['guitarras', 'Sevilla'] },
    { id: 'c1', tipo: 'cancion', titulo: 'Bamboléo', a: '/cancionero/c1', campos: ['Gipsy Kings'] },
    { id: 'p1', tipo: 'pantalla', titulo: 'Musikeers cerca', a: '/mapa', campos: ['mapa zona'] },
];
const ids = (q: string) => buscarEnTodo(q, fichas).flatMap(g => g.items.map(x => x.id));

igual('nada escrito, nada que enseñar', ids('   '), []);
igual('sin tildes ni mayúsculas', ids('BAMBOLEO'), ['c1']);
igual('a medio escribir', ids('bamb'), ['c1']);
igual('varias palabras en campos distintos', ids('dj boda sitges'), ['b1']);
igual('las palabras de relleno no cuentan', palabrasBuscadas('busco una banda para mi boda'), ['banda', 'boda']);
igual('frase entera', ids('busco banda para boda'), ['b2', 'a1']);
igual('el título pesa más que lo demás', ids('rumba')[0], 'a1');
igual('por la ciudad', ids('sitges').sort(), ['a2', 'b1']);
igual('una letra de menos', ids('guitara'), ['l1']);
igual('dos letras bailadas', ids('guitarar yamaha').includes('l1') || ids('giutarra').includes('l1'), true);
igual('por el artista de la canción', ids('gipsy'), ['c1']);
igual('nada que se parezca', ids('trombón'), []);
igual('una pantalla por su sinónimo', ids('mapa'), ['p1']);
igual('casi iguales', [casiIgual('violin', 'vilion'), casiIgual('violin', 'viol'), casiIgual('sala', 'saxo'), casiIgual('bar', 'bat')], [false, false, false, false]);
igual('casi iguales de verdad', [casiIgual('violin', 'voilin'), casiIgual('guitara', 'guitarra'), casiIgual('teclado', 'tecladp')], [true, true, true]);
igual('cuántos hay aunque se enseñen menos', buscarEnTodo('boda', [...Array(9)].map((_, i) => ({ id: `x${i}`, tipo: 'bolo' as const, titulo: `Boda ${i}`, a: '/' })), 4).map(g => [g.items.length, g.total]), [[8, 9]]);

console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
