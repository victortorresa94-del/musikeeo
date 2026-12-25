import { useEffect } from 'react';

/** Una conversación que ocupa toda la pantalla del móvil (`.charla-movil`): lo de detrás no se mueve y
 *  sigue al teclado de iOS, que no encoge la página sino que la tapa */
export function usePantallaEntera(puesta: boolean) {
    useEffect(() => {
        if (!puesta) return;
        const raiz = document.documentElement, antes = document.body.style.overflow, vv = window.visualViewport;
        document.body.style.overflow = 'hidden';
        const mide = () => { if (vv) { raiz.style.setProperty('--vv-h', `${vv.height}px`); raiz.style.setProperty('--vv-top', `${vv.offsetTop}px`); } };
        mide();
        vv?.addEventListener('resize', mide); vv?.addEventListener('scroll', mide);
        return () => {
            document.body.style.overflow = antes;
            vv?.removeEventListener('resize', mide); vv?.removeEventListener('scroll', mide);
            raiz.style.removeProperty('--vv-h'); raiz.style.removeProperty('--vv-top');
        };
    }, [puesta]);
}
