import { curva, enAltura, horaDe, minutoEn, quedan, type Punto } from '../../src/lib/web/historia.ts';

const fallos: string[] = [], es = (que: string, a: unknown, b: unknown) => { if (a !== b) fallos.push(`${que}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
const p: Punto[] = [[100, 0], [500, 1000], [200, 1600]];
es('empieza', enAltura(p, -50).x, 100); es('acaba', enAltura(p, 9999).x, 200);
es('a mitad del primer tramo', Math.round(enAltura(p, 500).x), 300);
es('en el punto', Math.round(enAltura(p, 1000).x), 500);
es('vertical en los puntos', Math.abs(Math.round(enAltura(p, 999.9).giro)), 0);
es('yendo a la derecha mira a la derecha', enAltura(p, 500).giro < -10, true);
es('yendo a la izquierda mira a la izquierda', enAltura(p, 1300).giro > 10, true);
es('no salta de tramo', Math.abs(enAltura(p, 999).x - enAltura(p, 1001).x) < 2, true);
es('trazado', curva(p).split('C').length, 3);
const a = [100, 800, 1500, 2300, 3200];
es('21:30', horaDe(minutoEn(a, 0)), '21:30'); es('21:37', horaDe(minutoEn(a, 800)), '21:37'); es('21:44', horaDe(minutoEn(a, 1500)), '21:44');
es('21:53', horaDe(minutoEn(a, 2300)), '21:53'); es('21:59', horaDe(minutoEn(a, 3199)), '21:59'); es('22:00', horaDe(minutoEn(a, 3200)), '22:00');
es('nunca atrás', Array.from({ length: 340 }, (_, i) => minutoEn(a, i * 10)).every((m, i, t) => !i || m >= t[i - 1]), true);
es('quedan', quedan(7), 'Quedan 23 minutos'); es('queda uno', quedan(29), 'Queda 1 minuto'); es('ya', quedan(30), 'A tocar');
if (fallos.length) { console.error(fallos.join('\n')); process.exit(1); }
console.log('historia: 19 de 19');
