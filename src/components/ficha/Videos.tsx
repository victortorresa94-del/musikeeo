import { useState, type CSSProperties } from 'react';
import { cuelgaDe } from '../../lib/carteles';
import { caratulaDe, reproductorDe } from '../../lib/miFicha';
import { Celo } from '../muro/Piezas';

/** Sus vídeos, pegados en la pared. Se ven ahí mismo: el reproductor no se carga hasta que se toca */
export function Videos({ videos, de, foto }: { videos: { url: string; titulo: string }[]; de: string; /** Si no hay carátula */ foto?: string }) {
    const [viendo, setViendo] = useState<string | null>(null);
    return (
        <ul className={`videos-pared${videos.length > 1 ? ' son-varios' : ''}`}>
            {videos.slice(0, 6).map(v => {
                const ver = reproductorDe(v.url), titulo = v.titulo === 'Vídeo' ? '' : v.titulo, on = viendo === v.url;
                return (
                    <li key={v.url} className="colgado video-pared" data-viendo={on || undefined} style={cuelgaDe(v.url, 1.1) as CSSProperties}>
                        <span aria-hidden className="colgado-sombra" />
                        <span className="papel-foto">
                            <span className="foto">
                                {on && ver ? <iframe src={ver} title={titulo || `Vídeo de ${de}`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
                                    : <>
                                        <Caratula src={caratulaDe(v.url)} foto={foto} />
                                        {ver ? <button type="button" onClick={() => setViendo(v.url)} aria-label={`Ver ${titulo ? `«${titulo}»` : `el vídeo de ${de}`}`} /> : <a href={v.url} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${titulo || 'el vídeo'} en otra página`} />}
                                        <svg aria-hidden viewBox="0 0 64 64" className="dale"><circle cx="32" cy="32" r="31" /><path d="M26 20.500v23l19-11.500z" /></svg>
                                    </>}
                            </span>
                            {titulo && <span className="pie"><span className="nombre">{titulo}</span></span>}
                        </span>
                        <Celo clave={v.url} />
                    </li>
                );
            })}
        </ul>
    );
}

export function Caratula({ src, foto }: { src?: string; foto?: string }) {
    const [rota, setRota] = useState(false), buena = !rota && src ? src : foto;
    return buena ? <img src={buena} alt="" loading="lazy" decoding="async" onError={() => setRota(true)} draggable={false} /> : null;
}
