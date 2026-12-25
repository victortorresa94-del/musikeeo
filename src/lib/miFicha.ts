// Tu ficha, retocada donde se lee. Aquí, las palabras que se rodean, lo que aún falta y cómo se pasa lo
// que escribes a lo que se guarda. Sin React ni Firebase (scripts/app/miFicha.test.ts).
import type { Artist, RedesArtista, ServicePackage } from '../types';
import type { ProviderConFoto } from '../services/explorarService';
import { norm } from '../components/bolos/tablon';
import { esBanda, EN_BLANCO, rolDe, type Palabra, type Rol } from './miPase';
import type { Ficha } from './persona';

/** Qué ficha se retoca: en cada una se guardan cosas distintas */
export type Cara = 'musico' | 'tecnico' | 'sala';
export const CARA_DE = { musician: 'musico', provider: 'tecnico', organizer: 'sala' } as const satisfies Record<string, Cara>;

/** La lista de estilos dice «Latin»; aquí se habla en castellano y es la misma palabra */
const clave = (t: string) => norm(t).replace(/^latin$/, 'latino');
export const comoSeDice = (estilo: string) => clave(estilo) === 'latino' ? 'latino' : /^(R&B|DJ)/.test(estilo) ? estilo : estilo.toLowerCase();
const igual = (a: string, b: string) => clave(a) === clave(b);
export const rodeada = (puestas: string[], palabra: string) => puestas.some(x => igual(x, palabra));
/** Rodear una palabra o borrarle el redondel. Pasado el tope, se borra la primera */
export function rodear(puestas: string[], palabra: string, max: number): string[] {
    if (rodeada(puestas, palabra)) return puestas.filter(x => !igual(x, palabra));
    return [...puestas, palabra].slice(-Math.max(max, puestas.length));
}

/** De qué rol son las palabras que se le ofrecen. Quien busca música para su fiesta no es una sala */
export function rolDeCara(cara: Cara, puestas: string[] = []): Rol {
    if (cara === 'musico') return 'musico';
    if (cara === 'tecnico') return rodeada(puestas, 'Tienda') ? 'tienda' : 'tecnico';
    const de = (r: Rol) => rolDe(r)!.palabras.some(p => rodeada(puestas, p.guarda));
    return de('cliente') && !de('sala') ? 'cliente' : 'sala';
}
/** Las que se ofrecen y, detrás, las que puso a mano */
export function palabrasPara(rol: Rol, puestas: string[]): Palabra[] {
    const de = rolDe(rol)!.palabras;
    return [...de, ...puestas.filter(x => !de.some(p => igual(p.guarda, x)) && !igual(x, 'Tienda')).map(x => ({ dice: x, guarda: x }))];
}
/** «Somos» o «Soy» */
export const sonVarios = (tags: string[], musicos = 0) => musicos > 1 || esBanda({ ...EN_BLANCO, rol: 'musico', que: tags });

// ─── La carta ────────────────────────────────────────────────────────────────
export const platoNuevo = (name = '', id = `p_${Date.now().toString(36)}`): ServicePackage => ({ id, name, description: '', price: 0, currency: 'EUR', duration: 0, isActive: true });
/** Lo más barato de la carta: lo que sale en las tarjetas como «desde» */
export function desdeDe(carta: ServicePackage[]): number | undefined {
    const ps = carta.filter(p => p.isActive !== false && p.price > 0).map(p => p.price);
    return ps.length ? Math.min(...ps) : undefined;
}
/** Quien solo tiene un «desde» lo ve como un plato más: así lo puede cambiar */
export function cartaDe(a: { packages?: ServicePackage[]; priceFrom?: number } | null | undefined): ServicePackage[] {
    const ps = Array.isArray(a?.packages) ? a.packages : [];
    return ps.length || !a?.priceFrom ? ps : [{ ...platoNuevo('Un bolo', 'desde'), price: a.priceFrom }];
}
/** Lo que se suele cobrar, para no empezar de cero */
export const PLATOS: Record<Rol, string[]> = {
    musico: ['Concierto en sala', 'Boda', 'Fiesta privada', 'Un pase de una hora'],
    tecnico: ['Técnico de sala', 'Sonido para 150 personas', 'Luces', 'Un día de estudio'],
    tienda: ['Alquiler de equipo', 'Puesta a punto', 'Clase de prueba'],
    sala: [], cliente: [],
};
/** «1.200 €» → 1200 */
export const cifraDe = (t: string) => Math.min(99_999, Number(t.replace(/\D/g, '')) || 0);

// ─── Los enlaces ─────────────────────────────────────────────────────────────
const direccion = (t: string): URL | null => { try { return t.trim() ? new URL(/^https?:\/\//i.test(t.trim()) ? t.trim() : `https://${t.trim()}`) : null; } catch { return null; } };
/** Un vídeo suelto de YouTube o Vimeo. Un canal entero no vale: se ve una cosa, no una lista */
export function videoDe(t: string): { url: string; platform: 'youtube' | 'vimeo' } | null {
    const u = direccion(t), h = u?.hostname.replace(/^(www|m|music|player)\./, '');
    if (!u || !h) return null;
    const id = h === 'youtu.be' ? u.pathname.slice(1) : h === 'youtube.com' ? u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1] : undefined;
    if (id && /^[\w-]{6,}$/.test(id)) return { url: `https://www.youtube.com/watch?v=${id}`, platform: 'youtube' };
    const v = h === 'vimeo.com' ? u.pathname.match(/(\d{6,})/)?.[1] : undefined;
    return v ? { url: `https://vimeo.com/${v}`, platform: 'vimeo' } : null;
}
/** La carátula de un vídeo de YouTube; de los demás no se puede saber sin preguntar fuera */
export const caratulaDe = (url: string) => { const v = videoDe(url); return v?.platform === 'youtube' ? `https://i.ytimg.com/vi/${v.url.split('v=')[1]}/hqdefault.jpg` : undefined; };
/** El reproductor, sin cookies y sin vídeos de otros al acabar */
export function reproductorDe(url: string): string | null {
    const v = videoDe(url);
    return !v ? null : v.platform === 'youtube' ? `https://www.youtube-nocookie.com/embed/${v.url.split('v=')[1]}?autoplay=1&rel=0&playsinline=1` : `https://player.vimeo.com/video/${v.url.split('/').pop()}?autoplay=1&dnt=1`;
}
const PAGINA_DE: Partial<Record<keyof RedesArtista, (nombre: string) => string>> = {
    instagram: n => `instagram.com/${n}`, youtube: n => `youtube.com/@${n}`, tiktok: n => `tiktok.com/@${n}`, soundcloud: n => `soundcloud.com/${n}`, bandcamp: n => `${n}.bandcamp.com`, facebook: n => `facebook.com/${n}`,
};
/** «@tunombre», «tunombre», «instagram.com/tunombre» o el enlace entero: siempre se guarda el enlace */
export function enlaceDeRed(red: keyof RedesArtista, escrito: string): string | undefined {
    const t = escrito.trim(), pagina = PAGINA_DE[red];
    if (!t || /^https?:\/\//i.test(t)) return t || undefined;
    const esNombre = !!pagina && (t.startsWith('@') || !t.includes('/') && !t.toLowerCase().includes(`${red}.com`));
    return `https://${esNombre ? pagina(t.replace(/^@/, '').replace(/\s+/g, '')) : t}`;
}
/** Tu página de Spotify, venga como venga copiada */
export function spotifyDe(t: string): string | null {
    const uri = t.trim().match(/^spotify:(artist|album|track|playlist):([A-Za-z0-9]{10,})$/), u = uri ? null : direccion(t);
    const m = uri ?? (u?.hostname === 'open.spotify.com' ? u.pathname.match(/^\/(?:intl-[a-z]+\/)?(artist|album|track|playlist)\/([A-Za-z0-9]{10,})/) : null);
    return m ? `https://open.spotify.com/${m[1]}/${m[2]}` : null;
}
/** Una lista escrita con comas: «Mesa X32, 4 altavoces» */
export const deComas = (t: string) => [...new Set(t.split(',').map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean))].slice(0, 12);

// ─── Lo que falta ────────────────────────────────────────────────────────────
export interface Falta { id: 'foto' | 'que' | 'precio' | 'bio'; dice: string }
/** Lo que aún no se ha dicho, en el orden en que más ayuda */
export function loQueFalta(f: Ficha, cara: Cara, que: string[], bio = f.bio): Falta[] {
    const v = f.varios;
    return [
        ...(que.length ? [] : [{ id: 'que' as const, dice: cara === 'musico' ? 'qué tocas' : cara === 'tecnico' ? 'qué haces' : 'qué organizas' }]),
        ...(f.fotos.length ? [] : [{ id: 'foto' as const, dice: 'una foto' }]),
        ...(f.precio || cara === 'sala' ? [] : [{ id: 'precio' as const, dice: v ? 'lo que cobráis' : 'lo que cobras' }]),
        ...(bio.trim() ? [] : [{ id: 'bio' as const, dice: cara === 'sala' ? 'contar cómo es' : v ? 'contar quiénes sois' : 'contar quién eres' }]),
    ];
}

// ─── La primera vez ──────────────────────────────────────────────────────────
/** Sin publicar hasta que se diga: nadie sale en las listas por abrir una pantalla */
export const artistaNuevo = (uid: string, x: Partial<Artist>, ahora = new Date().toISOString()): Artist => ({
    id: `artist_${uid}`, slug: '', userId: uid, artistName: '', isVerified: false, city: '', country: 'España', bio: '', genres: [], tags: [], rating: 0, reviewCount: 0, gigsCompleted: 0,
    packages: [], multimedia: { videos: [], photos: [] }, availability: [], isPublic: false, profileCompleteness: 0, createdAt: ahora, updatedAt: ahora, ...x,
});
export const proveedorNuevo = (uid: string, x: Partial<ProviderConFoto>, ahora = new Date().toISOString()): ProviderConFoto => ({
    id: `prov_${uid}`, userId: uid, businessName: '', providerType: 'freelance', services: [], equipmentTypes: [], coverageAreas: [], isPublic: false, createdAt: ahora, ...x,
});
