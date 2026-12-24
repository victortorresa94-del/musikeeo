import type { CSSProperties } from 'react';
import { giroDe } from '../../lib/carteles';
import { esNota } from '../../lib/muro';
import { dia } from '../../lib/portada';
import type { Event, Listing, Sobre } from '../../types';
import { mesCorto } from '../bolos/tablon';
import { Cartel } from '../muro/Cartel';
import { Anuncio, Nota } from '../muro/Piezas';
import '../../muro.css';

/** El papel del que se habla: el cartel, la nota o la cosa colgada; de una fecha suelta, su hoja del calendario */
export function Papelito({ sobre, bolo, anuncio, className = '' }: { sobre: Sobre; bolo?: Event | null; anuncio?: Listing | null; className?: string }) {
    if (bolo) return <div className={className}>{esNota(bolo) ? <Nota e={bolo} /> : <Cartel e={bolo} />}</div>;
    if (anuncio) return <div className={className}><Anuncio l={anuncio} /></div>;
    if (!sobre.fecha) return null;
    const d = dia(sobre.fecha);
    return (
        <div aria-hidden className={`${className} hoja-dia !w-[62px] !cursor-default`} style={{ '--giro': `${giroDe(sobre.fecha, 3)}deg` } as CSSProperties}>
            <span className="hoja-papel"><span>{mesCorto(d)}</span><b>{d.getDate()}</b></span>
        </div>
    );
}
