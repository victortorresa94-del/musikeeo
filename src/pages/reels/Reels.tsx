import { useCallback, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import ReelsViewer from './ReelsViewer';
import { type Reel } from '../../types/reels';
import { cargarReels, claveDeReel, objetivoDeReel, rasgosDeReel } from '../../services/reelsReales';
import { interaccionService } from '../../services/interaccionService';
import { gustosService } from '../../services/gustosService';
import type { Senal } from '../../lib/recomendador';
import { useAuth } from '../../context/AuthContext';
import { AMARILLO, ENLACE } from '../../components/ruta/piezas';
import { HojaComentarios, type DestinoComentarios } from '../../components/feed/HojaComentarios';

// /reels y /reels/:id: los vídeos reales (publicaciones de vídeo y clips de artista).
// El visor va en un portal: el contenedor de las páginas lleva transform y descolocaría el fixed.

export default function Reels() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const [reels, setReels] = useState<Reel[] | null>(null);
    const [likedIds, setLikedIds] = useState<Set<string>>(new Set());   // ids de reel
    const [comentarios, setComentarios] = useState<DestinoComentarios | null>(null);

    // Los vídeos con sus contadores de verdad
    useEffect(() => {
        let vivo = true;
        cargarReels().then(async r => {
            const cuentas = await interaccionService.contadores(r.map(claveDeReel)).catch(() => new Map());
            if (!vivo) return;
            setReels(r.map(x => {
                const c = cuentas.get(claveDeReel(x));
                return c ? { ...x, likes: c.likes, comments: c.comentarios } : x;
            }));
        }).catch(() => { if (vivo) setReels([]); });
        return () => { vivo = false; };
    }, []);

    const claves = (reels || []).map(claveDeReel);
    useEffect(() => {
        if (!user || claves.length === 0) return;
        void gustosService.usar(user.uid);
        interaccionService.misMeGusta(user.uid, claves).then(mios => {
            setLikedIds(new Set((reels || []).filter(r => mios.has(claveDeReel(r))).map(r => r.id)));
        }).catch(() => {});
    }, [user, claves.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

    const mover = (id: string, campo: 'likes' | 'comments', delta: number) =>
        setReels(prev => prev && prev.map(r => r.id === id ? { ...r, [campo]: Math.max(0, r[campo] + delta) } : r));
    const senal = (r: Reel, s: Senal) => gustosService.registrar(rasgosDeReel(r), s);

    const volver = () => {
        const from = (location.state as { from?: string } | null)?.from;
        if (from) navigate(from);
        else if (location.key !== 'default') navigate(-1);
        else navigate('/muro');
    };

    const toggleLike = async (reel: Reel, liked: boolean) => {
        const aqui = location.pathname;
        if (!user) { navigate('/login', { state: { from: aqui } }); return; }
        const apply = (on: boolean) => {
            setLikedIds(prev => { const n = new Set(prev); if (on) n.add(reel.id); else n.delete(reel.id); return n; });
            mover(reel.id, 'likes', on ? 1 : -1);
        };
        apply(liked);
        senal(reel, liked ? 'me_gusta' : 'quitar_me_gusta');
        try { await interaccionService.setMeGusta(objetivoDeReel(reel), user.uid, liked); }
        catch { apply(!liked); toast.error('No se pudo guardar el me gusta'); }
    };

    const reelDe = (d: DestinoComentarios) => (reels || []).find(r => claveDeReel(r) === `${d.objetivo.tipo}_${d.objetivo.refId}`);
    const alComentar = (d: DestinoComentarios) => { const r = reelDe(d); if (r) { mover(r.id, 'comments', 1); senal(r, 'comentar'); } };
    const alBorrar = (d: DestinoComentarios) => { const r = reelDe(d); if (r) mover(r.id, 'comments', -1); };
    const cerrarComentarios = useCallback(() => setComentarios(null), []);

    if (reels === null) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center" aria-busy="true" aria-label="Cargando vídeos">
                <Loader2 className="h-8 w-8 animate-spin text-foreground/45" />
            </div>
        );
    }

    if (reels.length === 0) {
        // Vacío honesto: todavía no hay vídeos
        return (
            <div className="lado flex min-h-[70vh] flex-col items-center justify-center gap-7 py-14 text-center">
                <img src="/images/figuras/micro.webp" alt="" className="h-[clamp(170px,26vh,260px)] w-auto" />
                <div>
                    <h1 className="text-[clamp(30px,3.6vw,48px)] font-bold leading-[1.05] tracking-[-0.03em] text-foreground">Aún no hay vídeos</h1>
                    <p className="mt-3 text-[17px] text-muted-foreground">Sube uno tocando y serás quien estrene la pared.</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                    <Link to="/muro?subir=1" className={AMARILLO}>Subir un vídeo</Link>
                    <button type="button" onClick={volver} className={ENLACE}>Volver</button>
                </div>
            </div>
        );
    }

    const desde = id ? reels.findIndex(r => r.id === id) : -1;

    return (
        <>
            {createPortal(
                <AnimatePresence>
                    <ReelsViewer
                        key="reels"
                        reels={reels}
                        initialIndex={desde >= 0 ? desde : 0}
                        onClose={volver}
                        likedIds={likedIds}
                        onLike={toggleLike}
                        onComentar={r => setComentarios({ objetivo: objetivoDeReel(r), titulo: r.authorName })}
                        onSenal={senal}
                    />
                </AnimatePresence>,
                document.body
            )}
            <HojaComentarios destino={comentarios} onCerrar={cerrarComentarios} onComentado={alComentar} onBorrado={alBorrar} />
        </>
    );
}
