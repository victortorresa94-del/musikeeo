import type { CSSProperties } from 'react';

/** El papel cuando aún no se sabe qué pone, o cuando ya no está */
export const PapelSolo = ({ texto = '' }: { texto?: string }) => (
    <div aria-hidden className={`colgado cartel-muro es-ficha ${texto ? '' : 'en-blanco'}`} style={{ '--giro': '-1.4deg', '--papel-color': '#F6EDDA' } as CSSProperties}>
        <span className="colgado-sombra" /><span className="cartel-papel" />
        <span className="cartel-tinta"><span className="cartel-titulo" style={{ fontSize: texto.split(' ').length > 3 ? '23.5cqw' : '31cqw' }}>{texto.split(' ').map((l, i) => <span key={i}>{l}</span>)}</span></span>
        <img src="/images/muro/celo-crema.webp" width={300} height={99} alt="" className="celo" />
    </div>
);
/** El texto de una ficha, mientras llega */
export const Escribiendo = () => (
    <div aria-label="Cargando" className="en-blanco">
        <div className="h-[clamp(30px,3.5vw,54px)] w-[92%] rounded-lg bg-fill-strong" /><div className="mt-3 h-[clamp(30px,3.5vw,54px)] w-[58%] rounded-lg bg-fill-strong" />
        <div className="mt-7 h-6 w-[70%] rounded-md bg-fill" /><div className="mt-10 h-32 max-w-[58ch] rounded-lg bg-fill" />
    </div>
);
