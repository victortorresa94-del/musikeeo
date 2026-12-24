import { useEffect, useRef, useState, type PointerEvent as Puntero } from 'react';
import type { Cinta } from '../../lib/web/cinta';
import { cuandoHayaCalma, puede3D } from '../../lib/web/calma';
import { PLATOS } from '../../lib/web/platos';
import { Comanda } from './Comanda';
import { Mas } from './Iconos';
import { Rodillo } from './Rodillo';

/** La portada: «Pide una banda como pides sushi», y la cinta pasa de verdad. Se arrastra, se cogen
 *  platos y cae la comanda. Sin 3D (o con menos movimiento) queda la misma escena quieta. */
export function HeroCinta() {
    const lienzo = useRef<HTMLCanvasElement>(null);
    const etiqueta = useRef<HTMLButtonElement>(null);
    const seccion = useRef<HTMLElement>(null);
    const cinta = useRef<Cinta | null>(null);
    const gesto = useRef<{ x: number; y: number; arrastra: boolean } | null>(null);
    const [viva, setViva] = useState(false);
    const [foco, setFoco] = useState(0);
    const [cogidos, setCogidos] = useState<string[]>([]);

    useEffect(() => {
        const c = lienzo.current, s = seccion.current;
        if (!c || !s || !puede3D()) return;
        let fuera = false, ojo: IntersectionObserver | undefined;
        let alto = window.innerWidth < 640;
        const monta = async () => {
            const { montaCinta } = await import('../../lib/web/cinta');
            if (fuera) return;
            try {
                cinta.current = montaCinta(c, PLATOS, {
                    alEnfocar: setFoco,
                    alEmpezar: () => setViva(true),
                    alMover: (x, y, escala, balanceo) => {
                        const e = etiqueta.current;
                        if (!e) return;
                        // Siempre entera: si el borde del plato queda en la esquina, el papel se mete hacia dentro
                        const dentro = Math.min(x - 18, c.clientWidth - e.offsetWidth - 14), baja = Math.min(y + 16, c.clientHeight - e.offsetHeight - 16);
                        e.style.visibility = 'visible';
                        e.style.transform = `translate3d(${dentro}px, ${baja}px, 0) rotate(${Math.max(-22, Math.min(22, balanceo * 7)) + 2}deg) scale(${Math.min(1, 0.72 + escala * 0.16)})`;
                    },
                }, { alto });
            } catch { return; }     // sin WebGL de verdad: se queda la imagen
            const mira = () => cinta.current?.pausa(document.hidden || !visible);
            let visible = true;
            ojo = new IntersectionObserver(([e]) => { visible = e.isIntersecting; mira(); }, { rootMargin: '80px' });
            ojo.observe(s);
            document.addEventListener('visibilitychange', mira);
            limpia = () => document.removeEventListener('visibilitychange', mira);
        };
        let limpia = () => {};
        const deja = cuandoHayaCalma(() => void monta());
        // De móvil a tableta (o al girar) cambia el encuadre: se monta otra vez
        const gira = () => {
            if ((window.innerWidth < 640) === alto || !cinta.current) return;
            alto = !alto; ojo?.disconnect(); limpia(); cinta.current.destruye(); cinta.current = null; setViva(false); void monta();
        };
        window.addEventListener('resize', gira);
        return () => { fuera = true; deja(); limpia(); ojo?.disconnect(); window.removeEventListener('resize', gira); cinta.current?.destruye(); cinta.current = null; };
    }, []);

    const coge = (i: number) => {
        const p = PLATOS[i % PLATOS.length];
        if (cogidos.includes(p.id)) return;
        const caja = cinta.current?.caja(i);
        cinta.current?.coge(i);
        setCogidos(c => [...c, p.id]);
        // La figura vuela del plato a su línea de la comanda
        if (caja && seccion.current) {
            const base = seccion.current.getBoundingClientRect();
            const img = new Image();
            img.src = p.figura; img.alt = '';
            const ancho = caja.alto * p.medida[0] / p.medida[1];
            Object.assign(img.style, { position: 'absolute', left: `${caja.x - ancho / 2}px`, top: `${caja.y}px`, width: `${ancho}px`, height: `${caja.alto}px`, zIndex: '30', pointerEvents: 'none', willChange: 'transform' });
            seccion.current.append(img);
            requestAnimationFrame(() => requestAnimationFrame(() => {
                const sitio = seccion.current?.querySelector(`[data-plato="${p.id}"] img`)?.getBoundingClientRect();
                const dx = (sitio ? sitio.left + sitio.width / 2 : window.innerWidth / 2) - base.left - caja.x;
                const dy = (sitio ? sitio.top + sitio.height / 2 : window.innerHeight * 0.8) - base.top - (caja.y + caja.alto / 2);
                const fin = 34 / caja.alto;
                img.animate([
                    { transform: 'none', easing: 'cubic-bezier(.4,0,.6,1)' },
                    { transform: `translateY(${caja.alto * 0.05}px) scale(1.05, 0.88)`, offset: 0.13, easing: 'cubic-bezier(.2,.7,.3,1)' },
                    { transform: `translate(${dx * 0.1}px, ${-caja.alto * 0.4}px) rotate(-5deg)`, offset: 0.42, easing: 'cubic-bezier(.55,0,.3,1)' },
                    { transform: `translate(${dx}px, ${dy}px) rotate(3deg) scale(${fin})` },
                ], { duration: 820, fill: 'forwards' }).finished.then(() => img.remove(), () => img.remove());
            }));
        }
    };

    const punto = (e: Puntero) => { const r = lienzo.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    const baja = (e: Puntero<HTMLCanvasElement>) => { if (e.button === 0) gesto.current = { x: e.clientX, y: e.clientY, arrastra: false }; };
    const mueve = (e: Puntero<HTMLCanvasElement>) => {
        const c = cinta.current, g = gesto.current;
        if (!c) return;
        const [x, y] = punto(e);
        c.puntero(x, y);
        if (g) {
            if (!g.arrastra && Math.abs(e.clientX - g.x) > 6) { g.arrastra = true; lienzo.current!.setPointerCapture(e.pointerId); c.encima(null); }
            if (g.arrastra) { c.empuja(e.clientX - g.x); g.x = e.clientX; }
        } else if (e.pointerType === 'mouse') {
            const i = c.platoEn(x, y);
            c.encima(i);
            lienzo.current!.style.cursor = i === null ? 'grab' : 'pointer';
        }
    };
    const sube = (e: Puntero<HTMLCanvasElement>) => {
        const c = cinta.current, g = gesto.current;
        gesto.current = null;
        if (!c || !g) return;
        if (g.arrastra) return c.suelta();
        const [x, y] = punto(e), i = c.platoEn(x, y);
        if (i !== null) coge(i);
    };
    const deja = () => { if (gesto.current?.arrastra) cinta.current?.suelta(); gesto.current = null; cinta.current?.encima(null); };

    // En el móvil la comanda sale por abajo: la cinta sube para dejarle sitio
    const hay = cogidos.length > 0;
    useEffect(() => { cinta.current?.aparta(hay && window.innerWidth < 640 ? 96 : 0); }, [hay, viva]);

    const enfocado = PLATOS[foco % PLATOS.length];
    const comanda = cogidos.map(id => PLATOS.find(p => p.id === id)!);

    return (
        <section ref={seccion} aria-labelledby="titular" className="relative isolate h-[100svh] min-h-[640px] overflow-clip md:max-h-[1100px]">
            {/* La misma escena, quieta: es lo primero que se ve y lo que queda si no hay 3D */}
            <picture>
                <source media="(max-width: 639px)" srcSet="/images/web/cinta-movil.webp" width={780} height={1560} />
                <img src="/images/web/cinta.webp" width={2592} height={1080} alt="" fetchPriority="high"
                    className={`absolute inset-0 -z-10 h-full w-full object-cover object-left-bottom transition-opacity duration-500 ${viva ? 'opacity-0' : ''}`} />
            </picture>
            <canvas ref={lienzo} aria-hidden onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={deja} onPointerLeave={deja}
                className={`absolute inset-0 h-full w-full touch-pan-y select-none transition-opacity duration-500 ${viva ? 'opacity-100' : 'opacity-0'}`} />

            <div className="ancho pointer-events-none relative pt-[calc(var(--cab)+min(4.4svh,44px))]">
                <h1 id="titular" className="titular titular-heroe">
                    <span className="sr-only">Pide una banda como pides sushi</span>
                    <span aria-hidden className="block whitespace-nowrap">Pide <Rodillo texto={enfocado.pide} /></span>
                    <span aria-hidden className="block">como pides sushi.</span>
                </h1>
                <p className="bajada bajada-heroe mt-[min(20px,2.4svh)] max-w-[19em] text-tinta-suave sm:max-w-none">Músicos, técnicos, salas y equipo. Eliges, escuchas y hablas directo.</p>
                {/* Con platos cogidos, el botón amarillo es el de la comanda; en el móvil, además, le deja el sitio */}
                <div className={`pointer-events-auto mt-[min(28px,3.2svh)] flex w-fit flex-wrap items-center gap-x-4 gap-y-2 transition-opacity duration-300 sm:gap-x-6 ${hay ? 'max-sm:invisible max-sm:opacity-0' : ''}`}>
                    <a href="/explorar" className={`boton max-sm:px-5 ${hay ? 'boton-negro' : 'boton-amarillo'}`}>Ver qué hay cerca</a>
                    <a href="/publicar" className="enlace py-2 max-sm:text-[16px]">Publicar mi fecha</a>
                </div>
            </div>

            {/* La etiqueta de papel, atada al plato que tienes delante */}
            <button ref={etiqueta} type="button" onClick={() => coge(foco)} hidden={cogidos.includes(enfocado.id)}
                aria-label={`Coger: ${enfocado.nombre}`} className="etiqueta invisible absolute left-0 top-0 z-10">
                <span className="block max-w-[9.5em] text-left text-[17px] font-semibold leading-[1.15]">{enfocado.nombre}</span>
                <span className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-medium text-tinta-suave">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-amarillo text-tinta"><Mas className="h-3.5 w-3.5" /></span>Coger
                </span>
            </button>

            {hay && <Comanda platos={comanda} alVaciar={() => setCogidos([])} />}

            {/* Lo mismo que lleva la cinta, para quien no usa el ratón ni ve el 3D */}
            <nav aria-label="Qué se puede pedir" className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:inset-x-5 focus-within:bottom-5 focus-within:z-30 focus-within:rounded-2xl focus-within:bg-white focus-within:p-5 focus-within:shadow-e3">
                <ul className="flex flex-wrap gap-x-5 gap-y-2">
                    {PLATOS.map(p => <li key={p.id}><a href={p.destino} className="enlace">{p.nombre}</a></li>)}
                </ul>
            </nav>
        </section>
    );
}
