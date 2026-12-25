import { useState } from 'react';
import { caratulaDe, reproductorDe } from '../../lib/miFicha';
import { cn } from '../../lib/utils';

const DALE = <svg aria-hidden viewBox="0 0 64 64" className="pointer-events-none absolute inset-0 m-auto h-16 w-16"><circle cx="32" cy="32" r="31" fill="rgba(0,0,0,0.6)" /><path d="M26 20.500v23l19-11.500z" fill="#fff" /></svg>;

/** Sus vídeos de fuera (YouTube, Vimeo…). Se ven ahí mismo: el reproductor no se carga hasta que se toca */
export function Videos({ videos, de, foto }: { videos: { url: string; titulo: string }[]; de: string; /** Si no hay carátula */ foto?: string }) {
    const [viendo, setViendo] = useState<string | null>(null);
    return (
        <ul className={cn('mt-4 grid gap-5', videos.length > 1 && 'md:grid-cols-2')}>
            {videos.slice(0, 6).map(v => {
                const ver = reproductorDe(v.url), titulo = v.titulo === 'Vídeo' ? '' : v.titulo, on = viendo === v.url;
                return (
                    <li key={v.url}>
                        <div className="relative aspect-video overflow-hidden rounded-[18px] bg-fill">
                            {on && ver ? <iframe src={ver} title={titulo || `Vídeo de ${de}`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full" />
                                : <>
                                    <Caratula src={caratulaDe(v.url)} foto={foto} />
                                    {DALE}
                                    {ver ? <button type="button" onClick={() => setViendo(v.url)} aria-label={`Ver ${titulo ? `«${titulo}»` : `el vídeo de ${de}`}`} className="absolute inset-0 rounded-[18px]" /> : <a href={v.url} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${titulo || 'el vídeo'} en otra página`} className="absolute inset-0 rounded-[18px]" />}
                                </>}
                        </div>
                        {titulo && <p className="mt-2.5 truncate text-[16px] font-semibold text-foreground">{titulo}</p>}
                    </li>
                );
            })}
        </ul>
    );
}

export function Caratula({ src, foto }: { src?: string; foto?: string }) {
    const [rota, setRota] = useState(false), buena = !rota && src ? src : foto;
    return buena ? <img src={buena} alt="" loading="lazy" decoding="async" onError={() => setRota(true)} draggable={false} className="absolute inset-0 h-full w-full object-cover" /> : null;
}
