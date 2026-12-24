import { useRef, type CSSProperties, type ReactNode } from 'react';
import { usePendulo } from '../../hooks/usePendulo';
import { enRenglones } from '../../lib/carteles';
import type { Foto } from '../../lib/fotos';
import { cn } from '../../lib/utils';
import { PonerFoto } from '../colgar/Extras';
import '../../pase.css';

/** El pase que te vas haciendo, colgado de su cinta: se va imprimiendo con lo que escribes. Sin nada
 *  escrito es el pase de la casa, el que abre todas las puertas */
export function PaseNuevo({ paso, fondo, figura, foto, nombre, que, banda, nota, alPonerFoto }: {
    paso: string; fondo: string; figura: string; foto?: string; nombre: string; que: string; banda: string; nota: string;
    /** Con esto, la foto se toca y se cambia */
    alPonerFoto?: (f: Foto) => void;
}) {
    const cuelga = useRef<HTMLDivElement>(null);
    usePendulo(cuelga);
    const { lineas, talla } = enRenglones(nombre || 'Tu nombre', { ancho: 81, alto: 31, max: 21, renglones: 2 });
    const hueco = <span className="pase-hueco" style={{ '--fondo': fondo } as CSSProperties}>{foto ? <img key={foto} src={foto} alt="" draggable={false} className="es-foto" /> : <img key={figura} src={`/images/figuras/${figura}.webp`} alt="" draggable={false} className="es-figura" />}</span>;
    const conFoto = (dentro: ReactNode) => alPonerFoto
        ? <PonerFoto alElegir={([f]) => alPonerFoto(f)} className="pase-foto">{dentro}<span className="pase-pon">{foto ? 'Cambiar la foto' : 'Pon tu foto'}</span></PonerFoto>
        : <span className="pase-foto">{dentro}</span>;
    return (
        <div className={cn('pase-ancla es-mio', paso === 'listo' && 'se-plastifica')} data-paso={paso}>
            <div ref={cuelga} className="pase">
                <img src="/images/muro/cinta-pase.webp" width={258} height={844} alt="" draggable={false} className="pase-cinta" />
                <div className="pase-tarjeta">
                    <div className="pase-cara">
                        <div className="pase-papel">
                            <p className="pase-marca"><img src="/logo-musikeeo.png?v=6" width={64} height={64} alt="" draggable={false} />Musikeeo</p>
                            {conFoto(hueco)}
                            <p className={cn('pase-nombre', !nombre && 'es-falta')} style={{ fontSize: `${talla}cqw` }}>{lineas.map((l, i) => <span key={i}>{l}</span>)}</p>
                            <p className={cn('pase-que', !que && 'es-falta')}>{que || 'Lo que haces y dónde'}</p>
                            <p className="pase-papel-de"><b>{banda}</b><span>{nota}</span></p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
