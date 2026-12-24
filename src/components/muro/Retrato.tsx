import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cuelgaDe } from '../../lib/carteles';
import { Foto } from './Foto';
import { Celo } from './Piezas';

/** Una persona, en su foto pegada a la pared: tocarla lleva a su ficha */
export function Retrato({ clave, nombre, src, dibujo, a, hueco = '1', className = '', children }: {
    clave: string; nombre: string; src?: string; dibujo: string; a: string; hueco?: string; className?: string; children?: ReactNode;
}) {
    return (
        <Link to={a} className={`colgado ${className}`} style={cuelgaDe(clave, 2.6) as CSSProperties}>
            <span aria-hidden className="colgado-sombra" />
            <Foto src={src} dibujo={dibujo} nombre={nombre} hueco={hueco}>{children}</Foto>
            <Celo clave={clave} />
        </Link>
    );
}
