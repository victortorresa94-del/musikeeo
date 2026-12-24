import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { giroDe } from '../../lib/carteles';
import { colgar, rejaDe, type Pieza, type Seccion, type Sitio } from '../../lib/muro';

// La pared: coloca cada papel donde le toca y los mueve cuando cambias la frase. Lo que ya no pinta
// nada, se cae; lo nuevo se cuelga. Todo en el mismo contenedor, para que un papel pueda viajar de
// «en Girona» a «un poco más lejos» sin desaparecer.

const TANDA = 24;       // los que se cuelgan seguidos, uno detrás de otro
// Hasta dónde se había colgado en cada visita: al volver de una ficha, la pared está entera donde la dejaste
const hastaDonde = new Map<string, number>();

/** Un papel que se quita: su copia se despega y cae. Solo si se estaba viendo */
function caer(el: HTMLElement) {
    const r = el.getBoundingClientRect(), pared = el.parentElement;
    if (!pared || r.bottom < 0 || r.top > window.innerHeight || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const copia = el.cloneNode(true) as HTMLElement;
    queueMicrotask(() => {
        // Si sigue puesto (o se ha ido la página entera), no hay nada que caer
        if (el.isConnected || !pared.isConnected) return;
        copia.classList.add('se-cae');
        copia.setAttribute('aria-hidden', 'true');
        copia.inert = true;
        pared.append(copia);
        window.setTimeout(() => copia.remove(), 620);
    });
}

function Colgada({ s, orden, yaEstaba, children }: { s: Sitio; orden: number; yaEstaba: boolean; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null), [quieta] = useState(yaEstaba);
    useLayoutEffect(() => { const el = ref.current; return () => { if (el) caer(el); }; }, []);
    return (
        <div ref={ref} data-clave={s.clave} className="pieza" style={{ width: s.ancho, height: s.alto, transform: `translate3d(${s.x}px, ${s.y}px, 0)` }}>
            <div className={quieta ? undefined : 'pieza-cuelga'} style={{ '--orden': orden, '--de': `${giroDe(`${s.clave}d`, 7)}deg` } as CSSProperties}>{children}</div>
        </div>
    );
}

interface Medidas { ancho: number; altos: Record<string, number> }
const iguales = (a: Medidas, b: Medidas) => a.ancho === b.ancho && Object.keys(b.altos).every(k => a.altos[k] === b.altos[k]);

export function Pared({ secciones, pieza, visita = '', alVer }: {
    secciones: Seccion[];
    /** Lo que se pinta en cada sitio; las primeras, con prisa */
    pieza: (p: Pieza, prisa: boolean) => ReactNode;
    /** La entrada del historial: al volver a ella, los papeles ya están puestos */
    visita?: string;
    /** Ha estado a la vista un segundo */
    alVer?: (clave: string) => void;
}) {
    const caja = useRef<HTMLDivElement>(null), fondo = useRef<HTMLDivElement>(null);
    const [medidas, setMedidas] = useState<Medidas>({ ancho: 0, altos: {} });
    const [vuelve, setVuelve] = useState(() => !!visita && hastaDonde.has(visita));
    const [hasta, setHasta] = useState(() => (visita && hastaDonde.get(visita)) || window.innerHeight * 2.2);
    useEffect(() => { if (visita) hastaDonde.set(visita, hasta); }, [visita, hasta]);
    const letreros = secciones.map(s => `${s.titulo}${s.nota ?? ''}`).join('|');

    // El ancho manda en las columnas, y lo que ocupan los letreros, en lo que va debajo
    useLayoutEffect(() => {
        const c = caja.current;
        if (!c) return;
        const mide = (): Medidas => ({ ancho: c.clientWidth, altos: Object.fromEntries([...c.querySelectorAll<HTMLElement>('[data-letrero]')].map(h => [h.dataset.letrero!, h.offsetHeight])) });
        const pone = () => { const m = mide(); setMedidas(antes => iguales(antes, m) ? antes : m); };
        pone();
        const ojo = new ResizeObserver(() => flushSync(pone));
        ojo.observe(c);
        c.querySelectorAll('[data-letrero]').forEach(h => ojo.observe(h));
        return () => ojo.disconnect();
    }, [letreros]);

    const { titulos, sitios, alto, columnas } = useMemo(() => {
        const base = rejaDe(medidas.ancho || 1), titulos: { id: string; texto: string; nota?: string; y: number }[] = [], sitios: (Sitio & { p: Pieza })[] = [];
        let y = 0;
        secciones.forEach((s, i) => {
            const r = s.protagonista ? rejaDe(medidas.ancho || 1, s.piezas.length) : base, estrecha = base.columnas === 2;
            if (i) y += base.hy * (estrecha ? 1.7 : 1.5);
            if (s.titulo) { titulos.push({ id: s.id, texto: s.titulo, nota: s.nota, y }); y += (medidas.altos[s.id] ?? 36) + (estrecha ? 22 : 32); }
            const c = colgar(s.piezas, r), porClave = new Map(s.piezas.map(p => [p.clave, p]));
            for (const x of c.sitios) sitios.push({ ...x, y: x.y + y, p: porClave.get(x.clave)! });
            y += c.alto;
        });
        return { titulos, sitios, alto: Math.round(y), columnas: base.columnas };
    }, [secciones, medidas]);

    // El alto está puesto desde el principio (al volver atrás, el navegador cae donde estabas), pero
    // los papeles se van colgando según bajas
    const quedan = medidas.ancho > 0 && hasta < alto;
    useEffect(() => {
        const el = fondo.current;
        if (!el || !quedan) return;
        const ojo = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            const visto = window.innerHeight - (caja.current?.getBoundingClientRect().top ?? 0);
            setHasta(h => Math.max(h, visto) + window.innerHeight * 1.6);
        }, { rootMargin: '9999999px 0px 1100px 0px' });
        ojo.observe(el);
        return () => ojo.disconnect();
    }, [quedan, hasta]);
    const puestos = useMemo(() => medidas.ancho ? sitios.filter(s => s.y < hasta) : [], [sitios, hasta, medidas.ancho]);

    useEffect(() => { if (vuelve && puestos.length) { const t = window.setTimeout(() => setVuelve(false), 400); return () => window.clearTimeout(t); } }, [vuelve, puestos.length]);

    useVistos(caja, puestos, alVer);
    return (
        <div ref={caja} className="relative" style={{ height: medidas.ancho ? alto : undefined, minHeight: medidas.ancho ? undefined : '100vh' }}>
            {titulos.map(t => (
                <div key={t.id} data-letrero={t.id} className="letrero" style={{ transform: `translateY(${t.y}px)` }}>
                    <h2>{t.texto}</h2>
                    {t.nota && <p className="font-sans">{t.nota}</p>}
                </div>
            ))}
            {puestos.map((s, i) => <Colgada key={s.clave} s={s} orden={Math.min(14, i % TANDA)} yaEstaba={vuelve}>{pieza(s.p, i < columnas * 2)}</Colgada>)}
            <div ref={fondo} aria-hidden className="absolute left-0 h-px w-px" style={{ top: Math.max(0, Math.min(hasta, alto) - 1) }} />
        </div>
    );
}

/** Avisa, una vez por papel, de los que han estado a la vista un segundo */
function useVistos(caja: React.RefObject<HTMLDivElement | null>, puestos: Sitio[], alVer?: (clave: string) => void) {
    const vistos = useRef(new Set<string>()), aviso = useRef(alVer);
    useEffect(() => { aviso.current = alVer; }, [alVer]);
    const ojo = useRef<IntersectionObserver | null>(null);
    const relojes = useRef(new Map<Element, number>());
    const empezar = useCallback(() => {
        const espera = relojes.current;
        return new IntersectionObserver(es => es.forEach(e => {
            const clave = (e.target as HTMLElement).dataset.clave!, t = espera.get(e.target);
            if (e.intersectionRatio >= 0.6) {
                if (t === undefined && !vistos.current.has(clave)) espera.set(e.target, window.setTimeout(() => { vistos.current.add(clave); aviso.current?.(clave); ojo.current?.unobserve(e.target); }, 1000));
            } else if (t !== undefined) { window.clearTimeout(t); espera.delete(e.target); }
        }), { threshold: [0, 0.6] });
    }, []);
    useEffect(() => {
        const espera = relojes.current;
        return () => { ojo.current?.disconnect(); ojo.current = null; espera.forEach(t => window.clearTimeout(t)); espera.clear(); };
    }, []);
    useEffect(() => {
        if (!aviso.current) return;
        ojo.current ??= empezar();
        caja.current?.querySelectorAll<HTMLElement>('.pieza[data-clave]:not(.se-cae)').forEach(el => { if (!vistos.current.has(el.dataset.clave!)) ojo.current!.observe(el); });
    }, [puestos, caja, empezar]);
}
