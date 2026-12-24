import { useState, type CSSProperties, type ReactNode } from 'react';

/** Una foto en papel, con el nombre escrito a mano debajo. Sin foto, el dibujo de lo que hace: nunca una cara inventada */
export function Foto({ src, dibujo, nombre, hueco = '1', prioridad, children, pie }: {
    src?: string; dibujo: string; nombre: string; hueco?: string; prioridad?: boolean;
    /** Lo que va encima de la foto: un vídeo, el botón de escuchar */
    children?: ReactNode;
    /** Lo que va delante del nombre */
    pie?: ReactNode;
}) {
    const [rota, setRota] = useState(false);
    const buena = src && !rota;
    return (
        <span className="papel-foto" style={{ '--hueco': hueco } as CSSProperties}>
            <span className="foto">
                <img src={buena ? src : dibujo} alt="" loading={prioridad ? undefined : 'lazy'} decoding="async" onError={() => setRota(true)} className={buena ? undefined : 'es-figura'} draggable={false} />
                {children}
            </span>
            <span className="pie">{pie}<span className="nombre">{nombre}</span></span>
        </span>
    );
}

/** El precio, en su etiqueta de cartón. La cifra se encoge si es larga */
export function Etiqueta({ cifra, nota, cuelga = 5, className = '' }: { cifra: string; nota?: string; cuelga?: number; className?: string }) {
    const letra = Math.min(30, 158 / Math.max(5, cifra.length));
    return (
        <span className={`etiqueta ${className}`} style={{ '--cuelga': `${cuelga}deg`, '--letra': `${letra.toFixed(1)}cqw` } as CSSProperties}>
            <span>{nota && /^desde/i.test(nota) && <small>{nota}</small>}<b>{cifra}</b>{nota && !/^desde/i.test(nota) && <small>{nota}</small>}</span>
        </span>
    );
}
