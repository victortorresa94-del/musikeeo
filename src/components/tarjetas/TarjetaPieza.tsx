import { memo } from 'react';
import { useAbrirVisor } from '../../hooks/useAbrirVisor';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import type { Persona, Pieza } from '../../lib/oferta';
import type { Senal } from '../../lib/recomendador';
import type { Post } from '../../types';
import { Icono } from '../layout/iconos';
import { Foto } from './Foto';
import { FilaBolo, FilaSeBusca, TarjetaAnuncio, TarjetaBolo, TarjetaGente, TarjetaSala, TarjetaSeBusca } from './Tarjetas';

/** Una foto o un vídeo, en su cuadro. Al tocarlo se abre a pantalla completa */
const TarjetaPost = memo(function TarjetaPost({ p, prioridad, alAbrir }: { p: Post; prioridad?: boolean; alAbrir: () => void }) {
    const video = p.mediaType === 'video';
    return (
        <button type="button" onClick={alAbrir} aria-label={`${video ? 'Vídeo' : 'Foto'} de ${p.authorName}${p.caption ? `: ${p.caption.slice(0, 80)}` : ''}`} className="block w-full rounded-[18px]">
            <Foto src={video ? p.posterUrl : p.mediaUrl} figura={video ? '/images/3d/video.webp' : '/images/3d/corazon.webp'} clave={p.id} prioridad={prioridad} holgura="h-[56%] w-[56%]">
                {video && <span aria-hidden className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/55"><Icono n="feed" lleno className="h-[15px] w-[15px] text-white" /></span>}
            </Foto>
        </button>
    );
});

/** Lo que sea de Musikeeo, en la tarjeta que le toca */
export function TarjetaPieza({ p, uid, senal, prioridad, fila, dicho, elegida, alElegir }: {
    p: Pieza; uid?: string | null; senal?: (clave: string, s: Senal) => void; prioridad?: boolean;
    /** Los bolos, en fila (el móvil) */
    fila?: boolean;
    /** Lo que se dice encima de la foto, si no es lo de siempre */
    dicho?: string;
    elegida?: boolean; alElegir?: (g: Persona) => void;
}) {
    const postulaciones = useMisPostulaciones(), abre = useAbrirVisor(), abrir = () => senal?.(p.clave, p.tipo === 'gente' ? 'perfil' : 'abrir');
    switch (p.tipo) {
        case 'bolo': case 'nota': {
            const C = p.tipo === 'bolo' ? (fila ? FilaBolo : TarjetaBolo) : fila ? FilaSeBusca : TarjetaSeBusca;
            return <C e={p.e} mio={!!uid && p.e.organizerId === uid} estado={postulaciones.get(p.e.id)} dicho={dicho} prioridad={prioridad} alAbrir={abrir} />;
        }
        case 'gente': return <TarjetaGente g={p.g} mia={!!uid && p.g.uid === uid} prioridad={prioridad} elegida={elegida} alElegir={alElegir} alAbrir={abrir} />;
        case 'anuncio': return <TarjetaAnuncio l={p.l} mio={!!uid && p.l.userId === uid} sello={dicho} prioridad={prioridad} alAbrir={abrir} />;
        case 'sala': return <TarjetaSala s={p.s} prioridad={prioridad} />;
        case 'post': return <TarjetaPost p={p.p} prioridad={prioridad} alAbrir={() => { abrir(); abre(p.p.mediaType === 'video' ? 'reel' : 'foto', p.p.id); }} />;
    }
}
