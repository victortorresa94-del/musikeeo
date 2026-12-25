import { useState } from 'react';
import { conPuntos } from '../../lib/texto';
import type { Reel } from '../../types/reels';
import { VideoSolo } from '../feed/VideoSolo';
import { Icono } from '../layout/iconos';
import { Sello } from './Foto';

/** Un vídeo de pie, sin sonido hasta que se abre */
export function TarjetaVideo({ r, likes = 0, alAbrir }: { r: Reel; likes?: number; alAbrir: () => void }) {
    const [falla, setFalla] = useState(false);
    return (
        <button type="button" onClick={alAbrir} className="group relative block aspect-[9/16] w-full overflow-hidden rounded-[18px] bg-[#17171B] text-left">
            {r.thumbnailUrl && <img src={r.thumbnailUrl} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />}
            {!falla && <VideoSolo src={r.videoUrl} poster={r.thumbnailUrl} onFallo={() => setFalla(true)} className="absolute inset-0 h-full w-full object-cover" />}
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
            {r.ejemplo && <Sello>Ejemplo</Sello>}
            <span className="absolute inset-x-3 bottom-3 block text-white">
                <span className="line-clamp-2 text-[15px] font-bold leading-tight md:text-[16px]"><span className="sr-only">Ver el vídeo de </span>{r.authorName}</span>
                {likes > 0 && <span className="mt-1 flex items-center gap-1 text-[13px] font-semibold"><Icono n="corazon" lleno className="h-[15px] w-[15px]" />{conPuntos(likes)}<span className="sr-only"> me gusta</span></span>}
            </span>
        </button>
    );
}
