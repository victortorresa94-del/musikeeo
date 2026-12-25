import type { Pregunta } from '../../config/webDatos';

// El buscador de la página de preguntas: palabras sueltas, sin tildes y con las que dice la gente
// («¿va sin internet?» también encuentra «cobertura»). Sin React.

const llana = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ');
const VACIAS = new Set('a al algo asi como con cual cuando cuanto cuanta de del donde el ella ellos en es esta este esto estan hace hacer hay la las le lo los me mi mis muy no nos o os para pero por porque puedo puede pueden que quien quiero se si sin sois son su sus te teneis tengo tiene tu un una unos vosotros y ya yo'.split(' '));
/** Lo que se escribe → lo que pone en las respuestas */
const TAMBIEN: [RegExp, string[]][] = [
    [/^(internet|wifi|datos|offline|conexion|red)$/, ['cobertura']],
    [/^(precio|vale|valen|gratis|coste|costar|cobra|cobrais|tarifa|suscripcion|dinero|cuota|pagar|pago)/, ['cuesta', 'comision', 'paga']],
    [/^(comision|porcentaje)/, ['comision', 'cuesta']],
    [/^(cancel|falla|fallan|planton|suspend)/, ['cae']],
    [/^(cancion|setlist|partitura|acorde|letra)/, ['cancionero', 'letras', 'acordes', 'repertorios']],
    [/^(registr|login|entrar|usuario|apuntarme)/, ['cuenta']],
    [/^(iva|factur|contrato)/, ['factura']],
    [/^(altavoz|altavoces|pa|mesa|equipo)$/, ['sonido', 'equipo']],
    [/^(prest|alquil)/, ['alquilar', 'alquiler']],
    [/^(vender|venta|comprar)/, ['publicas', 'instrumentos']],
    [/^(barcelona|madrid|valencia|sevilla|bilbao|malaga|zaragoza|galicia|girona|pueblo|zona)$/, ['ciudad']],
    [/^(bajista|guitarrista|baterista|cantante|teclista|sustituto)/, ['falta', 'grupo']],
];

const raiz = (p: string) => (p.length > 5 ? p.slice(0, Math.max(5, p.length - 2)) : p);
const casa = (busca: string, palabra: string) => palabra.startsWith(busca) || palabra.startsWith(raiz(busca));

/** Las que contestan a lo escrito, la mejor primero. `null` si no se ha escrito nada que buscar */
export function busca(texto: string, todas: Pregunta[]): Pregunta[] | null {
    const pide = llana(texto).split(' ').filter(p => p.length > 1 && !VACIAS.has(p));
    if (!pide.length) return null;
    return todas.map(q => {
        const en = llana(q.p).split(' '), dentro = llana(q.r).split(' ');
        const nota = pide.reduce((n, p) => {
            const suyas = TAMBIEN.filter(([si]) => si.test(p)).flatMap(([, x]) => x), otras = [p, ...suyas];
            // Las que dicen a qué viene («cancela», «gratis») pesan más que «bolo» o «grupo», que están en todas
            return n + (suyas.length ? 1.6 : 1) * Math.max(...otras.map((x, i) => (en.some(w => casa(x, w)) ? 6 : dentro.some(w => casa(x, w)) ? 2 : 0) - (i ? 0.5 : 0)), 0);
        }, 0);
        return { q, nota };
    }).filter(x => x.nota >= Math.max(1.5, pide.length * 1.2)).sort((a, b) => b.nota - a.nota).slice(0, 6).map(x => x.q);
}

export const EJEMPLOS = ['¿Cobráis comisión?', '¿Y si se cae a última hora?', '¿Va sin internet?', '¿Puedo alquilar mi equipo?'];
