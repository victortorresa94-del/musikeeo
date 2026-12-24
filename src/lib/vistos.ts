import type { Artist, Event, Listing } from '../types';
import type { ProviderConFoto, Sala } from '../services/explorarService';

// Lo que ya se ha leído en alguna lista. Al abrirlo, su ficha sale al momento con lo que se sabe y lo
// demás va llegando: así un papel del muro puede viajar hasta su ficha sin pasar por una pantalla en blanco.
interface Cosas { bolo: Event; anuncio: Listing; artista: Artist; tecnico: ProviderConFoto; sala: Sala }

const vistos = new Map<string, unknown>();

/** `claves`: por qué se le busca luego (un artista, por su dirección y por su cuenta) */
export function recuerda<K extends keyof Cosas>(que: K, cosas: Cosas[K][], claves: (c: Cosas[K]) => (string | undefined)[]): Cosas[K][] {
    for (const c of cosas) for (const k of claves(c)) if (k) vistos.set(`${que}/${k}`, c);
    return cosas;
}
export const visto = <K extends keyof Cosas>(que: K, clave?: string): Cosas[K] | undefined => clave ? vistos.get(`${que}/${clave}`) as Cosas[K] | undefined : undefined;
export const olvida = (que: keyof Cosas, clave: string) => { vistos.delete(`${que}/${clave}`); };

// Al colgar, cambiar o quitar algo, lo que las listas tenían leído ya no vale: la próxima vez, de verdad
let cambios = 0;
export const haCambiado = () => { cambios++; };
export const cuantosCambios = () => cambios;
