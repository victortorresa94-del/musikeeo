// Lo que hay en Musikeeo y en qué orden sale: gente, bolos, equipo y locales. Lo que se pide («un
// bajista para el sábado en Girona») ordena, no esconde: primero lo que casa y, debajo, lo que queda
// más lejos u otros días. Sin React ni Firebase (scripts/oferta/oferta.test.ts). Aquí no se inventa a
// nadie: si no hay, se dice.
import type { Artist, Event, Listing, Post } from '../types';
import type { ProviderConFoto, Sala } from '../services/explorarService';
import { FALTAS, faltaDe, type Falta } from '../config/faltas';
import { ciudadCorta, norm, palabras, raiz } from '../components/bolos/tablon';
import { deVerdadPrimero, esEjemplo } from './ejemplo';
import { candidatos, mensajePara, oficioDe, PAPELES, papelDe, type Candidato } from './escenario';
import { aDonde, decirCuando, diasDe, type Frase } from './frase';
import { laSuya } from './figuras';
import { porGrupos } from './tablonBolos';
import { minuscula } from './texto';

// ─── Las piezas ──────────────────────────────────────────────────────────────
export interface Persona extends Candidato {
    clave: string;
    /** Su figura de barro, por si no hay foto */
    dibujo: string;
    poster?: string;
    /** Lo que dice su calendario del día que se pide */
    agenda?: 'libre' | 'ocupada';
    texto: string;
    /** De muestra: se ve, pero no se le puede preguntar */
    ejemplo: boolean;
}
export type Pieza =
    | { tipo: 'bolo'; clave: string; e: Event } | { tipo: 'nota'; clave: string; e: Event }
    | { tipo: 'gente'; clave: string; g: Persona }
    | { tipo: 'post'; clave: string; p: Post }
    | { tipo: 'anuncio'; clave: string; l: Listing }
    | { tipo: 'sala'; clave: string; s: Sala };

export interface DatosOferta { bolos: Event[]; artistas: Artist[]; tecnicos: ProviderConFoto[]; salas: Sala[]; posts: Post[]; anuncios: Listing[] }
export const OFERTA_VACIA: DatosOferta = { bolos: [], artistas: [], tecnicos: [], salas: [], posts: [], anuncios: [] };

const bolsa = (...textos: (string | undefined)[]) => new Set(palabras(textos.filter(Boolean).join(' ')).flatMap(w => [w, raiz(w)]));
const tiene = (b: Set<string>, claves: string[]) => claves.some(c => b.has(c) || b.has(raiz(c)));
const clavesDe = (f: Falta) => f.papel ? papelDe(f.papel).palabras : f.palabras ?? [];
const OFICIOS = new Set(PAPELES.filter(p => p.id !== 'dj').flatMap(oficioDe));

/** ¿Es un «se busca» (una persona para algo) y no el cartel de un bolo? */
export const esNota = (e: Pick<Event, 'para' | 'title'>) =>
    e.para === 'grupo' || /^(se )?(busc|necesit|falta)/.test(norm(e.title)) || OFICIOS.has(palabras(e.title)[0] ?? '');
/** Cómo se llama en las listas y en su página: «Bajista», a secas, es «Se busca bajista» */
export const rotulo = (e: Pick<Event, 'para' | 'title'>) =>
    esNota(e) && !/^(se )?(busc|necesit|falta)/.test(norm(e.title)) ? `Se busca ${minuscula(e.title)}` : e.title;
/** ¿Buscan justo eso? «Bajista» en las etiquetas, el título o el formato */
const buscan = (e: Event, f: Falta) => tiene(bolsa(e.title, ...(e.tags || []), e.detalles?.formato), clavesDe(f));

export const deBolo = (e: Event): Pieza => ({ tipo: esNota(e) ? 'nota' : 'bolo', clave: `bolo_${e.id}`, e });
export const deGente = (g: Persona): Pieza => ({ tipo: 'gente', clave: g.clave, g });
export const dePost = (p: Post): Pieza => ({ tipo: 'post', clave: `post_${p.id}`, p });
export const deAnuncio = (l: Listing): Pieza => ({ tipo: 'anuncio', clave: `anuncio_${l.id}`, l });
export const deSala = (s: Sala): Pieza => ({ tipo: 'sala', clave: `sala_${s.uid}`, s });

const DIBUJOS = FALTAS.filter(f => f.tipo === 'gente' && f.id !== 'musico').map(f => ({ claves: clavesDe(f), objeto: f.objeto }));
const dibujoDe = (b: Set<string>, si: string) => DIBUJOS.find(d => tiene(b, d.claves))?.objeto ?? si;
/** La figura de quien toca eso: «Guitarra» → el guitarrista */
export const figuraMusico = (etiquetas: string[]) => dibujoDe(bolsa(...etiquetas), '/images/figuras/rumbero.webp');

/** De quién es */
export const duenioDe = (p: Pieza) => p.tipo === 'bolo' || p.tipo === 'nota' ? p.e.organizerId : p.tipo === 'gente' ? p.g.uid : p.tipo === 'post' ? p.p.authorId : p.tipo === 'anuncio' ? p.l.userId : p.s.uid;

/** Un artista, con lo que hace falta para su tarjeta */
export function personaDe(a: Artist, { donde = '', dias = [], puntos = 0 }: { donde?: string; dias?: string[]; puntos?: number } = {}): Persona {
    const agenda = new Map((a.availability || []).map(d => [d.date, d.status]));
    const estados = dias.map(d => agenda.get(d)).filter(Boolean);
    return {
        clave: `artista_${a.id}`, uid: a.userId, ejemplo: esEjemplo(a), nombre: a.artistName, foto: a.profilePhoto || a.coverPhoto, ciudad: ciudadCorta(a.city),
        estilos: (a.genres || []).slice(0, 2).join(' y '), precio: a.priceFrom, a: `/artist/${a.slug}`, clip: a.clipUrl, poster: a.clipPoster,
        cerca: enSitio(a.city, donde), puntos, dibujo: laSuya(dibujoDe(bolsa(...(a.tags || []), a.artistName, ...(a.genres || [])), '/images/figuras/rumbero.webp'), a.userId),
        agenda: !estados.length ? undefined : estados.includes('available') ? 'libre' : estados.length === dias.length ? 'ocupada' : undefined,
        texto: norm([a.artistName, a.city, a.bio, ...(a.genres || []), ...(a.tags || []), a.ficha?.repertorio, a.ficha?.formacion].filter(Boolean).join(' ')),
    };
}
export function personaDeTecnico(t: ProviderConFoto, { donde = '', puntos = 0 }: { donde?: string; puntos?: number } = {}): Persona {
    return {
        clave: `tecnico_${t.userId}`, uid: t.userId, ejemplo: esEjemplo(t), nombre: t.businessName, foto: t.photoURL, ciudad: ciudadCorta(t.city) || (t.coverageAreas || [])[0] || '',
        estilos: (t.services || []).slice(0, 2).join(' y '), precio: t.priceFrom, a: `/profile/${t.userId}`,
        cerca: enSitio([t.city, ...(t.coverageAreas || [])].join(' '), donde), puntos, dibujo: '/images/figuras/tecnico.webp',
        texto: norm([t.businessName, t.city, t.bio, ...(t.services || []), ...(t.equipmentTypes || []), ...(t.coverageAreas || [])].filter(Boolean).join(' ')),
    };
}

/** ¿Está ahí? Sin decir dónde, todo vale */
export const enSitio = (lugar: string | undefined, donde: string) => !donde || !!lugar && norm(lugar).includes(norm(ciudadCorta(donde)));

/** La gente que cubre lo que falta: los de cerca y con ese día libre, primero; quien ya toca ese día, al final.
 *  Los de muestra, detrás de todos los de verdad */
export function gentePara(f: Falta, d: DatosOferta, donde = '', dias: string[] = [], talCual = false): Persona[] {
    const porUid = new Map(d.artistas.map(a => [a.userId, a])), tecnicos = new Map(d.tecnicos.map(t => [t.userId, t]));
    let gente: Persona[];
    if (f.papel) {
        gente = candidatos(f.papel, { artistas: d.artistas, tecnicos: d.tecnicos, donde }).flatMap(c => {
            const a = porUid.get(c.uid), t = tecnicos.get(c.uid);
            return f.papel === 'sonido' && t ? [personaDeTecnico(t, { donde, puntos: c.puntos })] : a ? [personaDe(a, { donde, dias, puntos: c.puntos })] : [];
        });
    } else {
        const claves = clavesDe(f), son = (...x: (string | undefined)[]) => !claves.length || tiene(bolsa(...x), claves);
        gente = [
            ...d.artistas.filter(a => (f.id === 'banda' && (a.ficha?.musicos ?? 0) > 2) || son(...(a.tags || []), a.artistName, f.id === 'estudio' ? a.bio : '')).map(a => {
                const g = personaDe(a, { donde, dias });
                // «Un músico»: los que van solos, antes que las bandas
                return { ...g, puntos: (g.cerca && donde ? 3 : 0) + (a.clipUrl ? 0.6 : 0) + (g.foto ? 0.4 : 0) + (f.id === 'musico' && (a.ficha?.musicos ?? 1) <= 2 ? 2 : 0) };
            }),
            ...(f.id === 'estudio' ? d.tecnicos.filter(t => son(...(t.services || []), t.businessName)).map(t => { const g = personaDeTecnico(t, { donde }); return { ...g, puntos: g.cerca && donde ? 3 : 0 }; }) : []),
        ];
    }
    // Si se ha pedido «lo más barato», manda ese orden y no el de lo que más encaja
    const sitio = new Map(talCual ? [...d.artistas, ...d.tecnicos].map((x, i) => [x.userId, -i]) : []);
    const nota = (g: Persona) => talCual ? sitio.get(g.uid) ?? 0 : g.puntos + (g.agenda === 'libre' ? 5 : g.agenda === 'ocupada' ? -10 : 0);
    return gente.map(g => ({ ...g, dibujo: f.id === 'musico' ? g.dibujo : laSuya(f.objeto, g.uid) })).sort((a, b) => Number(a.ejemplo) - Number(b.ejemplo) || nota(b) - nota(a));
}

/** Lo que ha publicado una sola persona */
export const piezasDe = ({ bolos, posts, anuncios }: Pick<DatosOferta, 'bolos' | 'posts' | 'anuncios'>): Pieza[] => [...bolos.map(deBolo), ...posts.map(dePost), ...anuncios.map(deAnuncio)];

// ─── Lo que se ve con lo que se pide ─────────────────────────────────────────
export interface Seccion { id: string; titulo: string; piezas: Pieza[]; /** Dónde están todas */ a?: string }
/** `resumen`: lo que hay, en una línea. `cuantos`: los que casan con lo que se pide */
export interface Lista { resumen: string; secciones: Seccion[]; cuantos: number }

const minus = (s: string) => /^DJ/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const seccion = (id: string, titulo: string, piezas: Pieza[], a?: string): Seccion[] => piezas.length ? [{ id, titulo, piezas, ...(a ? { a } : {}) }] : [];
const LEJOS = 'Un poco más lejos';

/** ¿Está en todo lo que se escribió de más? «flamenco barato» */
const enTextoLibre = (texto: string, q: string) => palabras(q).every(w => texto.includes(raiz(w)));
const textoDe = (p: Pieza): string => {
    switch (p.tipo) {
        case 'bolo': case 'nota': return norm([p.e.title, p.e.location, p.e.description, p.e.organizerName, ...(p.e.tags || [])].filter(Boolean).join(' '));
        case 'gente': return p.g.texto;
        case 'post': return norm([p.p.caption, p.p.authorName, p.p.ciudad, ...(p.p.etiquetas || [])].filter(Boolean).join(' '));
        case 'anuncio': return norm([p.l.title, p.l.description, p.l.userLocation].join(' '));
        case 'sala': return norm([p.s.displayName, p.s.location, p.s.bio].filter(Boolean).join(' '));
    }
};
const lugarDe = (p: Pieza): string | undefined => p.tipo === 'bolo' || p.tipo === 'nota' ? p.e.location : p.tipo === 'post' ? p.p.ciudad : p.tipo === 'anuncio' ? p.l.userLocation : p.tipo === 'sala' ? p.s.location : undefined;

/** Lo que hay según lo que se pide. Los datos llegan ya en el orden que le gusta a cada uno; con
 *  `talCual` (más barato, lo último…), ese orden manda también sobre quién encaja más */
export function componer(f: Frase, d: DatosOferta, hoy: Date, talCual = false): Lista {
    const que = faltaDe(f.falta), dias = diasDe(f.cuando, hoy), cuando = decirCuando(f.cuando, hoy), q = f.q.trim();
    const eseDia = (e: Event) => !dias.length || !e.sinDia && dias.includes(e.date.slice(0, 10));
    const aqui = (p: Pieza) => p.tipo === 'gente' ? p.g.cerca : enSitio(lugarDe(p), f.donde);
    const dice = (p: Pieza) => !q || enTextoLibre(textoDe(p), q);
    const en = f.donde ? ` en ${f.donde}` : '', nada = [cuando && `para ${cuando}`, f.donde && `en ${f.donde}`].filter(Boolean).join(' ');

    if (que?.tipo === 'gente') {
        const gente = gentePara(que, d, f.donde, dias, talCual), piezas = gente.map(deGente);
        const tocan = new Set(gente.filter(g => g.agenda === 'ocupada').map(g => g.clave));
        const suyas = piezas.filter(p => !tocan.has(p.clave) && dice(p) && aqui(p)), fuera = piezas.filter(p => !tocan.has(p.clave) && !(dice(p) && aqui(p)));
        const libres = gente.filter(g => g.agenda === 'libre' && g.cerca).length, n = piezas.length, varios = minus(que.varios);
        const todos = n === 1 ? que.nombre.replace(/^(un|una) /, '1 ') : `${n} ${varios}`, cuales = [q && `con «${q}»`, en.trim()].filter(Boolean).join(' ');
        return {
            cuantos: suyas.length,
            resumen: !n ? `Aún no hay ${varios} en Musikeeo.`
                : !suyas.length ? q ? `No hay ${varios} con «${q}»${en}.` : `En ${f.donde} aún no hay ${varios}. Hay más lejos.`
                    : [suyas.length === n && cuales ? `${todos} ${cuales}` : todos, suyas.length < n && cuales && `${suyas.length} ${cuales}`, cuando && libres > 0 && `${libres} con ${cuando} libre`].filter(Boolean).join(', '),
            secciones: [
                ...seccion('suyas', '', suyas), ...seccion('fuera', q ? `Más ${varios}` : LEJOS, fuera),
                ...seccion('tocan', `${mayus(cuando)} ya tocan`, piezas.filter(p => tocan.has(p.clave))),
                ...seccion('tambien', `También buscan ${varios}`, d.bolos.filter(e => buscan(e, que)).map(deBolo)),
            ],
        };
    }

    if (que?.tipo === 'bolo') {
        // Una agenda se lee por fechas, salvo que se haya pedido otro orden
        const con = d.bolos.filter(e => !e.sinDia), sin = d.bolos.filter(e => e.sinDia);
        if (!talCual) con.sort((a, b) => a.date.localeCompare(b.date));
        const pasan = (e: Event) => eseDia(e) && enSitio(e.location, f.donde) && dice(deBolo(e));
        const suyos = con.filter(pasan), n = d.bolos.length, hayFiltro = !!(cuando || f.donde || q), bolos = (x: number) => `${x} ${x === 1 ? 'bolo' : 'bolos'}`;
        const finde = con.filter(e => diasDe('finde', hoy).includes(e.date.slice(0, 10))).length;
        const resto = con.filter(e => !pasan(e)), eseDiaLejos = cuando && f.donde ? resto.filter(eseDia) : [], otros = resto.filter(e => !eseDiaLejos.includes(e));
        return {
            cuantos: hayFiltro ? suyos.length : n,
            resumen: !n ? 'Ahora mismo no hay bolos abiertos.' : !hayFiltro ? `${bolos(n)} ${n === 1 ? 'abierto' : 'abiertos'}${finde ? `, ${finde} este finde` : ''}`
                : suyos.length ? `${bolos(suyos.length)}${cuando ? ` ${/^(el|este|hoy|mañana|Noch)/.test(cuando) ? cuando : `en ${cuando}`}` : ''}${en}${q ? ` con «${q}»` : ''}`
                    : `${mayus(q ? `con «${q}»${nada ? ` ${nada}` : ''}` : nada)} no hay bolos. Mira estos otros.`,
            secciones: hayFiltro ? [
                ...seccion('suyos', '', suyos.map(deBolo)), ...seccion('lejos', `${mayus(cuando)}, un poco más lejos`, eseDiaLejos.map(deBolo)),
                ...seccion('otros', cuando ? 'Otros días' : f.donde && !q ? LEJOS : 'Otros bolos', [...otros, ...sin].map(deBolo)),
            ] : [...porGrupos(hoy, con).map(g => ({ id: g.id, titulo: g.nombre, piezas: g.bolos.map(deBolo) })), ...seccion('sin', 'Sin fecha fija', sin.map(deBolo))],
        };
    }

    if (que) {
        const equipo = que.tipo === 'equipo', todas = equipo ? deVerdadPrimero(d.anuncios.filter(l => esDeEso(l, que))).map(deAnuncio) : d.salas.map(deSala);
        const suyas = todas.filter(p => aqui(p) && dice(p)), fuera = todas.filter(p => !suyas.includes(p)), n = suyas.length, cosas = equipo ? ['anuncio', 'anuncios'] : ['local', 'locales'];
        return {
            cuantos: n,
            resumen: !todas.length ? (equipo ? 'De eso aún no hay nada.' : 'Aún no hay locales en Musikeeo.')
                : !n ? q ? `No hay nada con «${q}»${en}.` : `En ${f.donde} aún no hay nada. Esto está más lejos.` : `${n} ${cosas[Number(n !== 1)]}${en}${q ? ` con «${q}»` : ''}`,
            secciones: [...seccion('suyas', '', suyas), ...seccion('fuera', q ? 'También hay esto' : LEJOS, fuera)],
        };
    }

    // Lo que sea: todo lo que casa, cada cosa con las suyas
    const dir = (falta: string) => aDonde({ falta, q: f.q, donde: f.donde, cuando: f.cuando });
    const libre = (p: Pieza) => !dias.length || (p.tipo === 'bolo' || p.tipo === 'nota' ? eseDia(p.e) : p.tipo === 'gente' && p.g.agenda === 'libre');
    const casan = (ps: Pieza[]) => ps.filter(p => libre(p) && aqui(p) && dice(p));
    const secciones = [
        ...seccion('gente', 'Bandas y músicos', casan(d.artistas.map(a => deGente(personaDe(a, { donde: f.donde, dias }))))),
        ...seccion('bolos', 'Bolos', casan(d.bolos.filter(e => !esNota(e)).map(deBolo)), dir('bolo')),
        ...seccion('notas', 'Se busca', casan(d.bolos.filter(esNota).map(deBolo))),
        ...seccion('equipo', 'En el mercado', casan(d.anuncios.map(deAnuncio)), dir('equipo')),
        ...seccion('tecnicos', 'Sonido y luces', casan(d.tecnicos.map(t => deGente(personaDeTecnico(t, { donde: f.donde }))))),
        ...seccion('salas', 'Locales', casan(d.salas.map(deSala))),
        ...seccion('posts', 'Vídeos y fotos', casan(d.posts.map(dePost))),
    ];
    const n = secciones.reduce((s, x) => s + x.piezas.length, 0);
    return { cuantos: n, secciones, resumen: n ? `${n} ${n === 1 ? 'resultado' : 'resultados'}` : `No hay nada ${[q && `con «${q}»`, nada].filter(Boolean).join(' ')}.`.replace(' .', '.') };
}

/** ¿Es de esa familia (guitarras, sonido…) o de esa manera (en alquiler)? */
export const esDeEso = (l: Listing, f: Falta) => (!f.mercado || f.mercado.includes(l.category)) && (!f.anuncio || f.anuncio.includes(l.type));

const NO_ES_CIUDAD = new Set(['espana', 'spain', 'cataluna', 'catalunya', 'andalucia', 'comunidad de madrid', 'comunitat valenciana', 'comunidad valenciana', 'online']);
/** «Sala La Fragua, Girona, España» → «Girona» */
const ciudadFinal = (s?: string) => (s || '').split(',').map(x => x.trim()).filter(x => x && !NO_ES_CIUDAD.has(norm(x)) && !/\d/.test(x)).pop() ?? '';
/** Las ciudades donde hay algo, de más a menos */
export function ciudadesDe(d: DatosOferta): string[] {
    const cuenta = new Map<string, { nombre: string; n: number }>();
    const suma = (s?: string) => { const c = ciudadFinal(s); if (!c) return; const k = norm(c), x = cuenta.get(k); if (x) x.n++; else cuenta.set(k, { nombre: c, n: 1 }); };
    d.bolos.forEach(e => suma(e.location)); d.artistas.forEach(a => suma(ciudadCorta(a.city))); d.anuncios.forEach(l => suma(l.userLocation)); d.salas.forEach(s => suma(s.location)); d.tecnicos.forEach(t => suma(t.city));
    return [...cuenta.values()].sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, 'es')).map(x => x.nombre);
}

// ─── Preguntar ───────────────────────────────────────────────────────────────
/** Lo que se les escribe al preguntar a varios, para retocarlo antes de enviarlo */
export function mensajeDe(f: Frase, hoy: Date): string {
    const que = faltaDe(f.falta), cuando = decirCuando(f.cuando, hoy);
    if (que?.papel && cuando) return mensajePara(que.papel, { cuando, donde: f.donde });
    const dondeCuando = `${cuando ? ` para ${cuando}` : ''}${f.donde ? ` en ${f.donde}` : ''}`;
    if (que?.id === 'estudio') return `¡Hola! Quiero grabar${dondeCuando}. ¿Qué cobras y qué fechas tienes?`;
    return `¡Hola! Me falta ${que?.nombre ?? 'gente'}${dondeCuando}. ¿Te va bien? Dime qué cobras y te paso los detalles.`;
}
