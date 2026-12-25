import { cuandoPuede, junta, loQueHace, suma } from '../../src/lib/web/tecnicos.ts';

const fallos: string[] = [], es = (a: unknown, b: unknown) => { if (a !== b) fallos.push(`${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
es(junta([]), ''); es(junta(['luces']), 'luces'); es(junta(['a', 'b', 'c']), 'a, b y c');
es(loQueHace(['luces', 'directo']), 'directo y luces'); es(loQueHace([]), 'aún nada: enciende algo');
es(cuandoPuede([5, 4]), 'viernes y sábado'); es(cuandoPuede([3, 4, 5, 6]), 'de jueves a domingo'); es(cuandoPuede([0, 1, 2, 3, 4, 5, 6]), 'toda la semana');
es(cuandoPuede([0, 1, 2, 5]), 'de lunes a miércoles y sábado'); es(cuandoPuede([]), 'esta semana, nada'); es(cuandoPuede([0, 4, 5]), 'lunes, viernes y sábado');
es(suma(['altavoz', 'micro']), 31); es(suma([]), 0);
if (fallos.length) { console.error(fallos.join('\n')); process.exit(1); }
console.log('técnicos: 13 de 13');
