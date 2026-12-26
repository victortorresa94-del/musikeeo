import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { ArrowUp, Loader2, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';
import { yAvisar } from '../../services/avisosService';
import {
    MAX_COMENTARIO, claveDe, interaccionService, type Comentario, type Objetivo,
} from '../../services/interaccionService';
import { Avatar } from '../ui/Avatar';
import { AMARILLO } from '../ui/estilos';

// Hoja de comentarios de una publicación o del vídeo de un artista. Leer es público;
// escribir pide cuenta. Se ve en directo: lo que escriben otros aparece solo.

export interface DestinoComentarios {
    objetivo: Objetivo;
    /** «Rumba Sur» → «Comentarios · Rumba Sur» */
    titulo: string;
}

/** «ahora», «5 min», «3 h», «2 d» o «20 oct» */
function cuando(iso: string) {
    const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return 'ahora';
    if (m < 60) return `${m} min`;
    if (m < 1440) return `${Math.floor(m / 60)} h`;
    if (m < 7 * 1440) return `${Math.floor(m / 1440)} d`;
    return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function HojaComentarios({ destino, onCerrar, onComentado, onBorrado }: {
    destino: DestinoComentarios | null;
    onCerrar: () => void;
    /** Para subir el contador de la tarjeta y apuntar el gesto */
    onComentado?: (d: DestinoComentarios) => void;
    onBorrado?: (d: DestinoComentarios) => void;
}) {
    const { user, userProfile } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [lista, setLista] = useState<Comentario[] | null>(null);
    const [fallo, setFallo] = useState(false);
    const [texto, setTexto] = useState('');
    const [enviando, setEnviando] = useState(false), [seguro, setSeguro] = useState(''), tirar = useDragControls();
    const finRef = useRef<HTMLDivElement>(null);
    const campoRef = useRef<HTMLTextAreaElement>(null);
    const clave = destino ? claveDe(destino.objetivo) : '';

    // Escuchar los comentarios mientras está abierta
    useEffect(() => {
        if (!clave) return;
        setLista(null); setFallo(false);
        const parar = interaccionService.escucharComentarios(clave,
            c => setLista(c),
            () => { setFallo(true); setLista([]); });
        return parar;
    }, [clave]);

    // Bajar al último al llegar uno nuevo
    useEffect(() => { finRef.current?.scrollIntoView({ block: 'end' }); }, [lista?.length]);

    // Móvil: bloquear lo de detrás y seguir al teclado de iOS
    useEffect(() => {
        if (!destino) return;
        const root = document.documentElement;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const vv = window.visualViewport;
        const sync = () => {
            if (!vv) return;
            root.style.setProperty('--hc-h', `${vv.height}px`);
            root.style.setProperty('--hc-top', `${vv.offsetTop}px`);
        };
        sync();
        vv?.addEventListener('resize', sync);
        vv?.addEventListener('scroll', sync);
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
        window.addEventListener('keydown', esc);
        return () => {
            document.body.style.overflow = prev;
            vv?.removeEventListener('resize', sync);
            vv?.removeEventListener('scroll', sync);
            window.removeEventListener('keydown', esc);
            root.style.removeProperty('--hc-h');
            root.style.removeProperty('--hc-top');
        };
    }, [destino, onCerrar]);

    const entrar = () => navigate('/login', { state: { from: location.pathname + location.search } });

    const enviar = async () => {
        if (!destino || !user || enviando) return;
        const limpio = texto.trim();
        if (!limpio) return;
        setEnviando(true);
        try {
            const c = await interaccionService.comentar(destino.objetivo, {
                uid: user.uid,
                nombre: userProfile?.displayName || user.displayName || 'Alguien de Musikeeo',
                foto: userProfile?.photoURL || user.photoURL || undefined,
            }, limpio);
            if (destino.objetivo.duenioId !== user.uid) void yAvisar({ que: 'comentario', objetivo: claveDe(destino.objetivo), comentario: c.id }, async () => c);
            setTexto('');
            onComentado?.(destino);
        } catch {
            toast.error('No se ha enviado. Prueba otra vez.');
        } finally {
            setEnviando(false);
            campoRef.current?.focus();
        }
    };

    const borrar = async (c: Comentario) => {
        if (!destino) return;
        if (seguro !== c.id) { setSeguro(c.id); return; }
        setSeguro('');
        try { await interaccionService.borrarComentario(clave, c.id); onBorrado?.(destino); }
        catch { toast.error('No se ha podido quitar. Prueba otra vez.'); }
    };
    const puedeBorrar = (c: Comentario) => !!user && (c.autorId === user.uid || destino?.objetivo.duenioId === user.uid);

    return createPortal(
        <AnimatePresence>
            {destino && (
                <motion.div
                    key="comentarios"
                    className="fixed inset-x-0 top-[var(--hc-top,0px)] h-[var(--hc-h,100dvh)] z-[95] flex items-end md:items-center justify-center"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                >
                    <button aria-label="Cerrar comentarios" className="absolute inset-0 bg-black/50" onClick={onCerrar} />
                    <motion.div
                        role="dialog" aria-modal="true" aria-label={`Comentarios de ${destino.titulo}`}
                        initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                        drag="y" dragControls={tirar} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
                        onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onCerrar(); }}
                        className="relative flex h-[min(80%,680px)] w-full flex-col rounded-t-[22px] bg-sheet text-foreground shadow-e3 md:max-w-[480px] md:rounded-[22px]"
                    >
                        <header className="shrink-0 touch-none px-4 pb-1 pt-2" onPointerDown={e => { if (e.pointerType !== 'mouse') tirar.start(e); }}>
                            <div className="mx-auto h-1 w-9 rounded-full bg-fill-strong md:hidden" />
                            <div className="mt-2 flex items-center justify-between gap-3">
                                <h2 className="min-w-0 truncate text-[22px] font-extrabold leading-tight tracking-[-0.03em]">Comentarios</h2>
                                <button type="button" onClick={onCerrar} aria-label="Cerrar" className="pulsable -mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-fill"><X className="h-5 w-5" strokeWidth={2.4} /></button>
                            </div>
                        </header>

                        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
                            {lista === null ? (
                                <div className="flex h-full items-center justify-center" aria-busy="true" aria-label="Cargando comentarios"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
                            ) : lista.length === 0 ? (
                                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                                    <img src="/images/3d/corazon.webp" alt="" className="h-24 w-24 object-contain" />
                                    <p className="mt-3 text-[20px] font-extrabold tracking-[-0.03em]">{fallo ? 'Ahora no se pueden ver' : 'Nadie ha dicho nada aún'}</p>
                                    <p className="mt-1.5 text-[16px] leading-snug text-muted-foreground text-balance">{fallo ? 'Prueba otra vez en un rato.' : `Dile a ${destino.titulo} qué te ha parecido.`}</p>
                                </div>
                            ) : (
                                <ul className="space-y-5">
                                    {lista.map(c => (
                                        <li key={c.id} className="flex items-start gap-3">
                                            <Link to={`/profile/${c.autorId}`} onClick={onCerrar} aria-label={`Ver la ficha de ${c.autorNombre}`} className="pulsable shrink-0"><Avatar src={c.autorFoto} name={c.autorNombre} className="h-10 w-10 text-[16px]" /></Link>
                                            <div className="min-w-0 flex-1">
                                                <p className="flex items-baseline gap-2 text-[15px] leading-tight"><span className="truncate font-bold">{c.autorNombre}</span><span className="shrink-0 text-[14px] text-muted-foreground">{cuando(c.creadoEn)}</span></p>
                                                <p className="mt-1 whitespace-pre-line text-[16px] leading-snug [overflow-wrap:anywhere]">{c.texto}</p>
                                                {puedeBorrar(c) && <button type="button" onClick={() => void borrar(c)} onBlur={() => setSeguro('')} className={cn('-my-1 inline-flex h-9 items-center text-[14px] font-semibold', seguro === c.id ? 'text-destructive' : 'text-muted-foreground')}>{seguro === c.id ? '¿Seguro? Quitarlo' : 'Quitar'}</button>}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <div ref={finRef} />
                        </div>

                        <footer className="shrink-0 border-t border-hairline px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
                            {user ? (
                                <div className="flex items-end gap-2">
                                    <textarea
                                        ref={campoRef}
                                        value={texto}
                                        onChange={e => setTexto(e.target.value.slice(0, MAX_COMENTARIO))}
                                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void enviar(); } }}
                                        placeholder="Escribe un comentario"
                                        rows={1}
                                        aria-label="Escribe un comentario"
                                        className="max-h-32 min-h-[48px] min-w-0 flex-1 resize-none rounded-[24px] bg-fill px-[18px] py-3 text-[17px] leading-[24px] placeholder:text-muted-foreground focus:outline-none [field-sizing:content]"
                                    />
                                    <button type="button" onClick={() => void enviar()} disabled={!texto.trim() || enviando} aria-label="Publicar comentario" aria-busy={enviando}
                                        className="pulsable flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:bg-fill disabled:text-muted-foreground">
                                        {enviando ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowUp className="h-6 w-6" strokeWidth={2.5} />}
                                    </button>
                                </div>
                            ) : <button type="button" onClick={entrar} className={cn(AMARILLO, 'w-full')}>Entra para comentar</button>}
                        </footer>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );
}
