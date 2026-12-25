import { memo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ImageOff, MoreHorizontal } from 'lucide-react';
import { useVisto } from '../../hooks/useVisto';
import { pasar } from '../../lib/pasar';
import { conPuntos } from '../../lib/texto';
import { cn } from '../../lib/utils';
import type { Contador } from '../../services/interaccionService';
import { Avatar } from '../ui/Avatar';
import { Icono } from '../layout/iconos';
import type { Publi } from './publi';
import { VideoSolo } from './VideoSolo';

const ICONO = 'flex h-11 w-11 items-center justify-center text-foreground transition-transform active:scale-90';

/** Una publicación del Feed: quién, el vídeo o la foto, lo que se puede hacer y lo que cuenta */
export const Publicacion = memo(function Publicacion({ x, cuenta, gusta, prioridad, alGustar, alComentar, alAbrir, alPerfil, alVer, alMas }: {
    x: Publi; cuenta: Contador; gusta: boolean; prioridad?: boolean;
    alGustar: (x: Publi, on: boolean) => void; alComentar: (x: Publi) => void; alAbrir: (x: Publi) => void; alPerfil: (x: Publi) => void; alVer: (x: Publi) => void;
    /** Denunciar o quitar: solo lo que ha subido alguien */
    alMas?: (x: Publi) => void;
}) {
    const ref = useVisto<HTMLElement>(() => alVer(x)), navigate = useNavigate();
    const [falla, setFalla] = useState(false), [rota, setRota] = useState(false), [vez, setVez] = useState(0), [entero, setEntero] = useState(false), [late, setLate] = useState(0), toque = useRef(0), espera = useRef(0);
    const da = (on: boolean) => { if (on) setLate(n => n + 1); alGustar(x, on); if (navigator.vibrate) navigator.vibrate(10); };
    // Un toque lo abre; dos seguidos, me gusta
    const toca = () => {
        if (rota) { setRota(false); setFalla(false); setVez(n => n + 1); return; }
        const ahora = Date.now();
        window.clearTimeout(espera.current);
        if (ahora - toque.current < 300) { toque.current = 0; if (gusta) setLate(n => n + 1); else da(true); return; }
        toque.current = ahora;
        espera.current = window.setTimeout(() => { if (x.abre) alAbrir(x); else { alPerfil(x); navigate(x.a); } }, 300);
    };
    const medio = 'absolute inset-0 h-full w-full object-cover', corta = (x.texto?.length ?? 0) > 110 && !entero;
    return (
        <article ref={ref} aria-label={`${x.video ? 'Vídeo' : 'Foto'} de ${x.autor}`} className="max-md:-mx-4">
            <header className="flex items-center gap-3 px-4 pb-2.5 md:px-0.5">
                <Link to={x.a} onClick={() => alPerfil(x)} className="flex min-w-0 flex-1 items-center gap-3 active:opacity-70">
                    <Avatar src={x.foto} name={x.autor} className="h-11 w-11 shrink-0 text-[17px]" />
                    <span className="min-w-0">
                        <span className="block truncate text-[16px] font-bold leading-tight tracking-[-0.01em] text-foreground">{x.autor}</span>
                        {x.linea && <span className="mt-0.5 block truncate text-[14px] leading-tight text-muted-foreground">{x.linea}</span>}
                    </span>
                </Link>
                {alMas && <button type="button" onClick={() => alMas(x)} aria-label="Más opciones" className={cn(ICONO, '-mr-2')}><MoreHorizontal className="h-6 w-6" /></button>}
            </header>
            <button type="button" onClick={toca} aria-label={rota ? 'No ha cargado. Probar otra vez' : x.video ? `Abrir el vídeo de ${x.autor}` : x.abre ? `Abrir la foto de ${x.autor}` : `Ver la ficha de ${x.autor}`}
                className="relative block aspect-[4/5] w-full touch-manipulation overflow-hidden bg-fill md:rounded-[20px]">
                {x.video && !falla
                    ? <>{x.poster && <img src={x.poster} alt="" decoding="async" fetchPriority={prioridad ? 'high' : undefined} loading={prioridad ? undefined : 'lazy'} className={medio} />}<VideoSolo src={x.src} poster={x.poster} className={medio} onFallo={() => { setFalla(true); if (!x.poster) setRota(true); }} /></>
                    : rota
                        ? <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-10 text-center text-[16px] leading-snug text-muted-foreground"><ImageOff aria-hidden className="h-9 w-9" strokeWidth={1.6} />{x.video ? 'El vídeo no ha cargado.' : 'La foto no ha cargado.'}<span className="font-semibold text-foreground">Probar otra vez</span></span>
                        : <img key={vez} src={x.video ? x.poster : x.src} alt={x.texto || ''} onError={() => setRota(true)} decoding="async" loading={prioridad ? undefined : 'lazy'} fetchPriority={prioridad ? 'high' : undefined} className={medio} />}
                <AnimatePresence>
                    {late > 0 && (
                        <motion.span key={late} aria-hidden initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: [0.3, 1.15, 1], opacity: [0, 1, 1] }} exit={{ scale: 1.3, opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            onAnimationComplete={() => window.setTimeout(() => setLate(0), 260)} className="pointer-events-none absolute inset-0 flex items-center justify-center text-white">
                            <Icono n="corazon" lleno className="h-28 w-28 drop-shadow-[0_6px_16px_rgba(0,0,0,0.35)]" />
                        </motion.span>
                    )}
                </AnimatePresence>
            </button>
            <div className="flex items-center px-1.5 pt-1.5 md:-ml-2.5 md:px-0">
                <button type="button" aria-pressed={gusta} aria-label={gusta ? 'Quitar me gusta' : 'Me gusta'} onClick={() => da(!gusta)} className={ICONO}><Icono n="corazon" lleno={gusta} className={cn('h-[28px] w-[28px]', gusta && 'text-[#F0284A]')} /></button>
                <button type="button" aria-label={cuenta.comentarios ? `Ver los ${cuenta.comentarios} comentarios` : 'Comentar'} onClick={() => alComentar(x)} className={ICONO}><Icono n="comentar" className="h-[27px] w-[27px]" /></button>
                <button type="button" aria-label="Compartir" onClick={() => void pasar({ titulo: x.autor, texto: x.texto, ruta: x.compartir })} className={ICONO}><Icono n="enviar" className="h-[26px] w-[26px]" /></button>
                {x.pedir && <Link to={x.pedir} onClick={() => alPerfil(x)} className="pulsable ml-auto mr-2.5 flex h-10 items-center rounded-full bg-primary px-[18px] text-[15px] font-semibold text-primary-foreground md:mr-0">Pedir para mi fecha</Link>}
            </div>
            <div className="px-4 md:px-0.5">
                {cuenta.likes > 0 && <p className="pt-0.5 text-[15px] font-bold text-foreground">{conPuntos(cuenta.likes)} me gusta</p>}
                {x.texto && (
                    <p className="pt-1 text-[15px] leading-[1.4] text-foreground [overflow-wrap:anywhere]">
                        <span className={cn(corta && 'line-clamp-2')}><span className="font-bold">{x.autor}</span> {x.texto}</span>
                        {corta && <button type="button" onClick={() => setEntero(true)} className="-my-2 inline-flex h-9 items-center font-medium text-muted-foreground">más</button>}
                    </p>
                )}
                {cuenta.comentarios > 0 && <button type="button" onClick={() => alComentar(x)} className="flex h-9 items-center text-[15px] text-muted-foreground">{cuenta.comentarios === 1 ? 'Ver el comentario' : `Ver los ${cuenta.comentarios} comentarios`}</button>}
            </div>
        </article>
    );
});

/** El hueco de una publicación mientras llega */
export const PublicacionEnBlanco = () => (
    <div aria-hidden className="animate-pulse max-md:-mx-4">
        <div className="flex items-center gap-3 px-4 pb-2.5 md:px-0.5"><span className="h-11 w-11 rounded-full bg-fill" /><span><span className="block h-4 w-32 rounded-full bg-fill" /><span className="mt-1.5 block h-3 w-20 rounded-full bg-fill" /></span></div>
        <span className="block aspect-[4/5] bg-fill md:rounded-[20px]" />
        <span className="mx-4 mt-4 block h-4 w-40 rounded-full bg-fill md:mx-0" />
    </div>
);
