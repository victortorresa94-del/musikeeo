// El muro: qué se cuelga, en qué orden y dónde cae cada cosa. La frase («Me falta un bajista para el
// sábado en Girona») ordena, no esconde: primero lo que casa y, debajo, lo que queda más lejos u otros
// días. Sin React ni Firebase, para probarlo (scripts/muro/muro.test.ts). Aquí no se inventa a nadie:
// si no hay, se dice y queda una nota en blanco para colgar la tuya.
import type { Artist, Event, Listing, Post } from '../types';
import type { ProviderConFoto, Sala } from '../services/explorarService';
import { FALTAS, faltaDe, type Falta } from '../config/faltas';
import { ciudadCorta, norm, palabras, raiz } from '../components/bolos/tablon';
import { candidatos, mensajePara, oficioDe, PAPELES, papelDe, type Candidato } from './escenario';
import { decirCuando, diasDe, type Frase } from './frase';
import { laSuya, semillaDe } from './carteles';
import { azar } from './rasgado';
import { porGrupos } from './tablonBolos';

// ─── Las piezas ──────────────────────────────────────────────────────────────
export interface Persona extends Candidato {
    clave: string;
    /** Su figura de barro, por si no hay foto */
    dibujo: string;
    poster?: string;
    /** Lo que dice su calendario del día que se pide */
    agenda?: 'libre' | 'ocupada';
    texto: string;
}
/** Lo que se puede colgar aquí: un bolo, una nota para tu grupo o equipo */
export type Hueco = 'bolo' | 'grupo' | 'equipo';
export type Pieza =
    | { tipo: 'bolo' | 'nota'; clave: string; e: Event }
    | { tipo: 'gente'; clave: string; g: Persona }
    | { tipo: 'post'; clave: string; p: Post }
    | { tipo: 'anuncio'; clave: string; l: Listing }
    | { tipo: 'sala'; clave: string; s: Sala }
    | { tipo: 'invita'; clave: string; hueco: Hueco };

export interface DatosMuro { bolos: Event[]; artistas: Artist[]; tecnicos: ProviderConFoto[]; salas: Sala[]; posts: Post[]; anuncios: Listing[] }
export const MURO_VACIO: DatosMuro = { bolos: [], artistas: [], tecnicos: [], salas: [], posts: [], anuncios: [] };

const bolsa = (...textos: (string | undefined)[]) => new Set(palabras(textos.filter(Boolean).join(' ')).flatMap(w => [w, raiz(w)]));
const tiene = (b: Set<string>, claves: string[]) => claves.some(c => b.has(c) || b.has(raiz(c)));
const clavesDe = (f: Falta) => f.papel ? papelDe(f.papel).palabras : f.palabras ?? [];
const OFICIOS = new Set(PAPELES.filter(p => p.id !== 'dj').flatMap(oficioDe));

/** ¿Es un «se busca» (una persona para algo) y no el cartel de un bolo? */
export const esNota = (e: Pick<Event, 'para' | 'title'>) =>
    e.para === 'grupo' || /^(se )?(busc|necesit|falta)/.test(norm(e.title)) || OFICIOS.has(palabras(e.title)[0] ?? '');
/** ¿Buscan justo eso? «Bajista» en las etiquetas, el título o el formato */
const buscan = (e: Event, f: Falta) => tiene(bolsa(e.title, ...(e.tags || []), e.detalles?.formato), clavesDe(f));

export const deBolo = (e: Event): Pieza => ({ tipo: esNota(e) ? 'nota' : 'bolo', clave: `bolo_${e.id}`, e });
export const deGente = (g: Persona): Pieza => ({ tipo: 'gente', clave: g.clave, g });
const dePost = (p: Post): Pieza => ({ tipo: 'post', clave: `post_${p.id}`, p });
export const deAnuncio = (l: Listing): Pieza => ({ tipo: 'anuncio', clave: `anuncio_${l.id}`, l });
export const deSala = (s: Sala): Pieza => ({ tipo: 'sala', clave: `sala_${s.uid}`, s });
const invita = (hueco: Hueco): Pieza => ({ tipo: 'invita', clave: `invita_${hueco}`, hueco });

const DIBUJOS = FALTAS.filter(f => f.tipo === 'gente' && f.id !== 'musico').map(f => ({ claves: clavesDe(f), objeto: f.objeto }));
const dibujoDe = (b: Set<string>, si: string) => DIBUJOS.find(d => tiene(b, d.claves))?.objeto ?? si;
/** La figura de quien toca eso: «Guitarra» → el guitarrista */
export const figuraMusico = (etiquetas: string[]) => dibujoDe(bolsa(...etiquetas), '/images/figuras/rumbero.webp');

/** De quién es lo colgado */
export const duenioDe = (p: Pieza) => p.tipo === 'bolo' || p.tipo === 'nota' ? p.e.organizerId : p.tipo === 'gente' ? p.g.uid : p.tipo === 'post' ? p.p.authorId : p.tipo === 'anuncio' ? p.l.userId : p.tipo === 'sala' ? p.s.uid : '';

/** Un artista tal como sale en el muro */
export function personaDe(a: Artist, { donde = '', dias = [], puntos = 0 }: { donde?: string; dias?: string[]; puntos?: number } = {}): Persona {
    const agenda = new Map((a.availability || []).map(d => [d.date, d.status]));
    const estados = dias.map(d => agenda.get(d)).filter(Boolean);
    return {
        clave: `artista_${a.id}`, uid: a.userId, nombre: a.artistName, foto: a.profilePhoto || a.coverPhoto, ciudad: ciudadCorta(a.city),
        estilos: (a.genres || []).slice(0, 2).join(' y '), precio: a.priceFrom, a: `/artist/${a.slug}`, clip: a.clipUrl, poster: a.clipPoster,
        cerca: enSitio(a.city, donde), puntos, dibujo: laSuya(dibujoDe(bolsa(...(a.tags || []), a.artistName, ...(a.genres || [])), '/images/figuras/rumbero.webp'), a.userId),
        agenda: !estados.length ? undefined : estados.includes('available') ? 'libre' : estados.length === dias.length ? 'ocupada' : undefined,
        texto: norm([a.artistName, a.city, a.bio, ...(a.genres || []), ...(a.tags || []), a.ficha?.repertorio, a.ficha?.formacion].filter(Boolean).join(' ')),
    };
}
export function personaDeTecnico(t: ProviderConFoto, { donde = '', puntos = 0 }: { donde?: string; puntos?: number } = {}): Persona {
    return {
        clave: `tecnico_${t.userId}`, uid: t.userId, nombre: t.businessName, foto: t.photoURL, ciudad: ciudadCorta(t.city) || (t.coverageAreas || [])[0] || '',
        estilos: (t.services || []).slice(0, 2).join(' y '), precio: t.priceFrom, a: `/profile/${t.userId}`,
        cerca: enSitio([t.city, ...(t.coverageAreas || [])].join(' '), donde), puntos, dibujo: '/images/figuras/tecnico.webp',
        texto: norm([t.businessName, t.city, t.bio, ...(t.services || []), ...(t.equipmentTypes || []), ...(t.coverageAreas || [])].filter(Boolean).join(' ')),
    };
}

const enSitio = (lugar: string | undefined, donde: string) => !donde || !!lugar && norm(lugar).includes(norm(ciudadCorta(donde)));

/** La gente que cubre lo que falta: los de cerca y con ese día libre, primero; quien ya toca ese día, al final */
export function gentePara(f: Falta, d: DatosMuro, donde = '', dias: string[] = [], talCual = false): Persona[] {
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
    return gente.map(g => ({ ...g, dibujo: f.id === 'musico' ? g.dibujo : laSuya(f.objeto, g.uid) })).sort((a, b) => nota(b) - nota(a));
}

// ─── Mezclarlo ───────────────────────────────────────────────────────────────
type Cajon = 'bolo' | 'nota' | 'foto' | 'anuncio' | 'sala';
const PATRON: Cajon[] = ['bolo', 'nota', 'foto', 'bolo', 'anuncio', 'foto', 'bolo', 'foto', 'anuncio', 'foto', 'sala', 'foto', 'bolo', 'anuncio', 'foto', 'nota'];
const cajonDe = (p: Pieza): Cajon => p.tipo === 'gente' || p.tipo === 'post' ? 'foto' : p.tipo === 'invita' ? 'nota' : p.tipo;

/** De todo un poco: carteles, notas, fotos y equipo, sin tres cosas iguales seguidas si se puede evitar */
export function mezclar(piezas: Pieza[]): Pieza[] {
    const quedan: Record<Cajon, Pieza[]> = { bolo: [], nota: [], foto: [], anuncio: [], sala: [] };
    for (const p of piezas) quedan[cajonDe(p)].push(p);
    const cajones = Object.keys(quedan) as Cajon[], sale: Pieza[] = [];
    for (let i = 0; sale.length < piezas.length; i++) {
        const dos = sale.slice(-2).map(cajonDe), harto = dos.length === 2 && dos[0] === dos[1] ? dos[0] : null;
        let c = PATRON[i % PATRON.length];
        if (!quedan[c].length || c === harto) {
            const llenos = cajones.filter(x => quedan[x].length).sort((a, b) => quedan[b].length - quedan[a].length);
            c = llenos.find(x => x !== harto) ?? llenos[0];
        }
        sale.push(quedan[c].shift()!);
    }
    return sale;
}

/** Lo que tiene colgado una sola persona */
export const piezasDe = ({ bolos, posts, anuncios }: Pick<DatosMuro, 'bolos' | 'posts' | 'anuncios'>): Pieza[] => mezclar([...bolos.map(deBolo), ...posts.map(dePost), ...anuncios.map(deAnuncio)]);

// ─── Lo que se ve con cada frase ─────────────────────────────────────────────
export interface Seccion {
    id: string; titulo: string; piezas: Pieza[];
    /** Una línea debajo del título: qué se puede hacer aquí */
    nota?: string;
    /** Lo que casa con lo que se pide: si son pocos, se cuelgan más grandes */
    protagonista?: boolean;
}
export interface Pared { resumen: string; secciones: Seccion[]; cuantos: number }

const minus = (s: string) => /^DJ/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
const seccion = (id: string, titulo: string, piezas: Pieza[], nota?: string): Seccion[] => piezas.length ? [{ id, titulo, piezas, nota, protagonista: /^suy[ao]s$/.test(id) }] : [];
/** «el sábado» → «con el sábado libre»; «este finde» → «con este finde libre» */
const conLibre = (n: number, cuando: string) => `${n} con ${cuando} libre`;

/** ¿Está en todo lo que se escribió de más? «flamenco barato» */
const enTextoLibre = (texto: string, q: string) => palabras(q).every(w => texto.includes(raiz(w)));
const textoDe = (p: Pieza): string => {
    switch (p.tipo) {
        case 'bolo': case 'nota': return norm([p.e.title, p.e.location, p.e.description, p.e.organizerName, ...(p.e.tags || [])].filter(Boolean).join(' '));
        case 'gente': return p.g.texto;
        case 'post': return norm([p.p.caption, p.p.authorName, p.p.ciudad, ...(p.p.etiquetas || [])].filter(Boolean).join(' '));
        case 'anuncio': return norm([p.l.title, p.l.description, p.l.userLocation].join(' '));
        case 'sala': return norm([p.s.displayName, p.s.location, p.s.bio].filter(Boolean).join(' '));
        default: return '';
    }
};
const lugarDe = (p: Pieza): string | undefined => p.tipo === 'bolo' || p.tipo === 'nota' ? p.e.location : p.tipo === 'post' ? p.p.ciudad : p.tipo === 'anuncio' ? p.l.userLocation : p.tipo === 'sala' ? p.s.location : undefined;

/** Todo lo que hay, colgado según la frase. Los datos llegan ya en el orden que le gusta a cada uno;
 *  con `talCual`, ese orden manda también sobre quién encaja más */
export function componer(f: Frase, d: DatosMuro, hoy: Date, talCual = false): Pared {
    const que = faltaDe(f.falta), dias = diasDe(f.cuando, hoy), cuando = decirCuando(f.cuando, hoy), q = f.q.trim();
    const eseDia = (e: Event) => !dias.length || !e.sinDia && dias.includes(e.date.slice(0, 10));
    const aqui = (p: Pieza) => p.tipo === 'gente' ? p.g.cerca : enSitio(lugarDe(p), f.donde);
    const dice = (p: Pieza) => !q || enTextoLibre(textoDe(p), q);
    const lejos = 'Un poco más lejos';

    if (que?.tipo === 'gente') {
        const gente = gentePara(que, d, f.donde, dias, talCual), piezas = gente.map(deGente);
        const tocan = new Set(gente.filter(g => g.agenda === 'ocupada').map(g => g.clave));
        const suyas = piezas.filter(p => !tocan.has(p.clave) && dice(p) && aqui(p)), fuera = piezas.filter(p => !tocan.has(p.clave) && !(dice(p) && aqui(p)));
        const libres = gente.filter(g => g.agenda === 'libre' && g.cerca).length, n = piezas.length, uno = que.nombre.replace(/^(un|una) /, ''), varios = minus(que.varios);
        const tambien = d.bolos.filter(e => buscan(e, que)).map(deBolo);
        return {
            cuantos: suyas.length,
            resumen: !n ? `Aún no hay ${varios} en Musikeeo. Cuelga una nota y que te encuentren.`
                : !suyas.length ? `${f.donde && !q ? `En ${f.donde} aún no hay ${varios}` : `No hay ${varios} con eso`}, pero hay ${n > 1 ? n : /^una /.test(que.nombre) ? 'una' : 'uno'}${f.donde && !q ? ' más lejos' : ''}.`
                    : [`Hay ${n === 1 ? `${que.nombre.split(' ')[0]} ${uno}` : `${n} ${varios}`}${f.donde && !q && suyas.length === n ? ` en ${f.donde}` : ''}`, [f.donde && (q || suyas.length < n) && `${suyas.length} en ${f.donde}`, cuando && libres && conLibre(libres, cuando)].filter(Boolean).join(', ')].filter(Boolean).join(': '),
            secciones: [
                ...seccion('suyas', '', [...suyas.slice(0, 5), invita('grupo'), ...suyas.slice(5)], n > 1 ? 'Marca a los que te gusten y pregúntales a la vez.' : undefined),
                ...seccion('fuera', q ? 'Otros que también' : lejos, fuera),
                ...seccion('tocan', `${cuando.charAt(0).toUpperCase()}${cuando.slice(1)} ya tocan`, piezas.filter(p => tocan.has(p.clave))),
                ...seccion('tambien', `También buscan ${varios}`, tambien),
            ],
        };
    }

    if (que?.tipo === 'bolo') {
        const con = d.bolos.filter(e => !e.sinDia), sin = d.bolos.filter(e => e.sinDia);
        const pasan = (e: Event) => eseDia(e) && enSitio(e.location, f.donde) && dice(deBolo(e));
        const suyos = con.filter(pasan), n = d.bolos.length, hayFiltro = !!(cuando || f.donde || q);
        const hay = (x: number) => `Hay ${x === 1 ? 'un bolo abierto' : `${x} bolos abiertos`}`;
        const finde = con.filter(e => diasDe('finde', hoy).includes(e.date.slice(0, 10))).length;
        const resto = con.filter(e => !pasan(e)), eseDiaLejos = cuando && f.donde ? resto.filter(eseDia) : [], otros = resto.filter(e => !eseDiaLejos.includes(e));
        return {
            cuantos: hayFiltro ? suyos.length : n,
            resumen: !n ? 'Ahora mismo no hay bolos abiertos. ¿Organizas algo? Cuélgalo tú.'
                : !hayFiltro ? `${hay(n)}${finde ? `, ${finde} este finde` : ''}`
                    : suyos.length ? `${hay(suyos.length)}${cuando ? ` ${/^(el|este|hoy|mañana)/.test(cuando) ? cuando : `en ${cuando}`}` : ''}${f.donde ? ` en ${f.donde}` : ''}`
                        : `${[cuando && `para ${cuando}`, f.donde && `en ${f.donde}`].filter(Boolean).join(' ') || 'Con eso'} no hay ninguno, pero ${n === 1 ? 'hay otro' : `hay ${n} más`}.`.replace(/^./, l => l.toUpperCase()),
            secciones: hayFiltro ? [
                ...seccion('suyos', '', [...suyos.map(deBolo), ...(suyos.length < 3 ? [invita('bolo')] : [])]),
                ...seccion('lejos', `${cuando.charAt(0).toUpperCase()}${cuando.slice(1)}, un poco más lejos`, eseDiaLejos.map(deBolo)),
                ...seccion('otros', cuando ? 'Otros días' : f.donde ? lejos : 'Otros bolos', [...otros, ...sin].map(deBolo)),
            ] : [
                ...(n ? [] : seccion('nada', '', [invita('bolo'), invita('grupo')])),
                ...porGrupos(hoy, con).map(g => ({ id: g.id, titulo: g.nombre, piezas: g.bolos.map(deBolo) })),
                ...seccion('sin', 'Sin fecha fija', sin.map(deBolo)),
            ],
        };
    }

    if (que?.tipo === 'sala' || que?.tipo === 'equipo') {
        const equipo = que.tipo === 'equipo';
        const todas = equipo
            ? d.anuncios.filter(l => (!que.mercado || que.mercado.includes(l.category)) && (!que.anuncio || que.anuncio.includes(l.type))).map(deAnuncio)
            : d.salas.map(deSala);
        const suyas = todas.filter(p => aqui(p) && dice(p)), fuera = todas.filter(p => !suyas.includes(p)), n = todas.length;
        const generico = !equipo || ['equipo', 'alquiler'].includes(que.id), deQue = que.id === 'alquiler' ? ' en alquiler' : '';
        const nombre = (x: number) => !generico ? (x === 1 ? que.nombre : `${x} ${minus(que.varios)}`) : `${x === 1 ? 'una' : x} ${equipo ? 'cosa' : 'sala'}${x === 1 ? '' : 's'}${deQue}`;
        const mas = equipo && n < 4 ? d.anuncios.map(deAnuncio).filter(p => !todas.some(t => t.clave === p.clave)) : [];
        return {
            cuantos: suyas.length,
            resumen: !n ? (equipo ? 'De eso no hay nada colgado todavía.' : 'Aún no hay salas en Musikeeo.')
                : !suyas.length ? f.donde && !q ? `En ${f.donde} no hay nada, pero hay ${nombre(n)} más lejos.` : `Con eso no hay nada, pero hay ${nombre(n)}.`
                    : suyas.length === n ? `Hay ${nombre(n)}${f.donde ? ` en ${f.donde}` : ''}`
                        : `Hay ${nombre(n)}: ${suyas.length} ${f.donde && !q ? `en ${f.donde}` : 'con eso'}`,
            secciones: [
                ...seccion('suyas', '', [...suyas.slice(0, 5), ...(equipo ? [invita('equipo')] : []), ...suyas.slice(5)]),
                ...seccion('fuera', q ? 'Más cosas' : lejos, fuera),
                ...seccion('mas', 'También hay esto', mas),
            ],
        };
    }

    // Algo, lo que sea: todo mezclado
    const personas = [...d.artistas.map(a => personaDe(a, { donde: f.donde, dias })), ...d.tecnicos.map(t => personaDeTecnico(t, { donde: f.donde }))];
    const fotos: Pieza[] = trenzar(d.posts.map(dePost), personas.slice(0, d.artistas.length).map(deGente), personas.slice(d.artistas.length).map(deGente));
    const todo: Pieza[] = [...d.bolos.map(deBolo), ...fotos, ...d.anuncios.map(deAnuncio), ...d.salas.map(deSala)];
    const libre = (p: Pieza) => !dias.length || (p.tipo === 'bolo' || p.tipo === 'nota' ? eseDia(p.e) : p.tipo === 'gente' && p.g.agenda === 'libre');
    const hayFiltro = !!(cuando || f.donde || q);
    const suyas = hayFiltro ? todo.filter(p => libre(p) && aqui(p) && dice(p)) : todo;
    const huecos: Hueco[] = [...(d.bolos.length ? [] : ['bolo' as const]), 'grupo', ...(d.anuncios.length ? [] : ['equipo' as const])];
    const colgadas = mezclar(suyas);
    huecos.forEach((h, i) => colgadas.splice(Math.min(colgadas.length, d.bolos.length ? 6 : 1 + i * 3), 0, invita(h)));
    const n = suyas.length;
    return {
        cuantos: n, resumen: !hayFiltro ? '' : !n ? `Para eso no hay nada colgado${q ? ` con «${q}»` : ''}. Esto es lo demás del muro.` : `${n === 1 ? 'Hay una cosa' : `Hay ${n} cosas`}${cuando ? ` para ${cuando}` : ''}${f.donde ? ` en ${f.donde}` : ''}${q ? ` con «${q}»` : ''}`,
        secciones: [
            ...seccion('suyas', '', n || !hayFiltro ? colgadas : []),
            ...(hayFiltro ? seccion('resto', q ? 'Lo demás del muro' : cuando && !f.donde ? 'Otros días' : cuando ? 'Otros días y otros sitios' : lejos, mezclar(todo.filter(p => !suyas.includes(p)))) : []),
        ],
    };
}

/** Una de cada lista, por turnos */
function trenzar<T>(...listas: T[][]): T[] {
    const sale: T[] = [];
    for (let i = 0; i < Math.max(0, ...listas.map(l => l.length)); i++) for (const l of listas) if (i < l.length) sale.push(l[i]);
    return sale;
}

const NO_ES_CIUDAD = new Set(['espana', 'spain', 'cataluna', 'catalunya', 'andalucia', 'comunidad de madrid', 'comunitat valenciana', 'comunidad valenciana', 'online']);
/** «Sala La Fragua, Girona, España» → «Girona» */
const ciudadFinal = (s?: string) => (s || '').split(',').map(x => x.trim()).filter(x => x && !NO_ES_CIUDAD.has(norm(x)) && !/\d/.test(x)).pop() ?? '';
/** Las ciudades que hay en el muro, de más a menos */
export function ciudadesDe(d: DatosMuro): string[] {
    const cuenta = new Map<string, { nombre: string; n: number }>();
    const suma = (s?: string) => { const c = ciudadFinal(s); if (!c) return; const k = norm(c), x = cuenta.get(k); if (x) x.n++; else cuenta.set(k, { nombre: c, n: 1 }); };
    d.bolos.forEach(e => suma(e.location)); d.artistas.forEach(a => suma(ciudadCorta(a.city))); d.anuncios.forEach(l => suma(l.userLocation)); d.salas.forEach(s => suma(s.location)); d.tecnicos.forEach(t => suma(t.city));
    return [...cuenta.values()].sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, 'es')).map(x => x.nombre);
}

// ─── Colgarlo ────────────────────────────────────────────────────────────────
/** La proporción de la foto de cada cosa: vídeos de pie, salas tumbadas, y algo de variedad en el resto */
export function huecoDe(p: Pieza): number {
    if (p.tipo === 'sala') return 1.28;
    if (p.tipo === 'gente') return p.g.clip ? 0.8 : [1, 0.86, 1.1][semillaDe(p.clave) % 3];
    if (p.tipo === 'post') return p.p.mediaType === 'video' ? 0.8 : [1, 0.86][semillaDe(p.clave) % 2];
    return 1;
}
/** Lo que mide de alto cada cosa por cada píxel de ancho */
export function altoDe(p: Pieza): number {
    switch (p.tipo) {
        case 'bolo': return 4 / 3;
        case 'nota': return 1.26;
        case 'invita': return p.hueco === 'bolo' ? 4 / 3 : p.hueco === 'equipo' ? 1.02 : 1.26;
        case 'anuncio': return 1.36;
        default: return 0.044 + 0.912 / huecoDe(p) + (p.tipo === 'post' ? 0.17 : 0.245);
    }
}

export interface Reja { columnas: number; col: number; hx: number; hy: number }
/** Las columnas de la pared. Con pocas cosas, más anchas (`cuantas`): tres bajistas no se pierden en un muro */
export function rejaDe(ancho: number, cuantas = 99): Reja {
    const caben = ancho < 600 ? 2 : ancho < 840 ? 3 : ancho < 1120 ? 4 : ancho < 1440 ? 5 : 6, hx = caben === 2 ? 16 : 32, hy = caben === 2 ? 26 : 42;
    const col = (ancho - hx * (caben - 1)) / caben;
    if (caben === 2 || cuantas >= caben) return { columnas: caben, hx, hy, col };
    const columnas = Math.max(1, cuantas);
    return { columnas, hx, hy, col: Math.min(Math.max(col, 330), (ancho - hx * (columnas - 1)) / columnas) };
}

export interface Sitio { clave: string; x: number; y: number; ancho: number; alto: number }
/** Dónde cae cada pieza: siempre en el hueco más alto. Las que tienen vídeo, de vez en cuando, a lo grande */
export function colgar(piezas: Pieza[], r: Reja, grandes = true): { sitios: Sitio[]; alto: number } {
    const suelo = Array<number>(r.columnas).fill(0), sitios: Sitio[] = [], cola = [...piezas];
    let desde = 99;         // cuántas van desde la última grande
    while (cola.length) {
        const conVideo = (p: Pieza) => (p.tipo === 'gente' && !!p.g.clip) || (p.tipo === 'post' && p.p.mediaType === 'video');
        let i = 0, doble = grandes && desde > (r.columnas === 2 ? 5 : 9) && conVideo(cola[0]) && sitios.length > (r.columnas === 2 ? 1 : 2);
        let c = suelo.indexOf(Math.min(...suelo));
        if (doble) {
            const pares = suelo.slice(1).map((_, k) => k).sort((a, b) => Math.max(suelo[a], suelo[a + 1]) - Math.max(suelo[b], suelo[b + 1]) || a - b);
            c = pares[0];
            // Con un escalón debajo quedaría un agujero: antes se cuelga la siguiente pequeña
            if (Math.abs(suelo[c] - suelo[c + 1]) > r.col * 0.34) {
                const otra = cola.findIndex((p, k) => k > 0 && k < 4 && !conVideo(p));
                if (otra > 0) { i = otra; doble = false; c = suelo.indexOf(Math.min(...suelo)); } else doble = false;
                if (!doble) c = suelo.indexOf(Math.min(...suelo));
            }
        }
        const [p] = cola.splice(i, 1), azares = azar(semillaDe(p.clave));
        const hueco = doble ? r.col * 2 + r.hx : r.col, k = 1 - azares() * (doble ? 0.03 : r.columnas === 2 ? 0.05 : p.tipo === 'bolo' ? 0.07 : 0.12);
        const ancho = hueco * k, alto = ancho * altoDe(p), y = Math.max(suelo[c], doble ? suelo[c + 1] : 0) + azares() * (r.columnas === 2 ? 6 : 14);
        sitios.push({ clave: p.clave, x: Math.round(c * (r.col + r.hx) + azares() * (hueco - ancho)), y: Math.round(y), ancho: Math.round(ancho), alto: Math.round(alto) });
        suelo[c] = y + alto + r.hy;
        if (doble) suelo[c + 1] = suelo[c];
        desde = doble ? 0 : desde + 1;
    }
    return { sitios, alto: Math.round(Math.max(0, ...suelo) - (sitios.length ? r.hy : 0)) };
}

/** Lo que se les escribe al preguntar a varios desde el muro, para retocarlo antes de enviarlo */
export function mensajeDe(f: Frase, hoy: Date): string {
    const que = faltaDe(f.falta), cuando = decirCuando(f.cuando, hoy);
    if (que?.papel && cuando) return mensajePara(que.papel, { cuando, donde: f.donde });
    const dondeCuando = `${cuando ? ` para ${cuando}` : ''}${f.donde ? ` en ${f.donde}` : ''}`;
    if (que?.id === 'estudio') return `¡Hola! Quiero grabar${dondeCuando}. ¿Qué cobras y qué fechas tienes?`;
    return `¡Hola! Me falta ${que?.nombre ?? 'gente'}${dondeCuando}. ¿Te va bien? Dime qué cobras y te paso los detalles.`;
}
