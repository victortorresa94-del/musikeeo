import type { CSSProperties } from 'react';

/** Rodrigo, en su foto pegada a la pared */
export const FotoRodrigo = () => (
    <div className="colgado es-ficha" style={{ '--giro': '-2.2deg', '--celo': '3deg' } as CSSProperties}>
        <span aria-hidden className="colgado-sombra" />
        <span className="papel-foto" style={{ '--hueco': 1 } as CSSProperties}>
            <span className="foto"><img src="/images/rodrigo.webp" width={760} height={760} alt="Rodrigo, un hombre de pelo largo con gafas de sol redondas" draggable={false} /></span>
            <span className="pie"><span className="nombre">Rodrigo</span></span>
        </span>
        <img src="/images/muro/celo-negro.webp" width={300} height={99} alt="" className="celo" />
    </div>
);
