import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { traerReacciones, useReacciones } from '../../hooks/useReacciones';
import { hayAntes } from '../../lib/historial';
import type { Senal } from '../../lib/recomendador';
import ReelsViewer from '../../pages/reels/ReelsViewer';
import { claveDe, type Objetivo } from '../../services/interaccionService';
import { postService } from '../../services/postService';
import { claveDeReel, objetivoDeReel, reelsDe } from '../../services/reelsReales';
import type { Artist, Post } from '../../types';
import type { Reel } from '../../types/reels';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { HojaComentarios, type DestinoComentarios } from './HojaComentarios';
import { FotoGrande } from './FotoGrande';

const dePost = (p: Post): Objetivo => ({ tipo: 'post', refId: p.id, duenioId: p.authorId });

/** Los vídeos y las fotos a pantalla completa: los vídeos (?reel=) y las fotos (?foto=), con sus me gusta, sus
 *  comentarios y lo de denunciar o quitar. Se abre con useAbrirVisor. Con &comentarios=1 (el aviso de que
 *  te han comentado) salen los comentarios encima */
export function Visor({ posts: publicadas, artistas, senal, alQuitar }: {
    posts: Post[];
    /** Los que traen vídeo propio: salen en el visor junto a las publicaciones */
    artistas: Artist[];
    senal?: (clave: string, s: Senal) => void;
    alQuitar: (p: Post) => void;
}) {
    const [params, setParams] = useSearchParams(), navigate = useNavigate(), location = useLocation();
    const { user } = useAuth(), uid = user?.uid;
    const { cuenta, gusta, meGusta, mueve } = useReacciones();
    const [comentarios, setComentarios] = useState<DestinoComentarios | null>(null);
    const [mas, setMas] = useState<{ p: Post; seguro?: boolean } | null>(null);

    const quitaDeLaRuta = useCallback((...campos: string[]) => setParams(p => { const n = new URLSearchParams(p); campos.forEach(c => n.delete(c)); return n; }, { replace: true }), [setParams]);
    // Si se abrió desde aquí, «atrás» de verdad; si se llegó con el enlace, se quita el parámetro
    const cierra = useCallback((campo: 'reel' | 'foto') => { if (hayAntes()) navigate(-1); else quitaDeLaRuta(campo); }, [navigate, quitaDeLaRuta]);
    const reel = params.get('reel'), foto = params.get('foto');

    // Un enlace o un aviso pueden ser de una publicación que no está entre las que se han cargado: se busca
    const pedida = foto ?? (reel?.startsWith('artista-') ? null : reel), falta = !!pedida && !publicadas.some(p => p.id === pedida);
    const [suelta, setSuelta] = useState<Post>();
    useEffect(() => {
        if (!falta || !pedida) return;
        let vivo = true;
        postService.uno(pedida).then(p => {
            if (!vivo) return;
            if (p) setSuelta(p); else { toast('Esa publicación ya no está'); quitaDeLaRuta('foto', 'reel', 'comentarios'); }
        }).catch(e => console.warn('No se ha podido abrir la publicación:', e));
        return () => { vivo = false; };
    }, [falta, pedida, quitaDeLaRuta]);
    const posts = useMemo(() => falta && suelta?.id === pedida ? [...publicadas, suelta] : publicadas, [falta, suelta, pedida, publicadas]);

    const reels = useMemo(() => reel ? reelsDe(posts, artistas).map(r => { const c = cuenta(claveDeReel(r)); return { ...r, likes: c.likes, comments: c.comentarios }; }) : [], [reel, posts, artistas, cuenta]);
    const cual = reels.findIndex(r => r.id === reel), gustan = useMemo(() => new Set(reels.filter(r => gusta(claveDeReel(r))).map(r => r.id)), [reels, gusta]);
    const laFoto = foto ? posts.find(p => p.id === foto) : undefined, elVideo = reels[cual];

    // El aviso de un comentario los trae abiertos, y la cuenta que hay de antes no lo lleva sumado
    const conComentarios = params.get('comentarios') === '1';
    const delAviso = useMemo<DestinoComentarios | null>(() => !conComentarios ? null : laFoto ? { objetivo: dePost(laFoto), titulo: laFoto.authorName } : elVideo ? { objetivo: objetivoDeReel(elVideo), titulo: elVideo.authorName } : null, [conComentarios, laFoto, elVideo]);
    const claveAviso = delAviso ? claveDe(delAviso.objetivo) : '';
    useEffect(() => { if (claveAviso) void traerReacciones(uid ?? null, [claveAviso]); }, [claveAviso, uid]);

    const gustar = (o: Objetivo, on: boolean) => { if (uid) senal?.(claveDe(o), on ? 'me_gusta' : 'quitar_me_gusta'); void meGusta(o, on); };
    const quitar = async (p: Post) => {
        try { await postService.remove(p); alQuitar(p); toast.success('Publicación quitada'); } catch { toast.error('No se ha podido quitar. Prueba otra vez.'); }
    };
    const denunciar = async (p: Post) => {
        if (!uid) { navigate('/login', { state: { from: location.pathname + location.search } }); return; }
        try { await postService.report(p.id, uid, 'contenido inapropiado'); toast.success('Gracias. Lo revisamos.'); } catch { toast.error('No se ha podido enviar. Prueba otra vez.'); }
    };
    const masDe = useCallback((r: Reel) => { const p = posts.find(x => x.id === r.id); if (p) setMas({ p }); }, [posts]);
    const cerrarMas = useCallback(() => setMas(null), []), cerrarComentarios = useCallback(() => { setComentarios(null); if (conComentarios) quitaDeLaRuta('comentarios'); }, [conComentarios, quitaDeLaRuta]);

    return (
        <>
            <FotoGrande post={laFoto} gusta={!!laFoto && gusta(`post_${laFoto.id}`)} cuenta={cuenta(`post_${foto}`)} mia={!!laFoto && laFoto.authorId === uid} onCerrar={() => cierra('foto')}
                onGustar={(p, on) => gustar(dePost(p), on)} onComentar={p => setComentarios({ objetivo: dePost(p), titulo: p.authorName })}
                onQuitar={p => { cierra('foto'); void quitar(p); }} onDenunciar={p => void denunciar(p)} />
            <Hoja abierta={!!mas} onCerrar={cerrarMas} titulo={mas ? `Vídeo de ${mas.p.authorName}` : ''} derecha={<BotonHoja onClick={cerrarMas}>Cerrar</BotonHoja>}>
                {mas && (
                    <div className="px-4 pb-6 pt-2">
                        <button type="button" className="pulsable h-[52px] w-full rounded-[14px] bg-fill text-[17px] font-semibold text-destructive" onClick={() => {
                            if (mas.p.authorId !== uid) { void denunciar(mas.p); cerrarMas(); } else if (!mas.seguro) setMas({ ...mas, seguro: true }); else { cerrarMas(); cierra('reel'); void quitar(mas.p); }
                        }}>{mas.p.authorId !== uid ? 'Denunciar este vídeo' : mas.seguro ? 'Sí, quitarlo para siempre' : 'Quitar este vídeo'}</button>
                    </div>
                )}
            </Hoja>
            <HojaComentarios destino={comentarios ?? delAviso} onCerrar={cerrarComentarios} onComentado={d => { const c = claveDe(d.objetivo); mueve(c, 'comentarios', 1); senal?.(c, 'comentar'); }} onBorrado={d => mueve(claveDe(d.objetivo), 'comentarios', -1)} />
            {createPortal(
                <AnimatePresence>
                    {elVideo && (
                        <ReelsViewer key="visor" reels={reels} initialIndex={cual} onClose={() => cierra('reel')} likedIds={gustan}
                            onLike={(r: Reel, on: boolean) => gustar(objetivoDeReel(r), on)} onComentar={(r: Reel) => setComentarios({ objetivo: objetivoDeReel(r), titulo: r.authorName })} onMas={masDe}
                            onSenal={(r: Reel, s) => senal?.(claveDeReel(r), s)} />
                    )}
                </AnimatePresence>, document.body)}
        </>
    );
}
