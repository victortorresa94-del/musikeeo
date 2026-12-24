// Cuándo se puede montar algo en 3D: si la persona pide menos movimiento, ahorra datos o el
// navegador no puede, se queda la imagen quieta, que ya cuenta lo mismo.

export const menosMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function puede3D(): boolean {
    if (menosMovimiento()) return false;
    const red = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (red?.saveData || /2g/.test(red?.effectiveType || '')) return false;
    try {
        const c = document.createElement('canvas');
        return !!c.getContext('webgl2');
    } catch { return false; }
}

/** Después de que la página esté pintada y quieta: el 3D no compite con lo que se lee */
export function cuandoHayaCalma(f: () => void): () => void {
    let vale = true;
    const ya = () => { if (vale) f(); };
    const espera = () => ('requestIdleCallback' in window ? window.requestIdleCallback(ya, { timeout: 1200 }) : setTimeout(ya, 200));
    if (document.readyState === 'complete') espera();
    else window.addEventListener('load', espera, { once: true });
    return () => { vale = false; window.removeEventListener('load', espera); };
}
