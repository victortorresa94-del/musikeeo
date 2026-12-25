import type { Artist, Post } from '../../types';
import type { Objetivo } from '../../services/interaccionService';
import { idReelArtista } from '../../services/reelsReales';
import { esEjemplo } from '../../lib/ejemplo';
import { ciudadCorta, haceCuanto } from '../bolos/tablon';

/** Una publicación del Feed: lo que sube la gente y los vídeos de los artistas se ven igual */
export interface Publi {
    clave: string; objetivo: Objetivo;
    autor: string; foto?: string; a: string; linea: string;
    video: boolean; src: string; poster?: string; texto?: string;
    /** Con qué se abre a pantalla completa. Una ficha sin vídeo lleva a la ficha */
    abre?: { campo: 'reel' | 'foto'; id: string };
    compartir: string;
    /** Se le puede pedir para una fecha */
    pedir?: string;
    post?: Post;
}
export const publiDePost = (p: Post, artista?: Artist): Publi => ({
    clave: `post_${p.id}`, objetivo: { tipo: 'post', refId: p.id, duenioId: p.authorId }, autor: p.authorName, foto: p.authorPhoto, a: artista ? `/artist/${artista.slug}` : `/profile/${p.authorId}`,
    linea: [ciudadCorta(p.ciudad), haceCuanto(p.createdAt)].filter(Boolean).join(' · '), video: p.mediaType === 'video', src: p.mediaUrl, poster: p.posterUrl, texto: p.caption?.trim(),
    abre: { campo: p.mediaType === 'video' ? 'reel' : 'foto', id: p.id }, compartir: `/feed?${p.mediaType === 'video' ? 'reel' : 'foto'}=${p.id}`, pedir: artista ? `/artist/${artista.slug}?pedir=1` : undefined, post: p,
});
export const publiDeArtista = (a: Artist): Publi => ({
    clave: `artista_${a.id}`, objetivo: { tipo: 'artista', refId: a.id, duenioId: a.userId }, autor: a.artistName, foto: a.profilePhoto || a.coverPhoto, a: `/artist/${a.slug}`,
    linea: [esEjemplo(a) && 'Ejemplo', (a.genres || []).slice(0, 2).map((g, i) => i ? g.toLowerCase() : g).join(' y '), ciudadCorta(a.city)].filter(Boolean).join(' · '),
    video: !!a.clipUrl, src: a.clipUrl || a.coverPhoto || a.profilePhoto || '', poster: a.clipPoster || a.coverPhoto || a.profilePhoto, texto: a.bio?.replace(/\s+/g, ' ').trim(),
    abre: a.clipUrl ? { campo: 'reel', id: idReelArtista(a) } : undefined, compartir: `/artist/${a.slug}`, pedir: esEjemplo(a) ? undefined : `/artist/${a.slug}?pedir=1`,
});
/** Una de cada lista, por turnos */
export function trenzar<T>(...listas: T[][]): T[] {
    const sale: T[] = [];
    for (let i = 0; i < Math.max(0, ...listas.map(l => l.length)); i++) for (const l of listas) if (i < l.length) sale.push(l[i]);
    return sale;
}
