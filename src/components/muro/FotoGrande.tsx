import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Share2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';
import type { Contador } from '../../services/interaccionService';
import { postService } from '../../services/postService';
import type { Post } from '../../types';
import { haceCuanto } from '../bolos/tablon';

interface Props {
    post?: Post; gusta: boolean; cuenta: Contador; mia: boolean;
    onCerrar: () => void; onGustar: (p: Post, on: boolean) => void; onComentar: (p: Post) => void; onQuitar: (p: Post) => void;
}

/** Una foto del muro, descolgada para verla de cerca */
export function FotoGrande({ post, ...resto }: Props) {
    return createPortal(<AnimatePresence>{post && <Descolgada key={post.id} post={post} {...resto} />}</AnimatePresence>, document.body);
}

function Descolgada({ post: p, gusta, cuenta, mia, onCerrar, onGustar, onComentar, onQuitar }: Props & { post: Post }) {
    const { user } = useAuth();
    const cierra = useRef<HTMLButtonElement>(null);
    const [seguro, setSeguro] = useState(false);
    useEffect(() => {
        const antes = document.activeElement as HTMLElement | null, scroll = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        cierra.current?.focus({ preventScroll: true });
        return () => { document.body.style.overflow = scroll; antes?.focus?.({ preventScroll: true }); };
    }, []);
    useEffect(() => {
        const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role=dialog][aria-label^=Comentarios]')) onCerrar(); };
        window.addEventListener('keydown', tecla);
        return () => window.removeEventListener('keydown', tecla);
    }, [onCerrar]);
    const compartir = async () => {
        const url = `${window.location.origin}/muro?foto=${p.id}`;
        try { if (navigator.share) await navigator.share({ title: p.authorName, text: p.caption || undefined, url }); else { await navigator.clipboard.writeText(url); toast.success('Enlace copiado'); } } catch { /* cancelado */ }
    };
    const denunciar = async () => {
        if (!user) { toast('Entra para denunciar una foto'); return; }
        try { await postService.report(p.id, user.uid, 'contenido inapropiado'); toast.success('Gracias. Lo revisamos.'); } catch { toast.error('No se ha podido enviar. Prueba otra vez.'); }
    };
    const accion = 'pulsable flex h-12 items-center gap-2 rounded-full bg-white/15 px-4 text-[16px] font-semibold text-white';
    return (
        <motion.div role="dialog" aria-modal="true" aria-label={`Foto de ${p.authorName}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-y-auto px-4 py-[max(18px,env(safe-area-inset-top))]">
            <button type="button" tabIndex={-1} aria-hidden onClick={onCerrar} className="fixed inset-0 bg-[#14110D]/80" />
            <button ref={cierra} type="button" onClick={onCerrar} aria-label="Cerrar" className="pulsable fixed right-4 top-[max(16px,env(safe-area-inset-top))] z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white"><X className="h-6 w-6" /></button>
            <motion.figure initial={{ scale: 0.86, rotate: -5, y: -30 }} animate={{ scale: 1, rotate: -0.7, y: 0 }} exit={{ scale: 0.92, rotate: 2, opacity: 0 }} transition={{ type: 'spring', damping: 22, stiffness: 260 }}
                className="relative max-w-full rounded-[2px] bg-[#FCFBF7] p-3 pb-0 text-[#14110D] shadow-e3 md:p-4 md:pb-0">
                <img src={p.mediaUrl} alt={p.caption || `Foto de ${p.authorName}`} className="block max-h-[62vh] min-h-[180px] w-auto max-w-full object-contain md:max-h-[70vh]" />
                <figcaption className="flex flex-wrap items-baseline gap-x-4 px-1 pb-4 pt-3">
                    <Link to={`/profile/${p.authorId}`} className="font-mano text-[28px] leading-none underline-offset-4 hover:underline">{p.authorName}</Link>
                    <span className="text-[15px] font-medium text-[#5E564A]">{[(p.ciudad || '').split(',')[0], haceCuanto(p.createdAt)].filter(Boolean).join(', ')}</span>
                    {p.caption && <span className="mt-2 block max-w-[62ch] basis-full whitespace-pre-line text-[16px] font-medium leading-snug [overflow-wrap:anywhere]">{p.caption}</span>}
                </figcaption>
            </motion.figure>
            <div className="relative mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button type="button" aria-pressed={gusta} onClick={() => onGustar(p, !gusta)} className={accion}><Heart className={cn('h-5 w-5', gusta && 'fill-[#E5383B] text-[#E5383B]')} />{cuenta.likes > 0 ? cuenta.likes : 'Me gusta'}</button>
                <button type="button" onClick={() => onComentar(p)} className={accion}><MessageCircle className="h-5 w-5" />{cuenta.comentarios > 0 ? cuenta.comentarios : 'Comentar'}</button>
                <button type="button" onClick={() => void compartir()} aria-label="Compartir" className={cn(accion, 'w-12 justify-center px-0')}><Share2 className="h-5 w-5" /></button>
                {mia ? <button type="button" onClick={() => seguro ? onQuitar(p) : setSeguro(true)} className={cn(accion, seguro && 'bg-destructive')}>{seguro ? 'Sí, quitarla' : 'Quitarla'}</button>
                    : <button type="button" onClick={() => void denunciar()} className={accion}>Denunciar</button>}
            </div>
        </motion.div>
    );
}
