import { artistaNuevo } from '../lib/miFicha';
import { deAnuncio, deBolo, deGente, deSala, OFERTA_VACIA, personaDe, personaDeTecnico, type DatosOferta, type Pieza } from '../lib/oferta';
import { enTexto } from '../lib/dias';
import { esSala } from '../lib/persona';
import { leerRespuesta, loDicho, type FichaEscrita, type Hallazgo, type Respuesta, type Turno } from '../lib/rodrigo';
import { visto } from '../lib/vistos';
import type { Artist, User } from '../types';
import { anuncioService } from './anuncioService';
import { generateSlug, getArtistBySlug, getArtistByUserId } from './artistService';
import { eventService } from './eventService';
import { explorarService, type ProviderConFoto } from './explorarService';
import { guardarMiFicha, leerMiFicha } from './fichaService';
import { getProviderByUserId } from './providerService';
import { userService } from './userService';

// Rodrigo: preguntarle, traer de verdad lo que dice haber visto y publicar la ficha que deja escrita.

export class SinRespuesta extends Error {
    /** Ha preguntado demasiado seguido */
    muchas: boolean;
    constructor(muchas = false) { super(muchas ? 'Demasiadas preguntas seguidas' : 'Rodrigo no contesta'); this.muchas = muchas; }
}

export async function preguntarle(mensaje: string, antes: Turno[], hoy: Date): Promise<Respuesta & { crudo: string }> {
    // AbortSignal.timeout no está en los iPhone de antes de 2022
    const corta = new AbortController(), reloj = window.setTimeout(() => corta.abort(), 30_000);
    try {
        const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: corta.signal, body: JSON.stringify({ message: mensaje.slice(0, 1000), history: loDicho(antes), hoy: enTexto(hoy) }) });
        if (r.status === 429) throw new SinRespuesta(true);
        const crudo = r.ok ? ((await r.json()) as { content?: string }).content?.trim() : '';
        if (!crudo) throw new SinRespuesta();
        return { ...leerRespuesta(crudo, hoy), crudo };
    } catch (e) {
        throw e instanceof SinRespuesta ? e : new SinRespuesta();
    } finally { window.clearTimeout(reloj); }
}

/** Todo lo que hay publicado. Lo que no se pueda leer, falta y ya está */
export async function loQueHay(): Promise<DatosOferta> {
    const nada = <T,>() => [] as T[];
    const [bolos, artistas, tecnicos, salas, anuncios] = await Promise.all([
        eventService.getUpcomingEvents().catch(nada<DatosOferta['bolos'][number]>), explorarService.artistas().catch(nada<DatosOferta['artistas'][number]>), explorarService.tecnicos().catch(nada<DatosOferta['tecnicos'][number]>),
        explorarService.salas().catch(nada<DatosOferta['salas'][number]>), explorarService.anuncios().catch(nada<DatosOferta['anuncios'][number]>),
    ]);
    return { ...OFERTA_VACIA, bolos, artistas, tecnicos, salas: salas.filter(esSala), anuncios };
}

// ─── Lo que dice haber visto, de verdad ──────────────────────────────────────
const traidas = new Map<string, Pieza | null>();
export const traida = (a: string) => traidas.get(a);
/** Lo busca en la base. Lo que no existe, ya no está o ya pasó no se enseña */
export async function traer(hallazgos: Hallazgo[], hoy: Date): Promise<Hallazgo[]> {
    await Promise.all(hallazgos.map(async ({ a }) => {
        if (traidas.has(a)) return;
        // Sin red no se apunta: la próxima vez se vuelve a mirar
        try { traidas.set(a, await buscar(a, hoy)); } catch (e) { console.error('No se ha podido traer', a, e); }
    }));
    return hallazgos.filter(h => traidas.get(h.a));
}
async function buscar(a: string, hoy: Date): Promise<Pieza | null> {
    const [, que, clave] = a.split('/');
    if (que === 'eventos') {
        const e = visto('bolo', clave) ?? await eventService.getEventById(clave);
        return e && !e.cubierto && String(e.date).slice(0, 10) >= enTexto(hoy) ? deBolo(e) : null;
    }
    if (que === 'market') {
        const l = visto('anuncio', clave) ?? await anuncioService.leer(clave);
        return l && l.available !== false ? deAnuncio(l) : null;
    }
    if (que === 'artist') {
        const x = visto('artista', clave) ?? await getArtistBySlug(clave);
        return x?.isPublic ? deGente(personaDe(x)) : null;
    }
    const t = visto('tecnico', clave) ?? await getProviderByUserId(clave) as ProviderConFoto | null;
    if (t?.isPublic) return deGente(personaDeTecnico(t));
    const x = visto('artista', clave) ?? await getArtistByUserId(clave);
    if (x?.isPublic) return deGente(personaDe(x));
    const s = visto('sala', clave) ?? await userService.getPublicProfile(clave);
    return s?.displayName ? deSala(s) : null;
}

// ─── La ficha que deja escrita ───────────────────────────────────────────────
/** La publica (o cambia la que ya tienes). Devuelve su dirección */
export async function colgarFicha(f: FichaEscrita, uid: string, perfil: User | null): Promise<string> {
    const papeles = await leerMiFicha(uid, 'musico'), antes = papeles.artista;
    const parche: Partial<Artist> = {
        artistName: f.nombre.slice(0, 80), isPublic: true, ...(f.que.length ? { tags: f.que.slice(0, 4) } : {}), ...(f.estilos.length ? { genres: f.estilos.slice(0, 5) } : {}),
        ...(f.ciudad ? { city: f.ciudad } : {}), ...(f.bio ? { bio: f.bio } : {}), ...(f.desde ? { priceFrom: f.desde } : {}),
        ...(!antes?.profilePhoto && perfil?.photoURL ? { profilePhoto: perfil.photoURL } : {}),
    };
    const queda = { ...(antes ?? artistaNuevo(uid, { slug: generateSlug(f.nombre || 'artista') })), ...parche };
    await guardarMiFicha(uid, 'musico', !!antes, { ...papeles, artista: queda }, parche);
    // Quien entró como sala o como técnico, desde ahora también toca
    if (perfil && !perfil.activeModes?.musician) await userService.activateMode(uid, 'musician').catch(e => console.error('No se ha activado el modo músico', e));
    return `/artist/${queda.slug}`;
}
/** ¿Ya tiene una ficha? Para avisar de que se va a cambiar */
export const tieneFicha = (uid: string) => getArtistByUserId(uid).then(a => a?.artistName ?? '').catch(() => '');
