// Un papel del muro viaja hasta su ficha (y vuelve a su sitio). Es la transición de vistas del
// navegador; donde no la hay, o si la persona pide menos movimiento, se va sin más.

/** Las pantallas que enseñan un papel en grande */
export const ES_FICHA = /^\/(eventos|market|artist|profile)\/(?!create$|crear$)[^/?]+(\?|$)/;

type Doc = Document & { startViewTransition?: (f: () => Promise<void> | void) => { finished: Promise<void>; ready: Promise<void> } };

/** Espera a que lo nuevo esté pintado. Durante la transición no hay fotogramas: se mira el documento */
function hasta<T>(mira: () => T | null, tope = 500): Promise<T | null> {
    return new Promise(ok => {
        const ya = mira();
        if (ya) { ok(ya); return; }
        const fin = (x: T | null) => { ojo.disconnect(); window.clearTimeout(reloj); ok(x); };
        const ojo = new MutationObserver(() => { const x = mira(); if (x) fin(x); });
        const reloj = window.setTimeout(() => fin(null), tope);
        ojo.observe(document.body, { childList: true, subtree: true });
    });
}
const grande = (ruta: string) => document.querySelector<HTMLElement>(`[data-papel="${CSS.escape(ruta.split('?')[0])}"]`);
const quieto = () => !(document as Doc).startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// A qué altura estaba cada pantalla al irse: durante la transición el navegador aún no ha vuelto allí
const alturas = new Map<string, number>();
const entrada = () => (window.history.state as { key?: string } | null)?.key ?? 'primera';
const conNombre = (e: HTMLElement | null | undefined, n: string) => { if (e) e.style.viewTransitionName = n; };

/** Del muro a su ficha */
export function descolgar(papel: HTMLElement, ruta: string, ir: () => void) {
    if (quieto()) { ir(); return; }
    alturas.set(entrada(), window.scrollY);
    // Si ya había uno en grande (de ficha a ficha), ese se queda
    document.querySelectorAll<HTMLElement>('[data-papel]').forEach(e => conNombre(e, 'none'));
    conNombre(papel, 'papel');
    const t = (document as Doc).startViewTransition!(async () => { ir(); await hasta(() => grande(ruta)); conNombre(papel, ''); });
    t.ready.catch(() => { /* la saltó el navegador: la página ya es la nueva */ });
}

/** De su ficha a su sitio en el muro, si se le ve. Lo recién colgado sale de la pantalla de colgar
 *  (`ruta`) y cae en el sitio de `cual` */
export function colgarDeNuevo(ruta: string, volver: () => void, cual = ruta) {
    const e = grande(ruta);
    if (quieto() || !e) { volver(); return; }
    let sitio: HTMLElement | null = null;
    const t = (document as Doc).startViewTransition!(async () => {
        volver();
        const a = await hasta(() => grande(ruta) ? null : document.querySelector<HTMLElement>(`.colgado[href="${CSS.escape(cual)}"], .colgado a[href="${CSS.escape(cual)}"]`), 360);
        const y = alturas.get(entrada());
        if (y !== undefined) window.scrollTo(0, y);
        sitio = a?.closest<HTMLElement>('.colgado') ?? null;
        const r = sitio?.getBoundingClientRect();
        if (r && r.bottom > 0 && r.top < window.innerHeight) conNombre(sitio, 'papel');
    });
    t.ready.catch(() => { /* idem */ });
    void t.finished.finally(() => conNombre(sitio, ''));
}
