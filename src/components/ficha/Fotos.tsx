import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { VideoSolo } from '../feed/VideoSolo';
import { Icono } from '../layout/iconos';
import { Foto } from '../tarjetas/Foto';

const FLECHA = 'pulsable absolute top-1/2 z-[1] hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-background text-foreground shadow-e2 disabled:hidden md:flex';

/** Las fotos de una ficha: se pasan con el dedo (o con las flechas) y al tocarlas se ven enteras. Si
 *  tiene vídeo, va el primero */
export function Fotos({ fotos, figura, clave, de, video, cara, holgura = 'h-[84%] w-[84%]', children }: {
    fotos: string[];
    /** Lo que sale sin fotos */
    figura: string; clave: string;
    /** De qué o de quién son, para quien no las ve */
    de: string;
    video?: { src: string; poster?: string; alVer: () => void };
    /** Son de una persona: en apaisado no se le corta la cabeza */
    cara?: boolean;
    holgura?: string;
    /** Encima de las fotos: «Vendido», el día del bolo */
    children?: ReactNode;
}) {
    const caja = useRef<HTMLDivElement>(null), [cual, setCual] = useState(0), [entera, setEntera] = useState(false), [malas, setMalas] = useState<string[]>([]), [sinVideo, setSinVideo] = useState(false);
    const van = fotos.filter(f => !malas.includes(f)), conVideo = !!video && !sinVideo, n = van.length + (conVideo ? 1 : 0), alto = 'aspect-square md:aspect-auto md:h-[min(560px,60vh)]';
    const a = (i: number, suave = true) => caja.current?.scrollTo({ left: caja.current.clientWidth * i, behavior: suave ? 'smooth' : 'instant' });
    if (!n) return <div className="relative"><Foto figura={figura} clave={clave} prioridad grande className={cn(alto, 'rounded-none md:rounded-[24px]')} holgura={holgura} />{children}</div>;
    return (
        <div>
            <div className="group relative overflow-hidden md:rounded-[24px]">
                <div ref={caja} onScroll={e => setCual(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))} className="flex snap-x snap-mandatory overflow-x-auto hide-scrollbar">
                    {conVideo && (
                        <button type="button" onClick={video.alVer} aria-label={`Ver el vídeo de ${de}`} className={cn('relative w-full shrink-0 snap-center bg-fill', alto)}>
                            {video.poster && <img src={video.poster} alt="" fetchPriority="high" decoding="async" className={cn('absolute inset-0 h-full w-full object-cover', cara && 'md:object-[50%_22%]')} />}
                            <VideoSolo src={video.src} poster={video.poster} onFallo={() => setSinVideo(true)} className={cn('absolute inset-0 h-full w-full object-cover', cara && 'md:object-[50%_30%]')} />
                            <span className="absolute bottom-10 left-4 flex h-9 items-center gap-1.5 rounded-full bg-black/60 pl-3 pr-3.5 text-[14px] font-semibold text-white md:bottom-4"><Icono n="feed" lleno className="h-4 w-4" />Ver el vídeo</span>
                        </button>
                    )}
                    {van.map((f, i) => (
                        <button key={f} type="button" onClick={() => setEntera(true)} aria-label={`Foto ${i + 1} de ${de}`} className={cn('relative w-full shrink-0 snap-center bg-fill', alto)}>
                            <img src={f} alt="" loading={i || conVideo ? 'lazy' : undefined} fetchPriority={i || conVideo ? undefined : 'high'} decoding="async" draggable={false} onError={() => setMalas(m => [...m, f])}
                                className={cn('absolute inset-0 h-full w-full object-cover', cara && 'md:object-[50%_22%]')} />
                        </button>
                    ))}
                </div>
                {children}
                {n > 1 && (
                    <>
                        <span aria-hidden className="absolute bottom-10 right-4 flex h-8 items-center rounded-full bg-black/60 px-3 text-[14px] font-semibold tabular-nums text-white md:hidden">{cual + 1}/{n}</span>
                        <button type="button" aria-label="La anterior" disabled={cual === 0} onClick={() => a(cual - 1)} className={cn(FLECHA, 'left-4')}><ChevronLeft className="h-6 w-6" /></button>
                        <button type="button" aria-label="La siguiente" disabled={cual >= n - 1} onClick={() => a(cual + 1)} className={cn(FLECHA, 'right-4')}><ChevronRight className="h-6 w-6" /></button>
                    </>
                )}
            </div>
            {n > 1 && (
                <div className="mt-3 hidden gap-3 overflow-x-auto hide-scrollbar md:flex">
                    {[...(conVideo ? [video.poster ?? van[0]] : []), ...van].map((f, i) => (
                        <button key={`${f}${i}`} type="button" onClick={() => a(i)} aria-label={`Ir a la ${i + 1}`} aria-current={i === cual} className={cn('relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-[14px] bg-fill', i === cual ? 'ring-2 ring-inset ring-foreground' : 'opacity-75 hover:opacity-100')}>
                            <img src={f} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />{i === cual && <span aria-hidden className="absolute inset-0 rounded-[14px] ring-[3px] ring-inset ring-foreground" />}
                            {conVideo && i === 0 && <Icono n="feed" lleno className="absolute inset-0 m-auto h-6 w-6 text-white drop-shadow" />}
                        </button>
                    ))}
                </div>
            )}
            {entera && <Enteras fotos={van} desde={Math.max(0, cual - (conVideo ? 1 : 0))} de={de} alCerrar={() => setEntera(false)} />}
        </div>
    );
}

/** Las fotos enteras, sobre negro */
function Enteras({ fotos, desde, de, alCerrar }: { fotos: string[]; desde: number; de: string; alCerrar: () => void }) {
    const caja = useRef<HTMLDivElement>(null), cierra = useRef<HTMLButtonElement>(null), [cual, setCual] = useState(desde);
    const a = (d: 1 | -1) => caja.current?.scrollBy({ left: d * caja.current.clientWidth, behavior: 'smooth' });
    useEffect(() => {
        const antes = document.activeElement as HTMLElement | null, scroll = document.body.style.overflow, c = caja.current;
        document.body.style.overflow = 'hidden';
        c?.scrollTo({ left: c.clientWidth * desde, behavior: 'instant' });
        cierra.current?.focus({ preventScroll: true });
        return () => { document.body.style.overflow = scroll; antes?.focus?.({ preventScroll: true }); };
    }, [desde]);
    useEffect(() => {
        const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') alCerrar(); else if (e.key === 'ArrowRight') a(1); else if (e.key === 'ArrowLeft') a(-1); };
        window.addEventListener('keydown', tecla);
        return () => window.removeEventListener('keydown', tecla);
    }, [alCerrar]);
    const boton = 'pulsable absolute z-[1] flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white';
    return createPortal(
        <div role="dialog" aria-modal="true" aria-label={`Fotos de ${de}`} className="fixed inset-0 z-[90] bg-black">
            <div ref={caja} onScroll={e => setCual(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))} className="flex h-full snap-x snap-mandatory overflow-x-auto hide-scrollbar">
                {fotos.map((f, i) => <button key={f} type="button" tabIndex={-1} aria-label={`Foto ${i + 1} de ${de}. Tocar la cierra`} onClick={alCerrar} className="flex h-full w-full shrink-0 snap-center items-center justify-center md:p-10"><img src={f} alt="" loading={Math.abs(i - desde) > 1 ? 'lazy' : undefined} decoding="async" className="max-h-full max-w-full object-contain" /></button>)}
            </div>
            <button ref={cierra} type="button" onClick={alCerrar} aria-label="Cerrar" className={cn(boton, 'right-4 top-[calc(env(safe-area-inset-top)+12px)]')}><X className="h-6 w-6" /></button>
            {fotos.length > 1 && (
                <>
                    <span aria-hidden className="absolute left-1/2 top-[calc(env(safe-area-inset-top)+20px)] -translate-x-1/2 text-[16px] font-semibold tabular-nums text-white">{cual + 1} de {fotos.length}</span>
                    <button type="button" aria-label="La anterior" onClick={() => a(-1)} className={cn(boton, 'left-5 top-1/2 hidden -translate-y-1/2 md:flex')}><ChevronLeft className="h-6 w-6" /></button>
                    <button type="button" aria-label="La siguiente" onClick={() => a(1)} className={cn(boton, 'right-5 top-1/2 hidden -translate-y-1/2 md:flex')}><ChevronRight className="h-6 w-6" /></button>
                </>
            )}
        </div>, document.body);
}
