import { useState, type FormEvent } from 'react';
import type { ArtistMultimedia } from '../../types';
import { caratulaDe, spotifyDe, videoDe } from '../../lib/miFicha';
import { CAMPO_FILA, Filita, Filitas } from '../colgar/Extras';
import { Caratula } from '../ficha/Videos';
import { GRIS } from '../ruta/piezas';

/** Vídeos y música que ya tienes en otra parte: se pega el enlace */
export function MisVideos({ m, alCambiar }: { m: ArtistMultimedia; alCambiar: (m: ArtistMultimedia) => void }) {
    const [pega, setPega] = useState(''), [mal, setMal] = useState(''), videos = m.videos ?? [];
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
        <section aria-label="Vídeos y música" className="mt-12 md:mt-14">
            <h2 className="font-mano text-[27px] font-normal leading-none text-foreground md:text-[31px]">Que se te oiga</h2>
            {(videos.length > 0 || m.spotifyUri) && <div className="mt-4"><Filitas>
                {videos.map((v, i) => (
                    <div key={v.id} className="grid min-h-[64px] grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-x-4 border-b border-hairline-strong">
                        <a href={v.url} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${v.title || 'el vídeo'}`} className="relative block aspect-video overflow-hidden rounded-[6px] bg-fill-strong [&>img]:h-full [&>img]:w-full [&>img]:object-cover">
                            <Caratula src={caratulaDe(v.url)} />
                        </a>
                        <input aria-label="Cómo se llama el vídeo" value={v.title} maxLength={70} placeholder={`Vídeo ${i + 1}: ponle nombre`} onChange={e => alCambiar({ ...m, videos: videos.map(x => x.id === v.id ? { ...x, title: e.target.value } : x) })} className={CAMPO_FILA} />
                        <button type="button" onClick={() => alCambiar({ ...m, videos: videos.filter(x => x.id !== v.id) })} className="min-h-[44px] pl-2 text-[16px] font-semibold text-foreground/70 hover:text-foreground">Quitar</button>
                    </div>
                ))}
                {m.spotifyUri && <Filita que="Spotify" sinCampo><span className="flex min-w-0 items-center justify-between gap-3 py-1.5">
                    <a href={spotifyDe(m.spotifyUri) ?? undefined} target="_blank" rel="noopener noreferrer" className="truncate text-[17px] text-foreground underline decoration-foreground/25 underline-offset-4">Tu página</a>
                    <button type="button" onClick={() => alCambiar({ ...m, spotifyUri: undefined, spotifyVisible: false })} className="min-h-[44px] pl-2 text-[16px] font-semibold text-foreground/70 hover:text-foreground">Quitar</button>
                </span></Filita>}
            </Filitas></div>}
            <form onSubmit={pon} className="mt-4 flex max-w-[680px] gap-3">
                <input aria-label="Enlace de un vídeo o de Spotify" value={pega} inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder="Enlace de YouTube o Spotify" onChange={e => { setPega(e.target.value); setMal(''); }}
                    onPaste={e => { if (mete(e.clipboardData.getData('text'))) { e.preventDefault(); setPega(''); } }}
                    className="h-[52px] min-w-0 flex-1 rounded-full bg-sheet px-5 text-[16px] text-foreground shadow-e1 ring-1 ring-hairline-strong placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground md:text-[17px]" />
                {pega.trim() && <button type="submit" className={`${GRIS} !px-5`}>Poner</button>}
            </form>
            {mal && <p role="alert" className="mt-2 text-[16px] font-semibold text-destructive">{mal}</p>}
        </section>
    );
}
