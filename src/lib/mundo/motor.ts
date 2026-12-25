// El motor del mundo de la furgoneta: la portada de la web y «Ruta» en la app.
//
// La furgoneta no se mueve del sitio: lo que pasa es el mundo, en capas a distinta velocidad. Sin
// WebGL ni React: imágenes con translate3d, para que vaya suave en un móvil corriente. Las medidas
// van en «u» (la altura del mundo partida entre --alto, ver mundo.css): a mayor pantalla, mayor mundo.

export interface OpcionesMundo {
    /** Cuántas paradas hay */
    cuantas: number;
    /** De una parada a la siguiente, en u */
    paso: number;
    /** Tras la última viene la primera (la portada). Si no, la carretera empieza y acaba (tus fechas) */
    enBucle: boolean;
    /** Parada en la que se empieza */
    inicio?: number;
    /** Sale sola hacia la siguiente después de estos milisegundos. 0: no conduce sola */
    espera?: number;
    /** La furgoneta sale hacia una parada (o la arrastran hasta ella): ya se puede cambiar el texto */
    alIr?: (i: number) => void;
    /** Se ha parado delante */
    alLlegar?: (i: number) => void;
}

export interface Mundo {
    irA: (i: number, sin?: 'salto') => void;
    /** Conducir sola o no (el botón de pausa) */
    sola: (si: boolean) => void;
    destruye: () => void;
}

/** Cuánto corre cada capa respecto a la carretera */
const PARALAJE = { cielo: 0.012, nube: 0.05, colinas: 0.3, arbol: 0.62, cerca: 1.38 } as const;
const CRUCERO = 640, ACELERA = 620, FRENA = 560;     // u/s y u/s²
const PERIMETRO = 0.0455 * 2 * Math.PI;              // de la rueda, en anchos de furgoneta

const modulo = (n: number, m: number) => ((n % m) + m) % m;

export function montaMundo(caja: HTMLElement, o: OpcionesMundo): Mundo {
    const todos = (q: string) => [...caja.querySelectorAll<HTMLElement>(`[data-m="${q}"]`)];
    const uno = (q: string) => caja.querySelector<HTMLElement>(`[data-m="${q}"]`);
    const paradas = todos('parada'), arboles = todos('arbol'), nubes = todos('nube'), llantas = todos('llanta');
    const cielo = uno('cielo'), colinas = uno('colinas'), carretera = uno('carretera'), cerca = uno('cerca'), furgo = uno('furgo');
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const total = o.paso * o.cuantas;
    let cam = (o.inicio ?? 0) * o.paso, vel = 0, meta: number | null = null;
    let u = 1, ancho = 0, anchoFurgo = 1, tejas = { colinas: 1, carretera: 1, cerca: 1 };
    let indice = o.inicio ?? 0, avisada = indice, fuera = false, visible = true, sola = !!o.espera && !quieto;
    let reloj = 0, antes = 0, hasta = 0, viento = 0, giro = 0, cabeceo = 0, vCabeceo = 0;
    let gesto: { x: number; cam: number; t: number; v: number; id: number; mueve: boolean } | null = null;

    const mide = () => {
        const r = caja.getBoundingClientRect();
        ancho = r.width;
        const estilo = getComputedStyle(caja), teja = (q: string) => Number.parseFloat(estilo.getPropertyValue(q)) || 1600;
        // Lo que hay por encima (la barra de estado del móvil) es solo cielo: no cuenta para la medida, como en 100cqh
        u = (r.height - Number.parseFloat(estilo.paddingTop)) / (Number.parseFloat(estilo.getPropertyValue('--alto')) || 900);
        anchoFurgo = (furgo?.offsetWidth ?? 1) / u || 1;
        tejas = { colinas: teja('--colinas'), carretera: teja('--carretera'), cerca: teja('--cerca') };
        pinta();
    };

    /** Cada cosa en su sitio para la cámara de ahora. En bucle, las que quedan atrás salen por delante */
    const coloca = (e: HTMLElement, x: number, corre: number, largo: number) => {
        let d = x - cam * corre;
        if (o.enBucle) d = modulo(d + largo / 2, largo) - largo / 2;
        const px = d * u, medio = e.offsetWidth || 400;
        const cabe = Math.abs(px) < ancho / 2 + medio + Math.abs(ancho * 0.2);
        e.style.visibility = cabe ? 'visible' : 'hidden';
        if (cabe) e.style.transform = `translate3d(${px.toFixed(2)}px, 0, 0)`;
    };

    function pinta() {
        const mueve = (e: HTMLElement | null, x: number) => { if (e) e.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`; };
        mueve(cielo, o.enBucle ? Math.sin((cam / total) * Math.PI * 2) * -14 * u : -cam * PARALAJE.cielo * u);
        mueve(colinas, -modulo(cam * PARALAJE.colinas, tejas.colinas) * u);
        mueve(carretera, -modulo(cam, tejas.carretera) * u);
        mueve(cerca, -modulo(cam * PARALAJE.cerca, tejas.cerca) * u);
        paradas.forEach((p, i) => coloca(p, i * o.paso, 1, total));
        arboles.forEach(a => coloca(a, Number(a.dataset.x) * PARALAJE.arbol, PARALAJE.arbol, total * PARALAJE.arbol));
        const cieloLargo = Math.max(2600, (ancho / u) * 1.5);
        nubes.forEach(n => {
            const d = modulo(Number(n.dataset.x) - cam * PARALAJE.nube + viento + cieloLargo / 2, cieloLargo) - cieloLargo / 2;
            n.style.transform = `translate3d(${(d * u).toFixed(2)}px, 0, 0)`;
        });
        giro = (cam / (anchoFurgo * PERIMETRO)) * 360;
        llantas.forEach(l => { l.style.transform = `rotate(${modulo(giro, 360).toFixed(1)}deg)`; });
        if (furgo) {
            const bache = Math.min(1, Math.abs(vel) / 300);
            const y = (Math.sin(cam * 0.031) * 0.9 + Math.sin(cam * 0.083) * 0.6) * bache + (quieto ? 0 : Math.sin(reloj * 0.034) * 0.18 * (1 - bache));
            furgo.style.transform = `translate3d(0, ${(y * u).toFixed(2)}px, 0) rotate(${cabeceo.toFixed(3)}deg)`;
        }
    }

    const cual = (c: number) => (o.enBucle ? modulo(Math.round(c / o.paso), o.cuantas) : Math.max(0, Math.min(o.cuantas - 1, Math.round(c / o.paso))));
    const sale = (i: number) => { if (i !== indice) { indice = i; o.alIr?.(i); } };
    const descansa = (ms: number) => { hasta = reloj + ms; };

    function paso(t: number) {
        if (fuera) return;
        const dt = Math.min(0.05, antes ? (t - antes) / 1000 : 0.016);
        antes = t; reloj += dt * 1000; viento += dt * 5;
        const vieja = vel;
        if (gesto?.mueve) { /* manda el dedo */ }
        else if (meta !== null) {
            const d = meta - cam, lejos = Math.abs(d);
            // Acelera, va a velocidad de crucero y frena a tiempo; lo último, suave
            const quiere = Math.sign(d) * Math.min(CRUCERO, lejos < 14 ? lejos * 5 : Math.sqrt(2 * FRENA * lejos) * 0.94);
            const tope = (Math.abs(quiere) < Math.abs(vel) ? FRENA * 2.2 : ACELERA) * dt;
            vel += Math.max(-tope, Math.min(tope, quiere - vel));
            cam += vel * dt;
            if (lejos < 0.6 && Math.abs(vel) < 6) {
                cam = meta; vel = 0; meta = null;
                if (o.enBucle) cam = modulo(cam, total);
                descansa(o.espera ?? 0);
                avisada = cual(cam); o.alLlegar?.(avisada);
            }
        } else if (sola && reloj > hasta) irA(indice + 1);
        // La carrocería cabecea al frenar y se echa atrás al salir, con su muelle
        const empuje = gesto?.mueve ? 0 : (vel - vieja) / Math.max(dt, 0.001);
        vCabeceo += ((-empuje / 620) * 0.85 - cabeceo) * 60 * dt - vCabeceo * 7 * dt;
        cabeceo = Math.max(-1.6, Math.min(1.6, cabeceo + vCabeceo * dt));
        pinta();
        if (visible) requestAnimationFrame(paso);
    }
    const arranca = () => { if (!fuera && visible && !quieto) { antes = 0; requestAnimationFrame(paso); } };

    function irA(i: number, salto?: 'salto') {
        const real = o.enBucle ? modulo(i, o.cuantas) : Math.max(0, Math.min(o.cuantas - 1, i));
        let d = real * o.paso - cam;
        if (o.enBucle) d = modulo(d + total / 2, total) - total / 2;     // por el lado corto
        if (o.enBucle && d < -o.paso * 0.5 && i === indice + 1) d += total;
        sale(real);
        if (quieto || salto) { cam += d; if (o.enBucle) cam = modulo(cam, total); vel = 0; meta = null; pinta(); o.alLlegar?.(real); descansa((o.espera ?? 0) * 2); }
        else meta = cam + d;
    }

    // ── Con el dedo o el ratón: se arrastra de lado; arriba y abajo sigue bajando la página
    const baja = (e: PointerEvent) => {
        if (e.button !== 0 || (e.target as HTMLElement).closest('[data-suelto]')) return;
        gesto = { x: e.clientX, cam, t: performance.now(), v: 0, id: e.pointerId, mueve: false };
    };
    const mueve = (e: PointerEvent) => {
        if (!gesto || e.pointerId !== gesto.id) return;
        const dx = e.clientX - gesto.x;
        if (!gesto.mueve) {
            if (Math.abs(dx) < 7) return;
            gesto.mueve = true; gesto.x = e.clientX; gesto.cam = cam; meta = null; vel = 0;
            caja.setPointerCapture(e.pointerId); caja.dataset.arrastra = '';
            return;
        }
        const ahora = performance.now(), nueva = gesto.cam - dx / u;
        let c = nueva;
        if (!o.enBucle) { const max = (o.cuantas - 1) * o.paso; if (c < 0) c *= 0.3; if (c > max) c = max + (c - max) * 0.3; }
        const v = (c - cam) / Math.max(0.008, (ahora - gesto.t) / 1000);
        gesto.v = gesto.v * 0.6 + v * 0.4; gesto.t = ahora; cam = c;
        if (quieto) pinta();
        sale(cual(cam));
    };
    const sube = (e: PointerEvent) => {
        if (!gesto || e.pointerId !== gesto.id) return;
        const g = gesto; gesto = null; delete caja.dataset.arrastra;
        if (!g.mueve) return;
        vel = Math.max(-1500, Math.min(1500, performance.now() - g.t > 90 ? 0 : g.v));
        let i = Math.round((cam + vel * 0.28) / o.paso);
        if (!o.enBucle) i = Math.max(0, Math.min(o.cuantas - 1, i));
        meta = i * o.paso; sale(cual(meta)); descansa((o.espera ?? 0) * 2);
        if (quieto) { cam = meta; meta = null; vel = 0; pinta(); }
        // El toque que acaba un arrastre no es un clic en la parada
        const para = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); };
        caja.addEventListener('click', para, { capture: true, once: true });
        setTimeout(() => caja.removeEventListener('click', para, { capture: true }), 60);
    };
    caja.addEventListener('pointerdown', baja); caja.addEventListener('pointermove', mueve);
    caja.addEventListener('pointerup', sube); caja.addEventListener('pointercancel', sube);
    const noArrastra = (e: Event) => e.preventDefault();
    caja.addEventListener('dragstart', noArrastra);

    const talla = new ResizeObserver(mide);
    talla.observe(caja);
    let enPantalla = true;
    const mira = () => { const si = enPantalla && !document.hidden; if (si === visible) return; visible = si; if (si) arranca(); };
    const ojo = new IntersectionObserver(([e]) => { enPantalla = e.isIntersecting; mira(); }, { rootMargin: '40px' });
    ojo.observe(caja);
    document.addEventListener('visibilitychange', mira);
    mide(); descansa(o.espera ?? 0); arranca();

    return {
        irA: (i, s) => { irA(i, s); descansa((o.espera ?? 0) * 2.4); },
        sola: si => { sola = si && !quieto; descansa(si ? 400 : 0); },
        destruye: () => {
            fuera = true; talla.disconnect(); ojo.disconnect(); document.removeEventListener('visibilitychange', mira);
            caja.removeEventListener('pointerdown', baja); caja.removeEventListener('pointermove', mueve);
            caja.removeEventListener('pointerup', sube); caja.removeEventListener('pointercancel', sube);
            caja.removeEventListener('dragstart', noArrastra);
        },
    };
}
