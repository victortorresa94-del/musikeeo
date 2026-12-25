// Lo que se pide, en una frase: «Me falta un bajista para el sábado en Girona». Aquí se lee lo que alguien
// escribe y se dice de vuelta. Sin React ni Firebase (scripts/frase/frase.test.ts).
import { FALTAS, faltaDe } from '../config/faltas';
import { papelDe } from './escenario';
import { dia, diasHasta, enTexto } from './dias';
import { norm } from '../components/bolos/tablon';

export interface Frase {
    /** Qué falta: la clave de config/faltas.ts, o '' (lo que sea) */
    falta: string;
    /** 'finde', 'AAAA-MM-DD', 'AAAA-MM' o '' (cuando sea) */
    cuando: string;
    /** Una ciudad, o '' (donde sea) */
    donde: string;
    /** Lo demás que se escribió: «flamenco», «barato» */
    q: string;
}
export const FRASE_VACIA: Frase = { falta: '', cuando: '', donde: '', q: '' };

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const mas = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const VACIAS = new Set(['me', 'nos', 'falta', 'faltan', 'busco', 'buscamos', 'necesito', 'necesitamos', 'quiero', 'un', 'una', 'unos', 'unas', 'el', 'la', 'los', 'las', 'para', 'por', 'de', 'del', 'al', 'a', 'en', 'con', 'y', 'que', 'mi', 'cerca', 'algo', 'alguien', 'este', 'esta', 'proximo', 'proxima', 'dia', 'noche']);

/** Maneras de pedir cada cosa, las largas antes: «técnico de sonido» gana a «sonido» */
const DICHOS: [string, string][] = FALTAS.flatMap(f => [
    ...[f.nombre, f.nombre.replace(/^(un|una|algo de) /, ''), f.varios, f.id, ...(f.dicho || [])],
    ...(f.papel ? [papelDe(f.papel).quien] : []),
].map((d): [string, string] => [norm(d), f.id])).sort((a, b) => b[0].length - a[0].length);

/** «bajista el sábado en girona» → qué, cuándo y dónde. Lo que no se entiende se queda en `q` */
export function leerFrase(texto: string, hoy: Date, ciudades: string[] = []): Frase {
    const f: Frase = { ...FRASE_VACIA };
    let t = ` ${norm(texto).replace(/[^a-z0-9ñ/]+/g, ' ').trim()} `;
    const quita = (re: RegExp) => { const m = t.match(re); if (m) t = t.replace(m[0], ' '); return m; };
    const hoyDia = dia(enTexto(hoy));

    // Dónde: una ciudad conocida, o lo que va detrás de «en»
    const conocida = [...ciudades].sort((a, b) => b.length - a.length).find(c => c && t.includes(` ${norm(c)} `));
    if (conocida) { f.donde = conocida; t = t.replace(new RegExp(` (?:en |cerca de |por )?${norm(conocida)} `), ' '); }

    // Cuándo: «14/1», «2 de enero», «en enero», «el sábado», «este finde», «esta noche»
    const m1 = quita(/ (?:el )?(\d{1,2})\/(\d{1,2}) /), m2 = m1 ? null : quita(new RegExp(` (?:el )?(?:dia )?(\\d{1,2})(?: de)? (${MESES.join('|')}) `));
    const fecha = (d: number, m: number) => { const x = new Date(hoyDia.getFullYear(), m, d, 12); if (x < hoyDia) x.setFullYear(x.getFullYear() + 1); return x.getMonth() === m ? enTexto(x) : ''; };
    if (m1) f.cuando = fecha(Number(m1[1]), Number(m1[2]) - 1);
    else if (m2) f.cuando = fecha(Number(m2[1]), MESES.indexOf(m2[2]));
    else if (quita(/ (?:para |en )?(?:nochevieja|fin de ano) /)) f.cuando = fecha(31, 11);
    else if (quita(/ (?:para )?(?:hoy|esta noche|esta tarde|ahora|ya|urgente) /)) f.cuando = enTexto(hoyDia);
    else if (quita(/ (?:para )?manana(?: por la noche)? /)) f.cuando = enTexto(mas(hoyDia, 1));
    else if (quita(/ (?:para )?(?:este |el )?(?:finde|fin de semana) /)) f.cuando = 'finde';
    else {
        const s = quita(new RegExp(` (?:para )?(?:el |este |proximo )*(${DIAS.join('|')})(?: que viene)? `)), m = s ? null : quita(new RegExp(` (?:para |en )?(${MESES.join('|')}) `));
        if (s) f.cuando = enTexto(mas(hoyDia, (DIAS.indexOf(s[1]) - hoyDia.getDay() + 7) % 7));
        else if (m) { const n = MESES.indexOf(m[1]); f.cuando = `${hoyDia.getFullYear() + (n < hoyDia.getMonth() ? 1 : 0)}-${String(n + 1).padStart(2, '0')}`; }
    }

    // Qué
    const que = DICHOS.find(([d]) => t.includes(` ${d} `));
    if (que) { f.falta = que[1]; t = t.replace(` ${que[0]} `, ' '); }
    if (!f.donde) {
        const en = t.match(/ (?:en|cerca de) ([a-zñ]{3,}(?: [a-zñ]{4,})?) *$/);
        if (en && !VACIAS.has(en[1])) { f.donde = en[1].replace(/(^|\s)\S/g, l => l.toUpperCase()); t = t.replace(en[0], ' '); }
    }
    f.q = t.split(' ').filter(w => w && !VACIAS.has(w)).join(' ');
    return f;
}

/** Los días que cubre: uno, los del finde o los de un mes */
export function diasDe(cuando: string, hoy: Date): string[] {
    if (/^\d{4}-\d{2}-\d{2}$/.test(cuando)) return [cuando];
    if (cuando === 'finde') {
        const base = dia(enTexto(hoy)), falta = (7 - base.getDay()) % 7;
        return Array.from({ length: falta + 1 }, (_, i) => mas(base, i)).filter(d => [5, 6, 0].includes(d.getDay())).map(enTexto);
    }
    if (/^\d{4}-\d{2}$/.test(cuando)) {
        const [a, m] = cuando.split('-').map(Number);
        return Array.from({ length: new Date(a, m, 0).getDate() }, (_, i) => `${cuando}-${String(i + 1).padStart(2, '0')}`);
    }
    return [];
}

/** «hoy», «el sábado», «el 14 de enero», «este finde», «enero» */
export function decirCuando(cuando: string, hoy: Date): string {
    if (cuando === 'finde') return 'este finde';
    if (/^\d{4}-\d{2}$/.test(cuando)) return MESES[Number(cuando.slice(5)) - 1];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cuando)) return '';
    const n = diasHasta(hoy, cuando), d = dia(cuando);
    if (n === 0) return 'hoy';
    if (n === 1) return 'mañana';
    if (cuando.endsWith('-12-31')) return 'Nochevieja';
    if (n > 1 && n < 7) return `el ${d.toLocaleDateString('es-ES', { weekday: 'long' })}`;
    return `el ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** La frase dicha entera: «Me falta un bajista para el sábado en Girona» */
export const decirFrase = (f: Frase, hoy: Date) =>
    [`Me ${faltaDe(f.falta)?.nombre === 'altavoces' ? 'faltan' : 'falta'} ${faltaDe(f.falta)?.nombre ?? 'algo'}`, f.q, f.cuando && `para ${decirCuando(f.cuando, hoy)}`, f.donde && `en ${f.donde}`].filter(Boolean).join(' ');

/** La pantalla donde está eso: la gente, las salas y los estudios en /explorar/bajista, los bolos en
 *  /eventos, el equipo en /market y, si no se sabe qué, el buscador (/explorar?q=…) */
export function aDonde(f: Partial<Frase>): string {
    const p = new URLSearchParams(), que = faltaDe(f.falta);
    if (que?.tipo === 'equipo' && que.id === 'alquiler') p.set('modo', 'alquiler');
    else if (que?.tipo === 'equipo' && que.id !== 'equipo') p.set('cat', que.id);
    for (const k of ['cuando', 'donde', 'q'] as const) if (f[k]) p.set(k, f[k]);
    const ruta = que?.tipo === 'bolo' ? '/eventos' : que?.tipo === 'equipo' ? '/market' : que ? `/explorar/${que.id}` : '/explorar';
    return `${ruta}${p.size ? `?${p}` : ''}`;
}
/** Lo que dice una dirección (la de arriba, al revés) */
export const deDireccion = (falta: string | undefined, p: URLSearchParams): Frase => ({
    falta: faltaDe(falta)?.id ?? '', donde: p.get('donde')?.trim() ?? '', q: p.get('q')?.trim() ?? '',
    cuando: /^(finde|\d{4}-\d{2}(-\d{2})?)$/.test(p.get('cuando') ?? '') ? p.get('cuando')! : '',
});
