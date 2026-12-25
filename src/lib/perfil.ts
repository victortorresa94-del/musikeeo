// Tu perfil: quién te ha contestado, lo que le falta a tu ficha, lo que tienes publicado y lo que has
// guardado de otros. Sin React ni Firebase (scripts/oferta/perfil.test.ts).
import type { Event, Listing, Post, User, UserMode } from '../types';
import type { ApplicationWithApplicant } from '../services/applicationService';
import { contestar } from '../components/detalle-bolo/ficha';
import { deAnuncio, deBolo, dePost, type Pieza, type Seccion } from './oferta';
import type { Ficha } from './persona';
import { diasHasta } from './dias';
import { segun } from './texto';

// ─── Quién ha contestado ─────────────────────────────────────────────────────
export interface Contestado { e: Event; gente: ApplicationWithApplicant[] }

const cuando = (a: Pick<ApplicationWithApplicant, 'createdAt'>): number => { const c = a.createdAt as { seconds?: number } | null; return c?.seconds ?? 0; };

/** Por cada bolo, quién espera respuesta. Lo último que ha pasado, primero */
export function contestados(bolos: Event[], apps: ApplicationWithApplicant[]): Contestado[] {
    return bolos.filter(e => !e.cubierto).map(e => ({ e, gente: apps.filter(a => a.eventId === e.id && a.status === 'pending').sort((a, b) => cuando(b) - cuando(a)) }))
        .filter(x => x.gente.length).sort((a, b) => cuando(b.gente[0]) - cuando(a.gente[0]));
}

/** «Marc Soler se ha apuntado», «Marc Soler y Lucía se han apuntado», «Marc Soler y 2 más se han apuntado»; si lo que falta es una cosa, «Marc Soler: “Tengo una”» */
export function quienContesta({ e, gente }: Contestado): string {
    const nombre = (i: number) => gente[i].applicant?.displayName, mas = gente.length - 1, { cosa, tira } = contestar(e);
    const quien = `${nombre(0) || 'Alguien'}${mas === 1 && nombre(1) ? ` y ${nombre(1)}` : mas ? ` y ${mas} más` : ''}`;
    return cosa ? `${quien}: «${tira}»` : `${quien} se ${mas ? 'han' : segun(quien, 'ha', 'han')} apuntado`;
}
/** Lo que se dice encima de su foto */
export function cuantosContestan(e: Event, n: number): string | undefined {
    if (!n) return undefined;
    return contestar(e).cosa ? `${n} ${n === 1 ? 'respuesta' : 'respuestas'}` : `${n} ${n === 1 ? 'apuntado' : 'apuntados'}`;
}

// ─── Lo que le falta a tu ficha ──────────────────────────────────────────────
export const DONDE_EDITAR: Record<UserMode, string> = { musician: '/panel/perfil', organizer: '/panel/perfil-organizador', provider: '/panel/perfil-tecnico' };

export interface Pista { texto: string; boton: string; a: string; /** Sin esto no te encuentra nadie: es lo primero */ urge?: boolean }
/** Una cosa cada vez, la que más se nota */
export function pistaDe(f: Ficha | null, modo: UserMode, { conFicha, conPrecio = true }: { conFicha: boolean; conPrecio?: boolean }): Pista | null {
    const a = DONDE_EDITAR[modo];
    if (modo !== 'organizer' && !conFicha) return {
        texto: modo === 'musician' ? 'Todavía no sales en Musikeeo. Con tu ficha, quien busca lo que tocas te encuentra y te escribe.' : 'Todavía no sales en Musikeeo. Con tu ficha, quien necesita sonido, luces o equipo te encuentra y te escribe.',
        boton: 'Hacer mi ficha', a, urge: true,
    };
    if (!f) return null;
    if (!f.publica) return { texto: 'Tu ficha está en privado: solo la ves tú.', boton: 'Publicarla', a, urge: true };
    if (!f.fotos.length) return { texto: 'Te falta una foto. Mientras tanto, sale un dibujo.', boton: 'Poner mi foto', a };
    if (modo === 'musician' && !f.clip && !f.videos.length) return { texto: 'Te falta un vídeo tocando: así te escuchan antes de escribirte.', boton: 'Subir un vídeo', a: '/panel/multimedia' };
    if (modo !== 'organizer' && conPrecio && !f.precio) return { texto: 'Di desde cuánto sales y te escribirán sabiéndolo.', boton: 'Poner mi precio', a };
    return null;
}

// ─── Lo que tienes publicado y lo que te has guardado ───────────────────────
const yaPaso = (e: Event, hoy: Date) => !e.sinDia && diasHasta(hoy, e.date.slice(0, 10)) < 0;
export interface LoMio { bolos: Event[]; posts: Post[]; anuncios: Listing[] }

const grupos = (xs: [id: string, titulo: string, piezas: Pieza[]][]): Seccion[] => xs.filter(x => x[2].length).map(([id, titulo, piezas]) => ({ id, titulo, piezas }));
/** Lo tuyo: los bolos por fecha, los anuncios y los vídeos. Lo que ya pasó o ya no está, al final */
export function publicado({ bolos, posts, anuncios }: LoMio, hoy: Date): Seccion[] {
    const vivos = bolos.filter(e => !e.cubierto && !yaPaso(e, hoy)).sort((a, b) => a.date.localeCompare(b.date)), pasados = bolos.filter(e => !vivos.includes(e)).sort((a, b) => b.date.localeCompare(a.date));
    const hay = anuncios.filter(l => l.available !== false), idos = anuncios.filter(l => l.available === false);
    return grupos([
        ['bolos', 'Bolos', vivos.map(deBolo)], ['equipo', 'Anuncios', hay.map(deAnuncio)], ['posts', 'Vídeos y fotos', posts.map(dePost)],
        ['antes', 'De antes', [...pasados.slice(0, 8).map(deBolo), ...idos.slice(0, 4).map(deAnuncio)]],
    ]);
}
/** Lo de otros que te has guardado y sigue en pie */
export const guardado = ({ bolos, anuncios }: Pick<LoMio, 'bolos' | 'anuncios'>, hoy: Date): Seccion[] => grupos([
    ['bolos', 'Bolos', bolos.filter(e => !yaPaso(e, hoy)).sort((a, b) => a.date.localeCompare(b.date)).map(deBolo)], ['equipo', 'Equipo', anuncios.filter(l => l.available !== false).map(deAnuncio)],
]);

export const perfilDe = (u: User) => ({ uid: u.uid, displayName: u.displayName, photoURL: u.photoURL, primaryMode: u.primaryMode, location: u.location, bio: u.bio, genres: u.genres, createdAt: u.createdAt });
