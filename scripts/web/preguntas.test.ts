import { busca, EJEMPLOS } from '../../src/lib/web/preguntas.ts';
import { GRUPOS_PREGUNTAS } from '../../src/config/webDatos.ts';

// Lo que la gente escribe y qué respuesta tiene que salir la primera.
const todas = GRUPOS_PREGUNTAS.flatMap(g => g.preguntas), fallos: string[] = [];
const sale = (texto: string, trozo: string) => { const r = busca(texto, todas); if (!r?.[0]?.p.includes(trozo)) fallos.push(`«${texto}» → ${r?.[0]?.p ?? 'nada'} (se esperaba «${trozo}»)`); };
sale('¿Cobráis comisión?', 'comisión');
sale('cuanto vale', 'Cuánto cuesta');
sale('¿Va sin internet?', 'sin cobertura');
sale('¿Y si se cae a última hora?', 'se cae');
sale('se cancela el bolo', 'se cae');
sale('¿Puedo alquilar mi equipo?', 'alquilar mi equipo');
sale('tengo una tienda', 'tienda');
sale('hace falta registrarse', 'cuenta');
sale('de donde salen los acordes', 'acordes');
sale('funciona en sevilla', 'ciudad');
if (busca('hola qué tal', todas)?.length) fallos.push('«hola qué tal» no debería encontrar nada');
if (busca('  ¿? ', todas) !== null) fallos.push('sin palabras no se busca');
for (const e of EJEMPLOS) if (!busca(e, todas)?.length) fallos.push(`el ejemplo «${e}» no encuentra nada`);
if (new Set(todas.map(q => q.p)).size !== todas.length) fallos.push('hay preguntas repetidas');
if (fallos.length) { console.error(fallos.join('\n')); process.exit(1); }
console.log(`preguntas: ${10 + 3} búsquedas bien, ${todas.length} preguntas`);
