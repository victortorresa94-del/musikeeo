import { useState, type FormEvent } from 'react';
import type { ArtistMultimedia } from '../../types';
import { caratulaDe, spotifyDe, videoDe } from '../../lib/miFicha';
import { cn } from '../../lib/utils';
import { Caratula } from '../ficha/Videos';
import { ENTRADA, GRIS, MAL } from '../ui/estilos';
import { CAMPO_FILA } from '../ui/filitas';

const FILA = 'grid min-h-[76px] grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-2.5 md:px-5';
const Quitar = ({ que, onClick }: { que: string; onClick: () => void }) => <button type="button" aria-label={`Quitar ${que}`} onClick={onClick} className="min-h-[44px] pl-2 text-[16px] font-semibold text-muted-foreground hover:text-foreground">Quitar</button>;

/** Vídeos y música que ya tienes en otra parte: se pega el enlace */
export function MisVideos({ m, alCambiar }: { m: ArtistMultimedia; alCambiar: (m: ArtistMultimedia) => void }) {
    const [pega, setPega] = useState(''), [mal, setMal] = useState(''), videos = m.videos ?? [], spotify = m.spotifyUri ? spotifyDe(m.spotifyUri) : null;
    /** Lo pone si es un vídeo o un Spotify; si no, dice que no */
    const mete = (t: string) => {
        const v = videoDe(t), s = spotifyDe(t);
        if (v && !videos.some(x => x.url === v.url)) alCambiar({ ...m, videos: [...videos, { id: `vid_${Date.now()}`, title: '', ...v }] });
        else if (s) alCambiar({ ...m, spotifyUri: s, spotifyVisible: true });
        return !!(v || s);
    };
    const pon = (e: FormEvent) => {
        e.preventDefault();
        if (!pega.trim()) return;
        if (mete(pega)) { setPega(''); setMal(''); } else setMal('Pega el enlace de un vídeo de YouTube o Vimeo, o el de tu Spotify.');
    };
    return (
        <section aria-label="Vídeos y música">
            <h2 className="text-[20px] font-bold leading-tight tracking-[-0.02em] text-foreground">Vídeos y música</h2>
            <p className="mt-1 text-[16px] leading-snug text-muted-foreground">Es lo que más se mira antes de pedir un bolo.</p>
            {(videos.length > 0 || spotify) && (
                <div className="mt-3 divide-y divide-hairline overflow-hidden rounded-[20px] bg-fill">
                    {videos.map((v, i) => (
                        <div key={v.id} className={FILA}>
                            <a href={v.url} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${v.title || 'el vídeo'}`} className="relative block aspect-video overflow-hidden rounded-[10px] bg-fill-strong"><Caratula src={caratulaDe(v.url)} foto="/images/3d/video.webp" /></a>
                            <input aria-label="Cómo se llama el vídeo" value={v.title} maxLength={70} placeholder={`Vídeo ${i + 1}: ponle nombre`} onChange={e => alCambiar({ ...m, videos: videos.map(x => x.id === v.id ? { ...x, title: e.target.value } : x) })} className={CAMPO_FILA} />
                            <Quitar que={v.title || `el vídeo ${i + 1}`} onClick={() => alCambiar({ ...m, videos: videos.filter(x => x.id !== v.id) })} />
                        </div>
                    ))}
                    {spotify && (
                        <div className={FILA}>
                            <span aria-hidden className="flex aspect-video items-center justify-center rounded-[10px] bg-[#1DB954] text-[13px] font-bold text-[#0E0E11]">Spotify</span>
                            <a href={spotify} target="_blank" rel="noopener noreferrer" className="truncate text-[17px] text-foreground underline decoration-foreground/25 decoration-2 underline-offset-[5px]">Tu página</a>
                            <Quitar que="tu Spotify" onClick={() => alCambiar({ ...m, spotifyUri: undefined, spotifyVisible: false })} />
                        </div>
                    )}
                </div>
            )}
            <form onSubmit={pon} className="mt-3 flex gap-3">
                <input aria-label="Enlace de un vídeo o de Spotify" value={pega} inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder="Pega un enlace de YouTube o Spotify" onChange={e => { setPega(e.target.value); setMal(''); }}
                    onPaste={e => { if (mete(e.clipboardData.getData('text'))) { e.preventDefault(); setPega(''); } }} className={cn(ENTRADA, 'flex-1')} />
                {pega.trim() && <button type="submit" className={cn(GRIS, 'h-[54px] px-6')}>Poner</button>}
            </form>
            {mal && <p role="alert" className={cn(MAL, 'mt-2')}>{mal}</p>}
        </section>
    );
}
