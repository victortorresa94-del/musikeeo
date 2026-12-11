// Canciones repetidas en el cancionero (11-dic-2026, Víctor: «eliminar canciones duplicadas»).
// Sin React ni Firebase: encuentra los grupos de la misma canción, elige la que se queda y calcula
// cómo quedan los repertorios, listas, tareas y versiones si se juntan. Nada se borra aquí
import { claveTitulo } from './buscarCanciones';
import { unirFichas } from './biblioteca';
import { unirNotas } from './notas';
import type { Cancion, Lista, Repertorio, Tarea } from '../types/cancionero';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').replace(/\s+/g, ' ').trim();
const sinArticulo = (s: string) => norm(s).replace(/^(?:the|los|las|el|la|les|els) /, '');

export interface GrupoDuplicadas {
    clave: string;
    canciones: Cancion[];       // la primera es la que se propone dejar
}

// Cuánto tiene una canción: lo que más pesa es la letra y los acordes, luego la ficha y lo demás
export function pesoCancion(c: Cancion, enRepertorios = 0): number {
    const lineas = c.texto.split('\n').filter(l => l.trim()).length;
    const ficha = c.ficha ? Object.values(c.ficha).filter(v => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)).length : 0;
    return Math.min(lineas, 200) * 10
        + ficha * 4
        + (c.favorita ? 30 : 0)
        + enRepertorios * 25
        + (c.notas ? 8 : 0)
        + (c.portada ? 3 : 0) + (c.bpm ? 3 : 0) + (c.duracion ? 3 : 0) + (c.spotify ? 2 : 0) + (c.youtube ? 2 : 0);
}

// En cuántos repertorios sale cada canción
export function vecesEnRepertorios(repertorios: Repertorio[]): Map<string, number> {
    const veces = new Map<string, number>();
    for (const r of repertorios) for (const id of new Set([...r.canciones, ...(r.extras ?? [])])) veces.set(id, (veces.get(id) ?? 0) + 1);
    return veces;
}

// Los grupos de la misma canción: mismo título (sin «(Remastered)», acentos ni mayúsculas), misma
// versión (tu versión «Víctor» no es una repetida de la original) y mismo artista. Una sin artista
// se junta con las que lo tienen solo si en ese título hay un único artista (si hay dos, «Hoy» de
// Gloria Estefan y «Hoy» de otro, no se sabe de cuál es y se deja)
export function buscarDuplicadas(canciones: Cancion[], repertorios: Repertorio[] = []): GrupoDuplicadas[] {
    const veces = vecesEnRepertorios(repertorios);
    const porTitulo = new Map<string, Cancion[]>();
    for (const c of canciones) {
        const t = claveTitulo(c.titulo) || norm(c.titulo);
        if (!t) continue;
        const k = `${t}|${norm(c.version ?? '')}`;
        const lista = porTitulo.get(k);
        if (lista) lista.push(c); else porTitulo.set(k, [c]);
    }
    const grupos: GrupoDuplicadas[] = [];
    for (const [k, lista] of porTitulo) {
        if (lista.length < 2) continue;
        const porArtista = new Map<string, Cancion[]>();
        const sinArtista: Cancion[] = [];
        for (const c of lista) {
            const a = sinArticulo(c.artista);
            if (!a) { sinArtista.push(c); continue; }
            const ya = porArtista.get(a);
            if (ya) ya.push(c); else porArtista.set(a, [c]);
        }
        const juntos: [string, Cancion[]][] = [...porArtista];
        if (sinArtista.length) {
            if (juntos.length === 1) juntos[0][1].push(...sinArtista);
            else if (juntos.length === 0) juntos.push(['', sinArtista]);
        }
        for (const [a, cs] of juntos) {
            if (cs.length < 2) continue;
            const orden = [...cs].sort((x, y) =>
                pesoCancion(y, veces.get(y.id)) - pesoCancion(x, veces.get(x.id))
                || y.actualizadaEn.localeCompare(x.actualizadaEn));
            grupos.push({ clave: `${k}|${a}`, canciones: orden });
        }
    }
    return grupos.sort((x, y) => x.canciones[0].titulo.localeCompare(y.canciones[0].titulo, 'es'));
}

// La que se queda, con lo que le falte cogido de las otras (portada, tempo, ficha, notas…). Su
// letra y sus ajustes no se tocan; solo si no tiene letra se le pone la más larga de las otras
export function juntarEnUna(queda: Cancion, otras: Cancion[], ahora: string): Cancion {
    let c: Cancion = { ...queda };
    for (const o of otras) {
        c = {
            ...c,
            artista: c.artista || o.artista,
            ficha: unirFichas(o.ficha, c.ficha),
            notas: unirNotas(c.notas, o.notas),
            portada: c.portada ?? o.portada,
            duracion: c.duracion ?? o.duracion,
            muestra: c.muestra ?? o.muestra,
            bpm: c.bpm ?? o.bpm,
            spotify: c.spotify ?? o.spotify,
            youtube: c.youtube ?? o.youtube,
            favorita: c.favorita || o.favorita || undefined,
        };
    }
    if (!c.texto.trim()) {
        const larga = [...otras].sort((a, b) => b.texto.length - a.texto.length)[0];
        if (larga?.texto.trim()) c = { ...c, texto: larga.texto, ajustes: larga.ajustes };
    }
    if (!c.notas) delete c.notas;
    if (!c.favorita) delete c.favorita;
    return { ...c, actualizadaEn: ahora };
}

// Cambia ids por el que se queda, sin repetir y sin perder el orden (se queda el primer sitio)
function cambiarIds(ids: string[], cambio: Map<string, string>): string[] {
    const vistos = new Set<string>();
    const fuera: string[] = [];
    for (const id of ids) {
        const nuevo = cambio.get(id) ?? id;
        if (vistos.has(nuevo)) continue;
        vistos.add(nuevo);
        fuera.push(nuevo);
    }
    return fuera;
}
const iguales = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export interface PlanJuntar {
    guardar: Cancion[];         // las que se quedan (con lo juntado) y las versiones que apuntaban a una que se va
    borrar: string[];
    repertorios: Repertorio[];  // solo los que cambian
    listas: Lista[];
    tareas: Tarea[];
}

// Juntar esos grupos: queda la primera de cada uno (o la elegida en `quedan`)
export function planJuntar(
    grupos: { canciones: Cancion[]; queda?: string }[],
    todo: { canciones: Cancion[]; repertorios: Repertorio[]; listas: Lista[]; tareas: Tarea[] },
    ahora = new Date().toISOString(),
): PlanJuntar {
    const cambio = new Map<string, string>();
    const guardar = new Map<string, Cancion>();
    for (const g of grupos) {
        const queda = g.canciones.find(c => c.id === g.queda) ?? g.canciones[0];
        const otras = g.canciones.filter(c => c.id !== queda.id);
        if (!otras.length) continue;
        otras.forEach(o => cambio.set(o.id, queda.id));
        guardar.set(queda.id, juntarEnUna(queda, otras, ahora));
    }
    // Versiones hechas de una que se va: ahora salen de la que se queda
    for (const c of todo.canciones) {
        if (!c.original || cambio.has(c.id)) continue;
        const nuevo = cambio.get(c.original);
        if (nuevo) guardar.set(c.id, { ...(guardar.get(c.id) ?? c), original: nuevo, actualizadaEn: ahora });
    }
    const repertorios: Repertorio[] = [];
    for (const r of todo.repertorios) {
        const canciones = cambiarIds(r.canciones, cambio);
        const enSet = new Set(canciones);
        const extras = r.extras && cambiarIds(r.extras, cambio).filter(id => !enSet.has(id));
        if (iguales(canciones, r.canciones) && (!r.extras || iguales(extras!, r.extras))) continue;
        repertorios.push({ ...r, canciones, ...(r.extras ? { extras } : {}), actualizadaEn: ahora });
    }
    const listas: Lista[] = [];
    for (const l of todo.listas) {
        const canciones = cambiarIds(l.canciones, cambio);
        if (!iguales(canciones, l.canciones)) listas.push({ ...l, canciones, actualizadaEn: ahora });
    }
    const tareas = todo.tareas
        .filter(t => t.cancionId && cambio.has(t.cancionId))
        .map(t => ({ ...t, cancionId: cambio.get(t.cancionId!)!, actualizadaEn: ahora }));
    return { guardar: [...guardar.values()], borrar: [...cambio.keys()], repertorios, listas, tareas };
}
