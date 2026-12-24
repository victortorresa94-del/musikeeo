// Tu perfil es tu propia pared: lo que tienes colgado, quién ha contestado y lo que has guardado de
// otros. Aquí se junta todo, sin React ni Firebase (scripts/muro/perfil.test.ts).
import type { Event, Listing, Post, User, UserMode } from '../types';
import type { ApplicationWithApplicant } from '../services/applicationService';
import { contestar } from '../components/detalle-bolo/ficha';
import { piezasDe, type Hueco, type Pieza, type Seccion } from './muro';
import type { Ficha } from './persona';
import { diasHasta } from './portada';

// ─── Quién ha contestado ─────────────────────────────────────────────────────
export interface Contestado { e: Event; gente: ApplicationWithApplicant[] }

const cuando = (a: Pick<ApplicationWithApplicant, 'createdAt'>): number => { const c = a.createdAt as { seconds?: number } | null; return c?.seconds ?? 0; };

/** Por cada papel, quién espera respuesta. Lo último que ha pasado, primero */
export function contestados(bolos: Event[], apps: ApplicationWithApplicant[]): Contestado[] {
    return bolos.filter(e => !e.cubierto).map(e => ({ e, gente: apps.filter(a => a.eventId === e.id && a.status === 'pending').sort((a, b) => cuando(b) - cuando(a)) }))
        .filter(x => x.gente.length).sort((a, b) => cuando(b.gente[0]) - cuando(a.gente[0]));
}

/** «Marc Soler se ha apuntado», «Marc Soler y Lucía se han apuntado», «Marc Soler y 2 más se han apuntado»; si lo que falta es una cosa, «Marc Soler: “Tengo una”» */
export function quienContesta({ e, gente }: Contestado): string {
    const nombre = (i: number) => gente[i].applicant?.displayName, mas = gente.length - 1, { cosa, tira } = contestar(e);
    const quien = `${nombre(0) || 'Alguien'}${mas === 1 && nombre(1) ? ` y ${nombre(1)}` : mas ? ` y ${mas} más` : ''}`;
    return cosa ? `${quien}: «${tira}»` : `${quien} ${mas ? 'se han' : 'se ha'} apuntado`;
}
/** Lo que se pega encima del papel */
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
        texto: modo === 'musician' ? 'Todavía no sales en el muro. Con tu ficha, quien busca lo que tocas te encuentra y te escribe.' : 'Todavía no sales en el muro. Con tu ficha, quien necesita sonido, luces o equipo te encuentra y te escribe.',
        boton: 'Hacer mi ficha', a, urge: true,
    };
    if (!f) return null;
    if (!f.publica) return { texto: 'Tu ficha está en privado: solo la ves tú.', boton: 'Publicarla', a, urge: true };
    if (!f.fotos.length) return { texto: 'Te falta una foto. Mientras tanto, en el muro sale un muñeco.', boton: 'Poner mi foto', a };
    if (modo === 'musician' && !f.clip && !f.videos.length) return { texto: 'Te falta un vídeo tocando: así te escuchan antes de escribirte.', boton: 'Subir un vídeo', a: '/panel/multimedia' };
    if (modo !== 'organizer' && conPrecio && !f.precio) return { texto: 'Di desde cuánto sales y te escribirán sabiéndolo.', boton: 'Poner mi precio', a };
    return null;
}

// ─── La pared ────────────────────────────────────────────────────────────────
const yaPaso = (e: Event, hoy: Date) => diasHasta(hoy, e.date.slice(0, 10)) < 0;
export interface LoMio { bolos: Event[]; posts: Post[]; anuncios: Listing[]; guardados: { bolos: Event[]; anuncios: Listing[] } }

const HUECOS: Record<UserMode, Hueco[]> = { musician: ['grupo', 'equipo', 'bolo'], organizer: ['bolo', 'grupo', 'equipo'], provider: ['equipo', 'grupo', 'bolo'] };

/** Lo que está colgado, lo guardado de otros y lo que ya se descolgó. Con la pared vacía, los papeles por escribir */
export function miPared({ bolos, posts, anuncios, guardados }: LoMio, hoy: Date, modo: UserMode = 'musician'): Seccion[] {
    const vivos = bolos.filter(e => !e.cubierto && !yaPaso(e, hoy)).sort((a, b) => a.date.localeCompare(b.date)), pasados = bolos.filter(e => !vivos.includes(e)).sort((a, b) => b.date.localeCompare(a.date));
    const mias = piezasDe({ bolos: vivos, posts, anuncios: anuncios.filter(l => l.available !== false) }), quedan = Math.max(0, 3 - mias.length);
    const huecos = HUECOS[modo].slice(0, quedan).map((hueco): Pieza => ({ tipo: 'invita', clave: `invita_${hueco}`, hueco }));
    const deOtros = piezasDe({ bolos: guardados.bolos.filter(e => !yaPaso(e, hoy)), posts: [], anuncios: guardados.anuncios }), viejas = piezasDe({ bolos: pasados.slice(0, 6), posts: [], anuncios: anuncios.filter(l => l.available === false).slice(0, 4) });
    return [
        { id: 'colgado', titulo: mias.length ? 'Lo que tienes colgado' : 'Tu pared está por estrenar', piezas: [...mias, ...huecos], protagonista: mias.length + huecos.length <= 5 },
        ...(deOtros.length ? [{ id: 'guardado', titulo: 'Lo que te has guardado', piezas: deOtros, protagonista: deOtros.length <= 5 }] : []),
        ...(viejas.length ? [{ id: 'viejo', titulo: 'Lo que ya descolgaste', piezas: viejas }] : []),
    ];
}

/** Lo que se sabe de ti antes de que llegue tu ficha */
export const perfilDe = (u: User) => ({ uid: u.uid, displayName: u.displayName, photoURL: u.photoURL, primaryMode: u.primaryMode, location: u.location, bio: u.bio, genres: u.genres, createdAt: u.createdAt });
