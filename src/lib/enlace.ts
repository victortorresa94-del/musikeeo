// Lo que se ve al pasar un enlace de la app por WhatsApp: el nombre, una línea y la foto de una ficha,
// un bolo o un anuncio. Solo lo que su dueño ha escrito y deja ver a cualquiera; si no, `null`.
//
// Lo corre una función de Vercel (api/enlace.ts), donde un import sin extensión no arranca: aquí solo
// se importan tipos. Pruebas en scripts/enlace/enlace.test.ts.
import type { Artist, Event, Listing, ProviderProfile } from '../types';

export interface Vista { titulo: string; texto: string; foto?: string }
/** Un documento tal como llega de Firestore: puede faltarle cualquier cosa */
type Doc<T> = { [K in keyof T]?: unknown } & { [campo: string]: unknown };
type Perfil = { displayName: string; photoURL: string; location: string; bio: string };

const texto = (v: unknown) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
const lista = (v: unknown) => Array.isArray(v) ? v.map(texto).filter(Boolean) : [];
const ciudad = (v: unknown) => texto(v).split(',')[0].trim();
const frase = (s: string) => !s || /[.!?…]$/.test(s) ? s : `${s}.`;
const minus = (s: string) => /^(DJ|PA|R&B|EDM)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const enLista = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${/^h?i(?!e)/i.test(xs[xs.length - 1]) ? 'e' : 'y'} ${xs[xs.length - 1]}`;
const euros = (v: unknown) => typeof v === 'number' && v > 0 && isFinite(v) ? `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €` : '';

const LARGO = 180;
/** Las frases, seguidas, hasta donde se lee en la tarjeta */
function linea(...frases: string[]): string {
    const s = frases.map(frase).filter(Boolean).join(' ');
    return s.length <= LARGO ? s : `${s.slice(0, LARGO - 1).replace(/\s+\S*$/, '').replace(/[,.;:]+$/, '')}…`;
}

/** La foto entera de la gente de muestra, en vez de su cara recortada */
const entera = (url: string) => /\/seed\/[^/]+-avatar\.\w+$/.test(url) ? url.replace(/-avatar(\.\w+)$/, '$1') : url;
const primera = (...urls: unknown[]) => urls.map(texto).filter(u => /^(https:\/\/|\/(?!\/))/.test(u)).map(entera)[0];

export function deArtista(a: Doc<Artist> | null): Vista | null {
    const titulo = texto(a?.artistName);
    if (!a || !titulo || a.isPublic === false) return null;
    const estilos = lista(a.genres).slice(0, 3).map(minus), sitio = ciudad(a.city), desde = euros(a.priceFrom);
    const fotos = (a.multimedia as { photos?: { url?: string }[] } | undefined)?.photos;
    return {
        titulo, foto: primera(a.profilePhoto, a.coverPhoto, ...(Array.isArray(fotos) ? fotos.map(p => p?.url) : [])),
        texto: linea(estilos.length ? `${mayus(enLista(estilos))}${sitio ? ` en ${sitio}` : ''}` : sitio && `En ${sitio}`, desde && `Desde ${desde}`, texto(a.bio)),
    };
}

export function deTecnico(t: Doc<ProviderProfile> | null, perfil?: Doc<Perfil> | null): Vista | null {
    const titulo = texto(t?.businessName);
    if (!t || !titulo || t.isPublic === false) return null;
    const hace = lista(t.services).slice(0, 3).map(minus), sitio = ciudad(t.city) || ciudad(perfil?.location) || enLista(lista(t.coverageAreas).slice(0, 3));
    return {
        titulo, foto: primera(t.photoURL, perfil?.photoURL),
        texto: linea(hace.length ? `${mayus(enLista(hace))}${sitio ? ` en ${sitio}` : ''}` : sitio && `En ${sitio}`, euros(t.priceFrom) && `Desde ${euros(t.priceFrom)}`, texto(t.bio) || texto(perfil?.bio)),
    };
}

export function dePerfil(p: Doc<Perfil> | null): Vista | null {
    const titulo = texto(p?.displayName), sitio = ciudad(p?.location);
    return p && titulo ? { titulo, foto: primera(p.photoURL), texto: linea(sitio && `En ${sitio}`, texto(p.bio)) } : null;
}

/** «Sábado 2 de enero a las 21:00». Sin zona, la hora es la del sitio; con ella, la de España */
function cuando(v: unknown): string {
    const s = texto(v), soloDia = /^\d{4}-\d{2}-\d{2}$/.test(s), d = new Date(soloDia ? `${s}T12:00` : s);
    if (!s || isNaN(d.getTime())) return '';
    const zona = /(Z|[+-]\d{2}:?\d{2})$/.test(s) && !soloDia ? { timeZone: 'Europe/Madrid' } : {};
    const parte = (o: Intl.DateTimeFormatOptions) => d.toLocaleString('es-ES', { ...o, ...zona });
    return `${mayus(parte({ weekday: 'long' }))} ${parte({ day: 'numeric' })} de ${parte({ month: 'long' })}${soloDia ? '' : ` a las ${parte({ hour: '2-digit', minute: '2-digit' })}`}`;
}

export function deBolo(e: Doc<Event> | null): Vista | null {
    const dicho = texto(e?.title);
    if (!e || !dicho) return null;
    // «Bajista», a secas, no dice nada en un chat: «Se busca bajista»
    const titulo = e.para === 'grupo' && !/^(se )?(busc|necesit|falta)/i.test(dicho) ? `Se busca ${/^(DJ|PA)\b/.test(dicho) ? dicho : dicho.charAt(0).toLowerCase() + dicho.slice(1)}` : dicho;
    const dia = e.sinDia ? '' : cuando(e.date), sitio = ciudad(e.location), paga = euros(e.price);
    return {
        titulo, foto: primera(e.imageUrl),
        texto: linea(e.cubierto ? 'Ya está cubierto' : '', dia ? `${dia}${sitio ? ` en ${sitio}` : ''}` : sitio && `En ${sitio}`, paga && `Pagan ${paga}`, texto(e.description)),
    };
}

const LAPSO: Record<string, string> = { dia: ' al día', semana: ' a la semana', total: '' };
const TRATO: Record<string, [sale: string, yaNo: string]> = { venta: ['Se vende', 'Ya está vendido'], alquiler: ['Se alquila', 'Ya está alquilado'], prestamo: ['Se presta gratis', 'Ya está prestado'] };
export function deAnuncio(l: Doc<Listing> | null): Vista | null {
    const titulo = texto(l?.title), [sale, yaNo] = TRATO[texto(l?.type)] ?? TRATO.venta;
    if (!l || !titulo) return null;
    const sitio = ciudad(l.userLocation), libre = l.available !== false;
    const precio = libre && l.type !== 'prestamo' ? euros(l.price) : '', lapso = l.type === 'alquiler' ? LAPSO[texto(l.priceUnit) || 'dia'] ?? '' : '';
    return {
        titulo: precio ? `${titulo}, ${precio}${lapso}` : titulo, foto: primera(...(Array.isArray(l.images) ? l.images : [])),
        texto: linea(libre ? `${sale}${sitio ? ` en ${sitio}` : ''}` : yaNo, texto(l.description)),
    };
}

/** Lo que alguien pasa a sus músicos. No se dice cuál es: es de quien tiene el enlace */
export const DE_GRUPO: Record<'grupo' | 'bolo', Vista> = {
    grupo: { titulo: 'Te pasan un repertorio', texto: 'Los temas en orden, con su tono, su cejilla y sus acordes. Se abre sin cuenta.' },
    bolo: { titulo: 'Te pasan un bolo', texto: 'La hora, cómo llegar y los temas que se tocan. Se abre sin cuenta.' },
};
/** Si no hay nada que enseñar, la app (como index.html) */
export const LA_APP: Vista = { titulo: 'Musikeeo: la app de la música en directo', texto: 'Músicos, bandas, bolos, técnicos y equipo cerca de ti. Gratis y sin comisión.' };

const segura = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/** La página que leen: sin código, con lo justo. A una persona que caiga aquí, el enlace la lleva a la app */
export function pagina(v: Vista, ruta: string, dominio: string): string {
    const url = segura(`${dominio}${ruta}`), titulo = segura(v.titulo), dice = segura(v.texto), foto = segura(v.foto ? new URL(v.foto, dominio).href : `${dominio}/images/web/og.jpg`);
    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<meta name="description" content="${dice}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Musikeeo">
<meta property="og:locale" content="es_ES">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${dice}">
<meta property="og:image" content="${foto}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
<h1>${titulo}</h1>
<p>${dice}</p>
<p><a href="${segura(ruta)}?abrir=1">Abrir en Musikeeo</a></p>
</body>
</html>
`;
}
