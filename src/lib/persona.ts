// La ficha de alguien, contada como se contaría hablando: «Banda de Barcelona. Tocan rumba, flamenco
// y pop. Son 4 y llevan su sonido.» Sale SOLO de lo que ha escrito esa persona: lo que no se sabe, no
// se dice. Sin React ni Firebase (scripts/app/persona.test.ts).
import type { Artist } from '../types';
import type { ProviderConFoto } from '../services/explorarService';
import type { PublicUserProfile } from '../services/userService';
import { FALTAS } from '../config/faltas';
import { ciudadCorta, norm, palabras, precioBolo, raiz } from '../components/bolos/tablon';
import { estadosDe, paquetesDe, precioDesde, type Paquete } from '../components/ficha-artista/datos';
import { esEjemplo } from './ejemplo';
import { laSuya } from './figuras';
import { oficioDe, papelDe } from './escenario';
import { elDiaDe } from './hojas';
import { enCorto } from './texto';

export type Clase = 'musico' | 'tecnico' | 'tienda' | 'sala' | 'organizador' | 'persona';
export interface Ficha {
    uid: string;
    clase: Clase;
    nombre: string;
    /** Cómo se le saluda: «Lucía», «Rumba Sur» */
    trato: string;
    /** Son varios: se les habla de vosotros */
    varios: boolean;
    fotos: string[];
    clip?: string;
    poster?: string;
    dibujo: string;
    ciudad: string;
    frase: string;
    bio: string;
    precio: number | null;
    carta: Paquete[];
    filas: { etiqueta: string; valor: string }[];
    /** Lo que dice su calendario */
    estados: ReadonlyMap<string, string>;
    /** Lo que es para las listas (config/faltas): de ahí salen los parecidos */
    falta?: string;
    videos: { url: string; titulo: string }[];
    spotify?: string;
    /** «4,8 en 12 reseñas». Sin reseñas, nada */
    resenas: string;
    revisada: boolean;
    /** La ve cualquiera, o solo su dueño */
    publica: boolean;
    /** De muestra: se ve, pero no se le puede pedir nada */
    ejemplo: boolean;
}

const texto = (v: unknown) => typeof v === 'string' ? v.trim() : '';
const lista = (v: unknown) => Array.isArray(v) ? v.map(texto).filter(Boolean) : [];
const minus = (s: string) => /^(DJ|PA|R&B|EDM)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «rumba, flamenco y pop» (y «jazz e indie») */
export const enLista = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${/^h?i(?!e)/i.test(norm(xs[xs.length - 1])) ? 'e' : 'y'} ${xs[xs.length - 1]}`;
const en = (ciudad: string) => ciudad ? ` en ${ciudad}` : '', de = (ciudad: string) => ciudad ? ` de ${ciudad}` : '';

// ─── Quién es ────────────────────────────────────────────────────────────────
const GRUPOS = ['banda', 'grupo', 'orquesta', 'cuarteto', 'quinteto', 'trio', 'duo', 'charanga', 'mariachi', 'coro'];
const NOMBRES: Record<string, string> = {
    banda: 'Banda', grupo: 'Grupo', orquesta: 'Orquesta', cuarteto: 'Cuarteto', quinteto: 'Quinteto', trio: 'Trío', duo: 'Dúo', charanga: 'Charanga', mariachi: 'Mariachi', coro: 'Coro',
    cantautora: 'Cantautora', cantautor: 'Cantautor', cantante: 'Cantante', pianista: 'Pianista', violonchelo: 'Violonchelo', contrabajo: 'Contrabajo', guitarrista: 'Guitarrista',
};
const DE_PAPEL: Partial<Record<string, string>> = { voz: 'Cantante', guitarra: 'Guitarrista', bajo: 'Bajista', bateria: 'Batería', teclas: 'Teclista', percusion: 'Percusionista', violin: 'Violinista', saxo: 'Saxofonista', trompeta: 'Trompetista', dj: 'DJ' };
// Quien busca música para lo suyo, con las palabras de su pase (lib/miPase)
const PARA_QUE: Record<string, string> = { boda: 'una boda', 'fiesta privada': 'una fiesta', 'evento de empresa': 'su empresa', 'mi local': 'su local' };
// Lo que alguien puso como estilo y no lo es
const NO_ESTILO = new Set(['dj', 'djs', 'boda', 'bodas', 'evento', 'eventos', 'fiesta', 'fiestas', 'banda', 'musica']);

/** Lo que es, de sus etiquetas en el orden en que las puso */
function oficio(a: Artist): { nombre: string; falta: string; papel?: string } {
    const musicos = Number(a.ficha?.musicos) || 0, sueltas = lista(a.tags), todas = [...sueltas, ...lista(a.genres).filter(g => /^djs?$/i.test(g))];
    for (const t of todas) {
        const ws = palabras(t);
        const grupo = ws.find(w => GRUPOS.includes(w));
        if (grupo) return { nombre: NOMBRES[grupo], falta: 'banda' };
        const f = FALTAS.find(x => x.papel && x.papel !== 'sonido' && ws.some(w => oficioDe(papelDe(x.papel!)).map(raiz).includes(raiz(w))) && !(musicos > 1));
        if (f) return { nombre: ws.map(w => NOMBRES[w]).find(Boolean) ?? DE_PAPEL[f.papel!]!, falta: f.id, papel: f.papel };
    }
    if (musicos > 1) return { nombre: 'Banda', falta: 'banda' };
    // Solo la formación («Violín solista») y toca solo
    const solo = musicos === 1 && FALTAS.find(x => x.papel && x.papel !== 'sonido' && palabras(texto(a.ficha?.formacion)).some(w => oficioDe(papelDe(x.papel!)).includes(w)));
    return solo ? { nombre: DE_PAPEL[solo.papel!]!, falta: solo.id, papel: solo.papel } : { nombre: '', falta: 'musico' };
}

/** ¿Pone su sonido? Solo si lo dice: «PA según sala» o «el sonido lo pone la sala» no cuentan */
export function llevaSonido(a: Pick<Artist, 'tags' | 'ficha'>): boolean {
    if (lista(a.tags).some(t => /\b(equipo|sonido|pa)\s+propi[oa]\b|\bcon (equipo|sonido)\b/.test(norm(t)))) return true;
    return norm(texto(a.ficha?.equipo)).split(/[.;]/).some(f => !/\b(sin|no|segun|aparte|lo pone|la pone|de la sala)\b/.test(f)
        && (/\b(llev\w*|tra\w+|con|ponemos|pongo)\b.*\b(sonido|equipo|altavoces|pa)\b/.test(f) || /\b(sonido|equipo|altavoces|pa)\b.*\b(propi[oa]s?|inclui\w+)\b/.test(f)));
}

const SOLO_NOMBRE = /^(dj|mc)\s+/i;
/** «DJ Marta Vidal» → «Marta»; una banda o un negocio, por su nombre entero */
const tratoDe = (nombre: string, varios: boolean) => varios ? nombre : enCorto(nombre.replace(SOLO_NOMBRE, '')) || nombre;

const NEGOCIO = /\b(sala|club|teatro|auditorio|bar|cafe|cafeteria|pub|restaurante|hotel|terraza|finca|masia|bodas|eventos|producciones|festival|festes|fiestas|ayuntamiento|ajuntament|asociacion|estudio|estudios|records|sonido|audio|luthier|musica|tienda|agencia)\b/;
const esNegocio = (nombre: string) => NEGOCIO.test(norm(nombre));

const mesDe = (iso?: string) => { const d = iso ? new Date(iso) : null; return d && !isNaN(d.getTime()) ? `${d.toLocaleDateString('es-ES', { month: 'long' })} de ${d.getFullYear()}` : ''; };
const unicas = (xs: (string | undefined | null)[]) => [...new Set(xs.filter((x): x is string => !!x))];
/** El avatar recortado de la gente de muestra, por su foto entera */
const entera = (url?: string) => url && /\/seed\/[^/]+-avatar\.\w+$/.test(url) ? url.replace(/-avatar(\.\w+)$/, '$1') : url;

// ─── La ficha ────────────────────────────────────────────────────────────────
function deArtista(a: Artist, perfil: PublicUserProfile | null): Ficha {
    const que = oficio(a), f = a.ficha ?? {}, musicos = Math.round(Number(f.musicos) || 0), ciudad = ciudadCorta(a.city || perfil?.location);
    const varios = que.falta === 'banda' || musicos > 1;
    const estilos = lista(a.genres).filter(g => !NO_ESTILO.has(norm(g))).slice(0, 3).map(minus);
    const verbo = que.papel === 'dj' ? 'Pincha' : que.papel === 'voz' ? 'Canta' : 'Toca';
    const toca = estilos.length ? `${varios ? 'Tocan' : verbo} ${enLista(estilos)}` : '';
    const suena = llevaSonido(a);
    const frase = [
        que.nombre ? `${que.nombre}${de(ciudad)}.` : '',
        toca ? `${toca}${que.nombre ? '' : en(ciudad)}.` : !que.nombre ? `Hace música${en(ciudad)}.` : '',
        musicos > 1 ? `Son ${musicos}${suena ? ' y llevan su sonido' : ''}.` : suena ? `${varios ? 'Llevan' : 'Lleva'} su sonido.` : '',
    ].filter(Boolean).join(' ');
    const carta = paquetesDe(a), nombre = a.artistName;
    const fotos = [...(Array.isArray(a.multimedia?.photos) ? a.multimedia.photos : [])].filter(p => p?.url).sort((x, y) => (x.order ?? 0) - (y.order ?? 0)).map(p => p.url);
    return {
        uid: a.userId, clase: 'musico', nombre, varios, trato: tratoDe(nombre, varios), ciudad, frase, bio: texto(a.bio),
        fotos: unicas([entera(a.profilePhoto), a.coverPhoto, ...fotos, perfil?.photoURL && !a.profilePhoto ? entera(perfil.photoURL) : undefined]), clip: a.clipUrl, poster: a.clipPoster,
        dibujo: laSuya(FALTAS.find(x => x.id === que.falta)?.objeto ?? '/images/figuras/rumbero.webp', a.userId),
        precio: precioDesde(a, carta), carta, estados: estadosDe(a), falta: que.falta,
        filas: [
            { etiqueta: 'Formación', valor: texto(f.formacion) }, { etiqueta: 'Duración', valor: texto(f.duracion) }, { etiqueta: 'Repertorio', valor: texto(f.repertorio) },
            { etiqueta: 'Equipo', valor: texto(f.equipo) }, { etiqueta: varios ? 'Viajan por' : 'Viaja por', valor: texto(f.viaja) }, { etiqueta: varios ? 'Hablan' : 'Habla', valor: texto(f.idiomas) },
            { etiqueta: varios ? 'Van bien en' : 'Va bien en', valor: mayus(enLista(lista(f.idealPara).map(minus))) },
        ].filter(x => x.valor),
        videos: (Array.isArray(a.multimedia?.videos) ? a.multimedia.videos : []).filter(v => /^https?:\/\//.test(texto(v?.url))).map(v => ({ url: v.url, titulo: texto(v.title) || 'Vídeo' })),
        spotify: a.multimedia?.spotifyVisible && a.multimedia.spotifyUri ? a.multimedia.spotifyUri : undefined,
        resenas: a.reviewCount > 0 && a.rating > 0 ? `${a.rating.toLocaleString('es-ES', { maximumFractionDigits: 1 })} en ${a.reviewCount} ${a.reviewCount === 1 ? 'reseña' : 'reseñas'}` : '',
        revisada: !!a.isVerified, publica: a.isPublic !== false, ejemplo: esEjemplo(a) || esEjemplo(perfil),
    };
}

function deProveedor(t: ProviderConFoto, perfil: PublicUserProfile | null): Ficha {
    const servicios = lista(t.services), ns = servicios.map(norm), zonas = lista(t.coverageAreas), ciudad = ciudadCorta(t.city || perfil?.location) || zonas[0] || '';
    const tienda = ns.some(s => s.includes('tienda')), varios = tienda || t.providerType === 'empresa' || esNegocio(t.businessName), bio = texto(t.bio) || texto(perfil?.bio);
    const suena = ns.some(s => /sonido|pa\b|backline|monitor|foh/.test(s)), luces = ns.some(s => /luces|iluminacion/.test(s)), graba = ns.some(s => /graba|estudio|mezcla|master|produc/.test(s));
    const hace = [suena && 'sonido', luces && 'luces'].filter((x): x is string => !!x), por = zonas.length ? ` en ${enLista(zonas.slice(0, 4))}` : en(ciudad);
    const carta = paquetesDe({ packages: t.packages ?? [] });
    const oficios = tienda ? 'Tienda de instrumentos' : hace.length ? `${mayus(enLista(hace))} para directos` : graba ? 'Graba y mezcla' : servicios.length ? mayus(enLista(servicios.slice(0, 3).map(minus))) : 'Sonido y directos';
    return {
        uid: t.userId, clase: tienda ? 'tienda' : 'tecnico', nombre: t.businessName, varios, trato: tratoDe(t.businessName, varios), ciudad,
        frase: `${oficios}${tienda ? en(ciudad) : por}.`, bio,
        fotos: unicas([t.photoURL, entera(perfil?.photoURL)]), dibujo: tienda ? '/images/figuras/guitarra.webp' : graba && !suena ? '/images/figuras/micro.webp' : '/images/figuras/tecnico.webp',
        precio: precioDesde(t, carta), carta, estados: estadosDe({ availability: t.availability ?? [] }), falta: tienda ? undefined : graba && !suena ? 'estudio' : 'tecnico',
        filas: [{ etiqueta: varios ? 'Hacen' : 'Hace', valor: mayus(enLista(servicios.filter(s => !/^(tienda|sonido)$/i.test(s)).map(minus))) }, { etiqueta: tienda ? 'Tienen' : varios ? 'Llevan' : 'Lleva', valor: mayus(enLista(lista(t.equipmentTypes).map(minus))) }].filter(x => x.valor),
        videos: [], resenas: '', revisada: !!perfil?.verified, publica: t.isPublic !== false, ejemplo: esEjemplo(t) || esEjemplo(perfil),
    };
}

function dePerfil(p: PublicUserProfile): Ficha {
    const nombre = texto(p.displayName) || 'Alguien de Musikeeo', n = norm(nombre), bio = texto(p.bio), ciudad = ciudadCorta(p.location), organiza = p.primaryMode === 'organizer';
    // Lo que ha rodeado en su ficha («un bar con música») manda; si no ha dicho nada, por el nombre
    const dicho = organiza ? norm(lista(p.skills).join(' ')) : '', donde = dicho || n;
    const sala = organiza && /\b(sala|club|teatro|auditorio)\b/.test(donde) || organiza && !dicho && /^sala\b/.test(norm(bio)), bar = organiza && /\b(bar|cafe|cafeteria|pub|restaurante|hotel|terraza)\b/.test(donde);
    const clase: Clase = sala || bar ? 'sala' : organiza ? 'organizador' : 'persona', bodas = /bodas?|wedding/.test(norm(`${nombre} ${dicho} ${bio}`)), busca = organiza ? lista(p.skills).map(x => PARA_QUE[norm(x)]).filter(Boolean) : [], festival = /\bfestival\b/.test(`${n} ${dicho}`);
    // Dijo que pone equipo o sonido, pero aún no ha rellenado su ficha
    if (p.primaryMode === 'provider') return deProveedor({ id: '', userId: p.uid, businessName: nombre, providerType: 'freelance', services: /\b(tienda|luthier\w*|instrumentos)\b/.test(`${n} ${norm(bio)}`) ? ['Tienda'] : ['Sonido'], equipmentTypes: [], coverageAreas: [], isPublic: true, createdAt: '', city: ciudad, bio }, p);
    const varios = clase === 'sala' || esNegocio(nombre), estilos = lista(p.genres).filter(g => !NO_ESTILO.has(norm(g))).slice(0, 3).map(minus), desde = mesDe(p.createdAt);
    const es = sala ? `Sala de conciertos${en(ciudad)}.` : bar ? `Un sitio donde tocar${en(ciudad)}.` : busca.length ? `Busca música para ${enLista(busca)}${en(ciudad)}.` : organiza ? `${bodas ? 'Bodas y eventos' : festival ? 'Un festival' : varios ? 'Organizan bolos' : 'Organiza bolos'}${en(ciudad)}.`
        : estilos.length ? `Toca ${enLista(estilos)}${en(ciudad)}.` : [ciudad && `De ${ciudad}.`, desde && `En Musikeeo desde ${desde}.`].filter(Boolean).join(' ');
    return {
        uid: p.uid, clase, nombre, varios, trato: tratoDe(nombre, varios), ciudad, bio, frase: es, fotos: unicas([entera(p.photoURL)]),
        dibujo: clase === 'sala' ? '/images/figuras/sala.webp' : bodas && organiza ? '/images/figuras/novios.webp' : organiza ? '/images/3d/calendario.webp' : '/images/figuras/rumbero.webp',
        precio: null, carta: [], estados: new Map(), falta: clase === 'sala' ? 'sala' : undefined, filas: [], videos: [], resenas: '', revisada: !!p.verified, publica: true, ejemplo: esEjemplo(p),
    };
}

/** Quien toca, primero su ficha de artista; quien pone el sonido, la suya; si no, lo que haya en su perfil */
export function fichaDe({ artista, proveedor, perfil }: { artista?: Artist | null; proveedor?: ProviderConFoto | null; perfil?: PublicUserProfile | null }): Ficha | null {
    const f = artista ? deArtista(artista, perfil ?? null) : proveedor?.businessName ? deProveedor(proveedor, perfil ?? null) : perfil ? dePerfil(perfil) : null;
    if (!f) return null;
    // Una sala, una tienda o quien organiza se presenta con sus palabras: la frase hecha diría lo mismo
    return f.bio && f.bio.length <= 260 && ['sala', 'tienda', 'organizador'].includes(f.clase) ? { ...f, frase: f.bio, bio: '' } : f;
}

/** ¿Es un sitio donde tocar, o alguien que organiza? */
export const esSala = (s: { uid: string; displayName: string; bio?: string; skills?: string[] }) => dePerfil({ ...s, primaryMode: 'organizer' }).clase === 'sala';

// ─── Escribirle ──────────────────────────────────────────────────────────────
/** El botón: «Pedir presupuesto», «Preguntar por el sábado 2», «Escribir a Sala La Fragua» */
export function comoSePide(f: Pick<Ficha, 'clase' | 'trato'>, fecha?: string): string {
    if (f.clase === 'musico' || f.clase === 'tecnico') return fecha ? `Preguntar por ${elDiaDe(fecha, true)}` : 'Pedir presupuesto';
    return `${f.clase === 'tienda' ? 'Preguntar' : 'Escribir'} a ${enCorto(f.trato, 20)}`;
}

/** El mensaje, ya escrito, para retocarlo antes de enviarlo */
export function mensajeA(f: Pick<Ficha, 'clase' | 'trato' | 'varios'>, { fecha, plato, para, donde, organizo }: { fecha?: string; plato?: Pick<Paquete, 'nombre' | 'precio'>; /** Lo que tienes ese día */ para?: string; donde?: string; organizo?: boolean } = {}): string {
    const v = f.varios, hola = `¡Hola, ${f.trato}!`;
    if (f.clase === 'sala') return organizo ? `${hola} Busco un sitio para un evento. ¿Alquiláis la sala? ¿Qué fechas tenéis libres?` : `${hola} Me gustaría tocar con vosotros. ¿Cómo programáis? Os paso vídeos y lo que os haga falta.`;
    if (f.clase === 'organizador') return `${hola} ${v ? 'Me gustaría tocar en vuestros eventos. ¿Qué soléis buscar? Os paso vídeos y precios.' : 'Me gustaría tocar en tus eventos. ¿Qué sueles buscar? Te paso vídeos y precios.'}`;
    if (f.clase === 'tienda') return `${hola} Me hace falta equipo para un bolo. ¿Qué tenéis para alquilar?`;
    if (f.clase === 'persona') return `${hola} `;
    // «Boda en Sitges» ya dice dónde
    const sitio = donde?.trim() && !norm(para ?? '').includes(norm(donde)) ? `en ${donde.trim()}` : '', es = para ? ` Es para «${para}»${sitio && `, ${sitio}`}.` : sitio && ` Es ${sitio}.`, quiere = plato ? ` Me interesa «${plato.nombre}»${plato.precio ? ` (${precioBolo(plato.precio)})` : ''}.` : '';
    const cierre = plato?.precio ? `¿Qué ${v ? 'necesitáis' : 'necesitas'} saber para confirmarlo?` : `¿Qué ${v ? 'cobráis' : 'cobras'}?`;
    return fecha ? `${hola} ¿${v ? 'Tenéis' : 'Tienes'} libre ${elDiaDe(fecha)}?${es}${quiere} ${cierre}` : `${hola} ${v ? 'Os' : 'Te'} escribo para ${v ? 'pediros' : 'pedirte'} presupuesto.${quiere}${es} ¿Qué fechas ${v ? 'tenéis' : 'tienes'} libres?`;
}
