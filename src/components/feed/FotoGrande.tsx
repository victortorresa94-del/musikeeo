import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { pasar } from '../../lib/pasar';
import { conPuntos } from '../../lib/texto';
import { cn } from '../../lib/utils';
import type { Contador } from '../../services/interaccionService';
import type { Post } from '../../types';
import { ciudadCorta, haceCuanto } from '../bolos/tablon';
import { Icono } from '../layout/iconos';
import { Avatar } from '../ui/Avatar';
import { FOCO } from '../ui/estilos';

interface Props {
    post?: Post; gusta: boolean; cuenta: Contador; mia: boolean;
    onCerrar: () => void; onGustar: (p: Post, on: boolean) => void; onComentar: (p: Post) => void; onQuitar: (p: Post) => void; onDenunciar: (p: Post) => void;
}

/** Una foto del Feed a pantalla completa: en el ordenador, la foto a un lado y lo que cuenta al otro */
export function FotoGrande({ post, ...resto }: Props) {
    return createPortal(<AnimatePresence>{post && <Grande key={post.id} post={post} {...resto} />}</AnimatePresence>, document.body);
}

const ICONO = cn('flex h-12 w-12 items-center justify-center rounded-full text-foreground transition-transform active:scale-90', FOCO);

function Grande({ post: p, gusta, cuenta, mia, onCerrar, onGustar, onComentar, onQuitar, onDenunciar }: Props & { post: Post }) {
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
    return (
        <motion.div role="dialog" aria-modal="true" aria-label={`Foto de ${p.authorName}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[70] flex flex-col md:items-center md:justify-center md:p-8">
            <button type="button" tabIndex={-1} aria-hidden onClick={onCerrar} className="fixed inset-0 bg-black/85 max-md:bg-background" />
            <motion.article initial={{ scale: 0.97, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.98, opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex min-h-0 w-full flex-col overflow-y-auto bg-background max-md:h-full max-md:pb-[max(20px,env(safe-area-inset-bottom))] max-md:pt-[env(safe-area-inset-top)] md:w-auto md:max-w-[min(1180px,100%)] md:flex-row md:overflow-hidden md:rounded-[26px]">
                <div className="flex min-w-0 items-center justify-center bg-fill max-md:order-2 md:flex-1 md:bg-black"><img src={p.mediaUrl} alt={p.caption || `Foto de ${p.authorName}`} className="block max-h-[70dvh] w-full object-contain md:max-h-[min(820px,calc(100dvh-64px))] md:w-auto md:max-w-full" /></div>
                <div className="contents md:flex md:w-[360px] md:shrink-0 md:flex-col md:p-5">
                    <header className="flex items-center gap-3 py-2.5 pl-4 pr-2 max-md:order-1 md:p-0">
                        <Link to={`/profile/${p.authorId}`} className="flex min-w-0 flex-1 items-center gap-3">
                            <Avatar src={p.authorPhoto} name={p.authorName} className="h-11 w-11 shrink-0 text-[17px]" />
                            <span className="min-w-0">
                                <span className="block truncate text-[16px] font-bold leading-tight tracking-[-0.01em]">{p.authorName}</span>
                                <span className="mt-0.5 block truncate text-[14px] leading-tight text-muted-foreground">{[ciudadCorta(p.ciudad), haceCuanto(p.createdAt)].filter(Boolean).join(' · ')}</span>
                            </span>
                        </Link>
                        <button ref={cierra} type="button" onClick={onCerrar} aria-label="Cerrar" className={cn('pulsable flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fill', FOCO)}><X className="h-[22px] w-[22px]" /></button>
                    </header>
                    {p.caption && <p className="whitespace-pre-line px-4 pt-1 text-[16px] leading-[1.45] [overflow-wrap:anywhere] max-md:order-4 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-0 md:pt-5">{p.caption}</p>}
                    <div className="px-1.5 pt-1.5 max-md:order-3 md:mt-auto md:px-0 md:pt-4">
                        <div className="flex items-center md:-ml-2.5">
                            <button type="button" aria-pressed={gusta} aria-label={gusta ? 'Quitar me gusta' : 'Me gusta'} onClick={() => onGustar(p, !gusta)} className={ICONO}><Icono n="corazon" lleno={gusta} className={cn('h-[28px] w-[28px]', gusta && 'text-[#F0284A]')} /></button>
                            <button type="button" aria-label={cuenta.comentarios ? `Ver los ${cuenta.comentarios} comentarios` : 'Comentar'} onClick={() => onComentar(p)} className={ICONO}><Icono n="comentar" className="h-[27px] w-[27px]" /></button>
                            <button type="button" aria-label="Compartir" onClick={() => void pasar({ titulo: p.authorName, texto: p.caption || undefined, ruta: `/feed?foto=${p.id}` })} className={ICONO}><Icono n="enviar" className="h-[26px] w-[26px]" /></button>
                            <button type="button" onClick={() => mia ? seguro ? onQuitar(p) : setSeguro(true) : onDenunciar(p)} className={cn('ml-auto mr-2.5 min-h-[44px] rounded-full px-3 text-[15px] font-semibold md:mr-0', FOCO, mia ? 'text-destructive' : 'text-muted-foreground')}>{mia ? seguro ? 'Sí, quitarla' : 'Quitarla' : 'Denunciar'}</button>
                        </div>
                        {cuenta.likes > 0 && <p className="px-2.5 text-[15px] font-bold md:px-0">{conPuntos(cuenta.likes)} me gusta</p>}
                        {cuenta.comentarios > 0 && <button type="button" onClick={() => onComentar(p)} className="flex h-9 items-center px-2.5 text-[15px] text-muted-foreground md:px-0">{cuenta.comentarios === 1 ? 'Ver el comentario' : `Ver los ${cuenta.comentarios} comentarios`}</button>}
                    </div>
                </div>
            </motion.article>
        </motion.div>
    );
}
