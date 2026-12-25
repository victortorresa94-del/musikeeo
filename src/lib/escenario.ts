// El escenario de una fecha: los papeles que hay, dónde se pone cada uno en la tarima y quién puede
// cubrir lo que falta. Sin React ni Firebase, para probarlo (scripts/escenario/escenario.test.ts).
import type { Artist } from '../types';
import type { Cancion, Papel, Puesto } from '../types/cancionero';
import type { ProviderConFoto } from '../services/explorarService';
import { norm, palabras, raiz } from '../components/bolos/tablon';
import { cualToca } from './carteles';

export interface DatosPapel {
    id: Papel;
    nombre: string;             // «Bajo»
    quien: string;              // «bajista»
    /** Las figuras de barro (/images/figuras), con sus medidas y en el orden de FAMILIAS (lib/carteles) */
    figuras: { n: string; m: [number, number] }[];
    /** Por qué palabras se le encuentra en las etiquetas y el nombre de una ficha */
    palabras: string[];
    /** Dónde pisa en la tarima (1500 × 778) y cuánto mide de alto; el segundo sitio, si hay dos */
    sitios: [x: number, y: number, alto: number][];
}

export const TARIMA: [number, number] = [1500, 778];

export const PAPELES: DatosPapel[] = [
    { id: 'voz', nombre: 'Voz', quien: 'cantante', figuras: [{ n: 'cantante', m: [414, 860] }, { n: 'cantante-2', m: [491, 860] }],
      palabras: ['cantante', 'voz', 'cantautor', 'cantautora', 'vocalista', 'solista', 'cantaor', 'cantaora'], sitios: [[745, 606, 372], [905, 596, 366], [585, 596, 366]] },
    { id: 'guitarra', nombre: 'Guitarra', quien: 'guitarrista', figuras: [{ n: 'guitarrista', m: [515, 860] }, { n: 'guitarrista-2', m: [492, 860] }, { n: 'rumbero', m: [570, 860] }],
      palabras: ['guitarra', 'guitarrista', 'guitarras', 'flamenco'], sitios: [[455, 520, 350], [285, 452, 330], [610, 470, 330]] },
    { id: 'bajo', nombre: 'Bajo', quien: 'bajista', figuras: [{ n: 'bajista', m: [504, 860] }, { n: 'bajista-2', m: [513, 860] }, { n: 'bajista-3', m: [499, 860] }],
      palabras: ['bajo', 'bajista', 'contrabajo', 'contrabajista'], sitios: [[1050, 528, 352], [1200, 452, 330]] },
    { id: 'bateria', nombre: 'Batería', quien: 'batería', figuras: [{ n: 'baterista', m: [672, 780] }, { n: 'baterista-2', m: [700, 780] }],
      palabras: ['bateria', 'baterista', 'baterias', 'batera'], sitios: [[748, 384, 322], [1010, 372, 300]] },
    { id: 'teclas', nombre: 'Teclas', quien: 'teclista', figuras: [{ n: 'teclista', m: [549, 860] }],
      palabras: ['teclas', 'teclista', 'teclado', 'teclados', 'piano', 'pianista', 'sinte'], sitios: [[478, 366, 300], [1010, 366, 300]] },
    { id: 'percusion', nombre: 'Percusión', quien: 'percusionista', figuras: [{ n: 'cajon', m: [544, 860] }],
      palabras: ['percusion', 'percusionista', 'cajon', 'congas', 'bongos'], sitios: [[930, 442, 300], [600, 420, 290]] },
    { id: 'violin', nombre: 'Violín', quien: 'violinista', figuras: [{ n: 'violinista', m: [450, 860] }],
      palabras: ['violin', 'violinista', 'cuerdas', 'chelo', 'violonchelo', 'viola'], sitios: [[318, 402, 306], [585, 470, 320]] },
    { id: 'saxo', nombre: 'Saxo', quien: 'saxofonista', figuras: [{ n: 'saxofonista', m: [340, 860] }],
      palabras: ['saxo', 'saxofon', 'saxofonista', 'saxofonistas'], sitios: [[1015, 372, 300], [1110, 400, 306]] },
    { id: 'trompeta', nombre: 'Trompeta', quien: 'trompetista', figuras: [{ n: 'trompetista', m: [458, 860] }],
      palabras: ['trompeta', 'trompetista', 'metales', 'trombon'], sitios: [[1128, 384, 304], [1015, 372, 300]] },
    { id: 'dj', nombre: 'DJ', quien: 'DJ', figuras: [{ n: 'dj', m: [525, 860] }],
      palabras: ['dj', 'djs', 'deejay'], sitios: [[748, 384, 318], [1010, 376, 306]] },
    { id: 'sonido', nombre: 'Sonido', quien: 'técnico de sonido', figuras: [{ n: 'tecnico', m: [518, 840] }],
      palabras: ['sonido', 'tecnico', 'tecnica', 'luces', 'backline', 'foh'], sitios: [[1322, 470, 322], [178, 470, 322]] },
];
/** Las palabras que nombran a quien toca o a su instrumento. «Flamenco» encuentra guitarristas, pero es un estilo */
export const oficioDe = (p: DatosPapel) => p.palabras.filter(w => w !== 'flamenco');
export const papelDe = (id: Papel): DatosPapel => PAPELES.find(p => p.id === id) ?? PAPELES[0];

/** Con quién se empieza: un toque y el escenario ya tiene forma */
export const FORMACIONES: { id: string; nombre: string; papeles: Papel[] }[] = [
    { id: 'solo', nombre: 'Voz y guitarra', papeles: ['voz', 'guitarra'] },
    { id: 'rumba', nombre: 'Rumba', papeles: ['voz', 'guitarra', 'guitarra', 'percusion', 'bajo'] },
    { id: 'banda', nombre: 'Banda', papeles: ['voz', 'guitarra', 'bajo', 'bateria', 'teclas'] },
    { id: 'jazz', nombre: 'Trío de jazz', papeles: ['teclas', 'bajo', 'bateria'] },
    { id: 'dj', nombre: 'DJ', papeles: ['dj'] },
];

/** El escenario de salida: la formación elegida, con las voces que ya dice el repertorio puestas en su sitio */
export function montar(papeles: Papel[], voces: string[] = []): Puesto[] {
    const cantan = papeles.includes('voz') ? voces.slice(1).map((): Papel => 'voz') : [];
    let v = 0;
    return [...papeles, ...cantan].map((papel): Puesto => ({ papel, estado: 'listo', ...(papel === 'voz' && voces[v] ? { nombre: voces[v++] } : {}) }));
}

// ─── La tarima ───────────────────────────────────────────────────────────────
/** A cada persona, su figura: la misma que en su polaroid. Si ya hay una igual en el escenario, la siguiente */
function figuraDelPuesto({ papel, uid, nombre }: Pick<Puesto, 'papel' | 'uid' | 'nombre'>, n = 0, usadas = new Set<string>()): DatosPapel['figuras'][number] {
    const { figuras } = papelDe(papel), clave = uid || nombre, i = clave ? cualToca(clave, figuras.length) : n;
    const orden = figuras.map((_, k) => figuras[(i + k) % figuras.length]);
    return orden.find(f => !usadas.has(f.n)) ?? orden[0];
}

export interface Colocado { i: number; puesto: Puesto; x: number; y: number; alto: number; ancho: number; figura: string; medida: [number, number]; capa: number }

const REJILLA = [350, 450, 550].flatMap((y, f) => Array.from({ length: 9 }, (_, i): [number, number, number] => [250 + i * 122 + (f % 2) * 40, y, 292 + f * 28]))
    .filter(([x, y]) => ((x - 750) / 620) ** 2 + ((y - 435) / 190) ** 2 < 1);
const hueco = ([x, y]: readonly number[], de: [number, number][]) => Math.min(...de.map(([a, b]) => Math.hypot((a - x) / 1.6, b - y)));

/** Cada puesto en su sitio: la batería y el DJ detrás, la voz delante; si un sitio está cogido, el de al lado */
export function colocar(puestos: Puesto[]): Colocado[] {
    const cogidos: [number, number][] = [], usadas = new Set<string>();
    const veces = new Map<Papel, number>();
    const libre = ([x, y]: readonly number[]) => !cogidos.some(([a, b]) => Math.abs(a - x) < 118 && Math.abs(b - y) < 76);
    return puestos.map((puesto, i) => {
        const p = papelDe(puesto.papel), n = veces.get(puesto.papel) ?? 0;
        veces.set(puesto.papel, n + 1);
        const suyos = [...p.sitios.slice(n), ...p.sitios.slice(0, n)];
        // Sin hueco en los suyos: el sitio de la madera más lejos de todos los demás
        const [x, y, alto] = suyos.find(libre) ?? [...REJILLA].sort((a, b) => hueco(b, cogidos) - hueco(a, cogidos))[0];
        cogidos.push([x, y]);
        const f = figuraDelPuesto(puesto, n, usadas);
        usadas.add(f.n);
        return { i, puesto, x, y, alto, ancho: alto * f.m[0] / f.m[1], figura: f.n, medida: f.m, capa: Math.round(y) };
    });
}

// ─── Cómo se dice ────────────────────────────────────────────────────────────
const enLista = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${/^h?i(?!e)/i.test(xs[xs.length - 1]) ? 'e' : 'y'} ${xs[xs.length - 1]}`;
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const minuscula = (s: string) => s === 'DJ' ? s : s.toLowerCase();

export const queFalta = (puestos: Puesto[]) => puestos.filter(p => p.estado !== 'listo');
/** «Te falta bajo», «Te faltan bajo y batería», «Estáis todos» */
export function fraseFalta(puestos: Puesto[]): string {
    const f = [...new Set(queFalta(puestos).map(p => minuscula(papelDe(p.papel).nombre)))];
    if (!puestos.length) return '¿Quién toca?';
    if (!f.length) return puestos.length === 1 ? 'Lo tienes' : 'Estáis todos';
    return `Te ${f.length === 1 ? 'falta' : 'faltan'} ${enLista(f)}`;
}
/** «Voz, guitarra y batería, listos» */
export function fraseListos(puestos: Puesto[]): string {
    const l = [...new Set(puestos.filter(p => p.estado === 'listo').map(p => minuscula(papelDe(p.papel).nombre)))];
    return l.length ? `${mayuscula(enLista(l))}, ${l.length === 1 ? 'en su sitio' : 'listos'}` : '';
}

/** Las voces que ya dice el repertorio («canta: Mafe»), para no volver a escribirlas */
export function vocesDelSet(canciones: Pick<Cancion, 'ficha'>[]): string[] {
    const cuenta = new Map<string, number>();
    for (const c of canciones) {
        for (const v of (c.ficha?.canta || '').split(/[,/+&]| y /).map(x => x.trim())) {
            if (v && !/^(amb[oa]s|tod[oa]s|coros?|los dos|juntos)$/i.test(v)) cuenta.set(v, (cuenta.get(v) ?? 0) + 1);
        }
    }
    return [...cuenta].sort((a, b) => b[1] - a[1]).map(([v]) => v).slice(0, 3);
}

// ─── Quién lo puede cubrir ───────────────────────────────────────────────────
export interface Candidato { uid: string; nombre: string; foto?: string; ciudad: string; estilos: string; precio?: number; a: string; clip?: string; cerca: boolean; puntos: number }

const ciudad = (s?: string) => (s || '').split(',')[0].trim();
const cercaDe = (suya: string | undefined, donde: string) => !!donde && !!suya && norm(suya).includes(norm(ciudad(donde)));

/** Los de verdad que tocan eso, los de cerca primero. Nunca se rellena: si no hay nadie, lista vacía */
export function candidatos(papel: Papel, { artistas, tecnicos, donde = '', fuera = [] }: {
    artistas: Artist[]; tecnicos: ProviderConFoto[]; donde?: string; fuera?: (string | undefined | null)[];
}): Candidato[] {
    const claves = papelDe(papel).palabras, no = new Set(fuera.filter(Boolean));
    const casa = (textos: (string | undefined)[]) => {
        const bolsa = new Set(palabras(textos.filter(Boolean).join(' ')).flatMap(w => [w, raiz(w)]));
        return claves.some(c => bolsa.has(c) || bolsa.has(raiz(c)));
    };
    const deArtistas = papel === 'sonido' ? [] : artistas.filter(a => !no.has(a.userId)).flatMap((a): Candidato[] => {
        const porEtiqueta = casa([...(a.tags || []), a.artistName]), porTexto = casa([a.bio, a.ficha?.formacion]);
        // Una banda «con bajo y batería» no es un bajista: de la formación solo cuentan los que tocan solos
        if (!porEtiqueta && !(porTexto && (a.ficha?.musicos ?? 9) <= 1)) return [];
        const cerca = cercaDe(a.city, donde);
        return [{
            uid: a.userId, nombre: a.artistName, foto: a.profilePhoto || a.coverPhoto, ciudad: ciudad(a.city), estilos: (a.genres || []).slice(0, 2).join(' y '),
            precio: a.priceFrom, a: `/artist/${a.slug}`, clip: a.clipUrl, cerca,
            puntos: (porEtiqueta ? 4 : 2) + (cerca ? 3 : 0) + (a.clipUrl ? 0.6 : 0) + (a.profilePhoto ? 0.4 : 0) + (a.priceFrom ? 0.2 : 0),
        }];
    });
    const deTecnicos = papel !== 'sonido' ? [] : tecnicos.filter(t => !no.has(t.userId) && casa([...(t.services || []), t.businessName])).map((t): Candidato => {
        const cerca = cercaDe(t.city, donde) || (t.coverageAreas || []).some(z => cercaDe(z, donde));
        return {
            uid: t.userId, nombre: t.businessName, foto: t.photoURL, ciudad: ciudad(t.city) || (t.coverageAreas || [])[0] || '', estilos: (t.services || []).slice(0, 2).join(' y '),
            precio: t.priceFrom, a: `/profile/${t.userId}`, cerca, puntos: 4 + (cerca ? 3 : 0) + (t.photoURL ? 0.4 : 0) + (t.priceFrom ? 0.2 : 0),
        };
    });
    return [...deArtistas, ...deTecnicos].sort((a, b) => b.puntos - a.puntos || a.nombre.localeCompare(b.nombre, 'es'));
}

/** «Bajistas», «Técnicos de sonido»: la gente que cubre un papel, en plural */
export const VARIOS: Record<Papel, string> = {
    voz: 'Cantantes', guitarra: 'Guitarristas', bajo: 'Bajistas', bateria: 'Baterías', teclas: 'Teclistas', percusion: 'Percusionistas',
    violin: 'Violinistas', saxo: 'Saxofonistas', trompeta: 'Trompetistas', dj: 'DJs', sonido: 'Técnicos de sonido',
};

/** Lo que se le escribe, para que la persona lo cambie antes de enviarlo */
export function mensajePara(papel: Papel, { cuando, hora, donde, titulo }: { cuando: string; hora?: string; donde?: string; titulo?: string }): string {
    const cosa = papel === 'sonido' ? 'lleve el sonido' : papel === 'dj' ? 'pinche' : papel === 'voz' ? 'cante' : `toque ${{ bajo: 'el bajo', bateria: 'la batería', guitarra: 'la guitarra', teclas: 'las teclas', percusion: 'la percusión', violin: 'el violín', saxo: 'el saxo', trompeta: 'la trompeta' }[papel]}`;
    const donder = [titulo && titulo !== 'Bolo' ? titulo : '', donde && !(titulo || '').includes(donde) ? donde : ''].filter(Boolean).join(', ');
    return `¡Hola! Tengo un bolo ${cuando.toLowerCase()}${hora ? ` a las ${hora}` : ''}${donder ? ` (${donder})` : ''} y me falta alguien que ${cosa}. ¿Te va bien? Dime qué cobras y te paso los detalles.`;
}
