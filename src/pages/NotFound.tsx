import { INICIO } from '../components/layout/destinos';
import { Vacio } from '../components/tarjetas/Controles';
import { useTitulo } from '../hooks/useTitulo';

/** Un enlace que ya no lleva a ningún sitio */
export default function NotFound() {
    useTitulo('Esta página no está');
    return (
        <div className="lado grid min-h-[calc(100dvh-var(--menu)-var(--pie)-24px)] content-center">
            <Vacio objeto="/images/3d/flightcase.webp" titulo="Esta página no está" a={INICIO} boton="Ir al inicio">Puede que la hayan quitado o que el enlace esté mal escrito.</Vacio>
        </div>
    );
}
