import type { CSSProperties } from 'react';
import { Link, type To } from 'react-router-dom';
import { colorDe, enRenglones, giroDe, PAPELES_COLOR, semillaDe, yaDice } from '../../lib/carteles';
import type { Event } from '../../types';
import { ciudadCorta, diaSemana, fechaDe, mesCorto, precioBolo } from '../bolos/tablon';

const CELOS = ['amarillo', 'crema', 'amarillo', 'negro'] as const;

/** Un bolo abierto, en su cartel de calle: el titular a toda la letra que cabe, el día y lo que pagan */
export function Cartel({ e, a, estado, aviso, pegado, estampar, pie, onAbrir, className = '' }: {
    e: Event;
    /** A dónde lleva; `null`, ya se está en su ficha */
    a?: To | null; estado?: 'pending' | 'accepted' | 'rejected';
    /** Un sello que manda si no hay otro: «Hoy», «Es tuyo» */
    aviso?: string;
    /** Una tira escrita a mano, pegada encima: «3 apuntados» */
    pegado?: string;
    /** El sello acaba de caer */
    estampar?: boolean;
    /** Mientras se pinta: lo que ya se sabe y, a media tinta, lo que falta por decir */
    pie?: { texto: string; falta?: boolean }[];
    onAbrir?: () => void; className?: string;
}) {
    const { lineas, talla } = enRenglones(e.title), f = fechaDe(e.date), n = semillaDe(e.id), ciudad = ciudadCorta(e.location);
    const sello = e.cubierto ? 'Cubierto' : estado === 'accepted' ? 'Estás dentro' : estado === 'pending' ? 'Apuntado' : aviso ?? '';
    const estilo = { '--giro': `${giroDe(e.id)}deg`, '--celo': `${giroDe(`${e.id}c`, 5)}deg`, '--papel-color': PAPELES_COLOR[colorDe(e)] } as CSSProperties;
    const dentro = (
        <>
            <span aria-hidden className="colgado-sombra" />
            <span aria-hidden className="cartel-papel" />
            <span className="cartel-tinta">
                <span key={pie && `${e.pide}${e.motivo}`} className="cartel-titulo" style={{ fontSize: `${talla}cqw` }}>{lineas.map((l, i) => <span key={i}>{l}{i < lineas.length - 1 ? ' ' : ''}</span>)}</span>
                <span className="cartel-pie">
                    {pie ? pie.map((x, i) => <span key={`${i}${!!x.falta}`} className={x.falta ? 'es-falta' : undefined}>{x.texto}</span>) : <>
                        <span>{f && !e.sinDia ? `${diaSemana(f.d)} ${f.d.getDate()} ${mesCorto(f.d)}` : 'Fecha por fijar'}</span>
                        {!yaDice(e.title, ciudad) && <span>{ciudad}</span>}
                        <span>{precioBolo(e.price)}</span>
                    </>}
                </span>
            </span>
            {pegado && <span className="pegatina !bottom-[7cqw] !left-auto !right-[-3cqw]">{pegado}</span>}
            {sello && <span key={sello} className={`sello ${estampar ? 'se-estampa' : ''}`}>{sello}</span>}
            <img src={`/images/muro/celo-${CELOS[n % CELOS.length]}.webp`} width={300} height={95} alt="" loading="lazy" decoding="async" className="celo" />
        </>
    );
    return a === null
        ? <div className={`colgado cartel-muro es-ficha ${pie ? 'se-pinta' : ''} ${className}`} style={estilo}>{dentro}</div>
        : <Link to={a ?? `/eventos/${e.id}`} onClick={onAbrir} className={`colgado cartel-muro ${className}`} style={estilo}>{dentro}</Link>;
}
