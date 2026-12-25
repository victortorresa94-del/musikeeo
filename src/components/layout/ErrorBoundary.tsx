import { Component, type ErrorInfo, type ReactNode } from 'react';
import { quitaArranque } from '../../lib/arranque';
import { Sentry } from '../../lib/sentry';
import { cn } from '../../lib/utils';
import { AMARILLO, ENLACE, SECCION } from '../ui/estilos';

// Una pantalla que se carga aparte y no ha llegado: no hay red, o hubo un despliegue y ya no existe
const PIEZA = /dynamically imported module|Importing a module script failed|module script/i;

/** Si una pantalla se rompe, se dice y se sale de ahí. Va dos veces: alrededor de cada pantalla
 *  (MainLayout), para que el menú siga en su sitio, y alrededor de todo (main.tsx).
 *  `ruta`: al ir a otra pantalla se vuelve a intentar */
export class ErrorBoundary extends Component<{ children?: ReactNode; ruta?: string }, { error: Error | null }> {
    state: { error: Error | null } = { error: null };

    static getDerivedStateFromError(error: Error) { return { error }; }

    componentDidCatch(error: Error, info: ErrorInfo) {
        quitaArranque();
        // Si es por un despliegue se recarga UNA vez en vez de enseñar el error (la regla, en index.html)
        const recargar = (window as unknown as { __mkRecargaUnaVez?: () => boolean }).__mkRecargaUnaVez;
        if (PIEZA.test(error?.message ?? '') && recargar?.()) return;
        console.error('No se ha podido pintar la pantalla', error, info.componentStack);
        Sentry.captureException(error, { extra: { componentStack: info.componentStack } });
    }

    componentDidUpdate(antes: { ruta?: string }) {
        if (this.state.error && antes.ruta !== this.props.ruta) this.setState({ error: null });
    }

    render() {
        const { error } = this.state;
        if (!error) return this.props.children;
        const sinRed = !navigator.onLine && PIEZA.test(error.message ?? '');
        return (
            <div role="alert" className="grid min-h-[calc(100dvh-var(--menu)-var(--pie)-24px)] place-content-center justify-items-center bg-background px-6 py-10 text-center text-foreground">
                <img src="/images/figuras/cable.webp" alt="" className="h-32 w-32 object-contain md:h-40 md:w-40" />
                <h1 className={cn(SECCION, 'mt-5')}>{sinRed ? 'Sin cobertura' : 'Esto no ha cargado bien'}</h1>
                <p className="mt-2 max-w-[24rem] text-balance text-[16px] leading-snug text-muted-foreground md:text-[17px]">{sinRed ? 'Esta pantalla no estaba guardada en tu móvil. En cuanto vuelva la red, se abre.' : 'Cárgalo otra vez. Lo que tenías guardado sigue ahí.'}</p>
                <button type="button" onClick={() => window.location.reload()} className={cn(AMARILLO, 'mt-6')}>Cargar otra vez</button>
                <a href="/app" className={cn(ENLACE, 'mt-3')}>Ir al inicio</a>
                {/* Con esto a la vista, una captura basta para saber qué ha pasado */}
                <p className="mt-8 max-w-[24rem] break-words text-[12px] leading-snug text-muted-foreground">{String(error.message || error).slice(0, 160)}</p>
            </div>
        );
    }
}
