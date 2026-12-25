import { useEffect, useRef, useState } from 'react';

// Un vídeo sin sonido que se pone solo cuando está a la vista y se para al salir. Hasta que se
// acerca no descarga nada, y con «reducir movimiento» se queda en la foto. Si falla, avisa.
export function VideoSolo({ src, poster, className, onFallo }: { src: string; poster?: string; className?: string; onFallo?: () => void }) {
    const ref = useRef<HTMLVideoElement>(null);
    const [cerca, setCerca] = useState(false);
    useEffect(() => {
        const v = ref.current;
        if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const acerca = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCerca(true); acerca.disconnect(); } }, { rootMargin: '300px 0px' });
        const visto = new IntersectionObserver(([e]) => {
            if (e.intersectionRatio >= 0.55) v.play().catch(() => { /* el navegador no deja: se queda la foto */ });
            else v.pause();
        }, { threshold: [0, 0.55] });
        acerca.observe(v);
        visto.observe(v);
        return () => { acerca.disconnect(); visto.disconnect(); };
    }, []);
    // Al llegar el vídeo con la tarjeta ya a la vista, arranca
    useEffect(() => {
        const v = ref.current;
        if (!cerca || !v) return;
        const r = v.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.3) v.play().catch(() => { /* igual */ });
    }, [cerca]);
    return <video ref={ref} src={cerca ? src : undefined} poster={poster || undefined} muted loop playsInline preload="none" aria-hidden className={className}
        onError={() => { if (cerca) onFallo?.(); }} />;
}
