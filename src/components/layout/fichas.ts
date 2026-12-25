// De lo que hay en la app a lo que enseña el buscador: cada cosa, con su cara y a dónde lleva.
import type { Fichable } from '../../lib/buscar';
import type { Artist, Event, Listing } from '../../types';
import type { ProviderConFoto, Sala } from '../../services/explorarService';
import { FALTAS } from '../../config/faltas';
import { objeto3dDeBolo } from '../../config/objetos3d';
import { esEjemplo } from '../../lib/ejemplo';
import { aDonde } from '../../lib/frase';
import { diaSemana, fechaDe, mesCorto, precioBolo } from '../bolos/tablon';

const ciudad = (s?: string) => (s || '').split(',')[0].trim();
const linea = (...xs: (string | undefined | null | false)[]) => xs.filter(Boolean).join(' · ');

export const fichaDeArtista = (a: Artist): Fichable => ({
    id: `artista_${a.id}`, tipo: 'artista', titulo: a.artistName, a: `/artist/${a.slug}`,
    foto: a.profilePhoto || a.coverPhoto,
    linea: linea(esEjemplo(a) && 'Ejemplo', ciudad(a.city), (a.genres || []).slice(0, 2).join(' y ')),
    campos: [[...(a.genres || []), ...(a.tags || [])].join(' '), a.city, a.bio],
});

export const fichaDeBolo = (e: Event): Fichable => {
    const f = e.sinDia ? null : fechaDe(e.date);
    return {
        id: `bolo_${e.id}`, tipo: 'bolo', titulo: e.title, a: `/eventos/${e.id}`, objeto: objeto3dDeBolo(e),
        linea: linea(f && `${diaSemana(f.d)} ${f.d.getDate()} ${mesCorto(f.d)}`, ciudad(e.location), precioBolo(e.price)),
        campos: [[e.type, ...(e.tags || [])].join(' '), e.location, e.organizerName, e.description],
    };
};

const TIPO: Record<string, string> = { venta: '', alquiler: 'alquiler', prestamo: 'préstamo' };
export const fichaDeAnuncio = (l: Listing): Fichable => ({
    id: `anuncio_${l.id}`, tipo: 'equipo', titulo: l.title, a: `/market/${l.id}`, foto: l.images?.[0],
    linea: linea(esEjemplo(l) && 'Ejemplo', l.type === 'prestamo' ? 'Préstamo' : precioBolo(l.price), l.type === 'alquiler' && TIPO.alquiler, ciudad(l.userLocation)),
    campos: [[l.category, TIPO[l.type]].join(' '), l.userLocation, l.description],
});

export const fichaDeTecnico = (p: ProviderConFoto): Fichable => ({
    id: `tecnico_${p.id}`, tipo: 'tecnico', titulo: p.businessName, a: `/profile/${p.userId}`, foto: p.photoURL,
    linea: linea(esEjemplo(p) && 'Ejemplo', ciudad(p.city) || (p.coverageAreas || [])[0], (p.services || []).slice(0, 2).join(' y ')),
    campos: [(p.services || []).join(' ') + ' tecnico', [p.city, ...(p.coverageAreas || [])].join(' ')],
});

export const fichaDeSala = (s: Sala): Fichable => ({
    id: `sala_${s.uid}`, tipo: 'sala', titulo: s.displayName, a: `/profile/${s.uid}`, foto: s.photoURL,
    linea: linea(esEjemplo(s) && 'Ejemplo', ciudad(s.location)), campos: ['sala promotor bar', s.location, s.bio],
});

/** Lo que siempre está: todo lo que se puede pedir y las pantallas de la app */
export const FICHAS_FIJAS: Fichable[] = [
    ...FALTAS.map((f): Fichable => ({ id: `falta_${f.id}`, tipo: 'categoria', titulo: f.varios, linea: f.tipo === 'equipo' ? 'En el mercado' : f.tipo === 'bolo' ? 'Los que hay abiertos' : undefined, objeto: f.objeto, a: aDonde({ falta: f.id }), campos: [[f.nombre, ...(f.dicho || [])].join(' ')] })),
    { id: 'p_bolos', tipo: 'pantalla', titulo: 'Mis bolos', linea: 'Los que vienen, con su hora, su set y quién va', a: '/mis-bolos', objeto: '/images/3d/calendario.webp', campos: ['fechas agenda bolos tus próximos'] },
    { id: 'p_mercado', tipo: 'pantalla', titulo: 'Mercado', linea: 'Compra, vende o alquila equipo', a: '/market', objeto: '/images/3d/etiqueta.webp', campos: ['anuncios segunda mano comprar vender alquilar tienda'] },
    { id: 'p_feed', tipo: 'pantalla', titulo: 'Feed', linea: 'Vídeos y fotos de quien toca', a: '/feed', objeto: '/images/3d/video.webp', campos: ['videos fotos publicaciones reels'] },
    { id: 'p_mapa', tipo: 'pantalla', titulo: 'Quién tienes cerca', linea: 'El mapa de tu zona, con quien anda por ahí', a: '/mapa', objeto: '/images/perfil/mapa.webp', campos: ['mapa zona cerca gente musikeers músicos'] },
    { id: 'p_rodrigo', tipo: 'pantalla', titulo: 'Rodrigo', linea: 'Le cuentas qué necesitas y te busca opciones', a: '/rodrigo', objeto: '/images/3d/microfono.webp', campos: ['ayuda ia asistente chat'] },
    { id: 'p_repertorios', tipo: 'pantalla', titulo: 'Repertorios', linea: 'Tus sets, ordenados y listos para tocar', a: '/cancionero?ver=repertorios', objeto: '/images/cancionero/repertorios.webp', campos: ['set setlist cancionero letras acordes'] },
    { id: 'p_calendario', tipo: 'pantalla', titulo: 'Tu calendario', linea: 'Marca los días que no puedes', a: '/panel/calendario', objeto: '/images/3d/calendario.webp', campos: ['disponibilidad fechas agenda bloquear'] },
    { id: 'p_publicar', tipo: 'pantalla', titulo: 'Publicar un bolo', linea: 'Buscas banda, DJ o técnico para una fecha', a: '/publicar', objeto: '/images/3d/escenario.webp', campos: ['crear publicar evento anunciar oferta'] },
    { id: 'p_vender', tipo: 'pantalla', titulo: 'Vender o alquilar equipo', linea: 'Lo publicas en un minuto', a: '/market/create', objeto: '/images/3d/altavoz.webp', campos: ['anuncio publicar mercado prestar'] },
    { id: 'p_ajustes', tipo: 'pantalla', titulo: 'Ajustes', linea: 'Tu cuenta y tus datos', a: '/panel/ajustes', objeto: '/images/perfil/ajustes.webp', campos: ['cuenta contraseña borrar nombre'] },
];

/** Tus canciones, de lo que ya hay en este aparato (sin cargar el Cancionero entero) */
export function cancionesDeAqui(uid: string | null): Fichable[] {
    try {
        const lista = JSON.parse(localStorage.getItem(`musikeeo-cancionero-v1:${uid ?? 'invitado'}`) || '[]');
        if (!Array.isArray(lista)) return [];
        return lista.filter(c => c && c.id && c.titulo).map((c): Fichable => ({
            id: `cancion_${c.id}`, tipo: 'cancion', titulo: c.titulo, a: `/cancionero/${c.id}`, foto: c.portada,
            objeto: '/images/cancionero/micro.webp',
            linea: linea(c.artista, c.version && `versión ${c.version}`, c.ficha?.tono && `en ${c.ficha.tono}`),
            campos: [c.artista, [...(c.ficha?.proyectos || []), c.ficha?.estilo, c.ficha?.canta, ...(c.ficha?.etiquetas || [])].filter(Boolean).join(' ')],
        }));
    } catch { return []; }
}
