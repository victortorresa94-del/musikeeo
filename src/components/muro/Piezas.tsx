import { useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { aMaquina, cuelgaDe, giroDe, semillaDe } from '../../lib/carteles';
import { minuscula } from '../../lib/texto';
import type { Event, Listing, ListingCategory } from '../../types';
import { ciudadCorta, diaSemana, etiquetasDe, fechaDe, horaDe, mesCorto, norm, precioBolo } from '../bolos/tablon';
import { contestar } from '../detalle-bolo/ficha';
import { Etiqueta } from './Foto';

// Lo que hay colgado en el muro. Cada cosa es lo que sería en una pared de verdad: un bolo, un cartel;
// un «se busca», una nota con tiras; una persona, su foto; el equipo, colgado de un clavo.

export type EstadoApuntado = 'pending' | 'accepted' | 'rejected';
const giros = (clave: string, max?: number) => cuelgaDe(clave, max) as CSSProperties;
const CELOS = ['amarillo', 'crema', 'amarillo', 'amarillo', 'negro'] as const;
export const Celo = ({ clave }: { clave: string }) => <img src={`/images/muro/celo-${CELOS[semillaDe(clave) % CELOS.length]}.webp`} width={300} height={99} alt="" loading="lazy" decoding="async" className="celo" />;

// ─── El «se busca», a máquina ────────────────────────────────────────────────
const TIRAS = 6;
/** Las tiras de abajo de la nota. La que tocas se arranca de verdad; las demás, enteras: nadie más ha pasado por aquí */
function Tiras({ clave, texto, etiqueta, arrancada: ya, alArrancar }: { clave: string; texto: string; etiqueta?: string; arrancada?: boolean; alArrancar?: () => void }) {
    const [tocada, setCual] = useState(-1), cual = tocada < 0 && ya ? 4 : tocada;
    const caja = useRef<HTMLButtonElement>(null);
    const tiras = Array.from({ length: TIRAS }, (_, i) => (
        <span key={i} className={i === cual ? 'arrancada' : undefined} style={{ '--ladea': `${giroDe(`${clave}${i}`, 1.5)}deg`, '--corta': `${(semillaDe(`${clave}${i}`) % 5)}%` } as CSSProperties}><i>{texto}</i></span>
    ));
    if (!alArrancar) return <div aria-hidden className="tiras-nota pointer-events-none">{tiras}</div>;
    return (
        <button ref={caja} type="button" aria-label={etiqueta} className="tiras-nota" onClick={e => {
            if (cual >= 0) return;
            const r = caja.current!.getBoundingClientRect();
            setCual(e.clientX ? Math.max(0, Math.min(TIRAS - 1, Math.floor((e.clientX - r.left) / r.width * TIRAS))) : 3);
            window.setTimeout(alArrancar, 380);
        }}>{tiras}</button>
    );
}

const primeraFrase = (s?: string) => { const l = (s || '').trim().split('\n')[0].trim(); return /^.+?[.!?](?=\s)/.exec(l)?.[0] ?? l; };

/** «Se busca bajista»: papel blanco, letra de máquina y tiras para arrancar */
export function Nota({ e, estado, mia, pegado, enFicha, estampar, alAbrir, alApuntarme }: { e: Event; estado?: EstadoApuntado; mia?: boolean; pegado?: string; enFicha?: boolean; estampar?: boolean; alAbrir?: () => void; alApuntarme?: () => void }) {
    const pide = /^(se )?(busc|necesit|falta)/.test(norm(e.title)) ? e.title : `Se busca ${minuscula(e.title)}`, { tira, boton } = contestar(e);
    const { lineas, talla } = aMaquina(/[…?!]$/.test(pide) ? pide : `${pide.replace(/[.\s]+$/, '')}.`), f = e.sinDia ? null : fechaDe(e.date), ciudad = ciudadCorta(e.location);
    const dia = f ? [`${diaSemana(f.d)} ${f.d.getDate()} ${mesCorto(f.d)}`, horaDe(f)].filter(Boolean).join(', ') : '';
    const cuenta = primeraFrase(e.description) || etiquetasDe(e).filter(t => !norm(e.title).includes(norm(t))).join(', ');
    const detalle = [cuenta, dia && ciudad ? `${dia}. ${ciudad}.` : dia ? `${dia}.` : ciudad ? `En ${ciudad}.` : '', e.price ? `${precioBolo(e.price)}.` : ''].filter(Boolean).slice(-(lineas.length > 2 ? 2 : 3));
    const sello = e.cubierto ? 'Cubierto' : estado === 'accepted' ? 'Estás dentro' : mia && pegado === undefined ? 'Es tuya' : '';
    const escrito = (
        <>
            <span className="busca" style={{ fontSize: `${talla}cqw` }}>{lineas.map((l, i) => <span key={i}>{l}{i < lineas.length - 1 ? ' ' : ''}</span>)}</span>
            <span className="detalle">{detalle.map((l, i) => <span key={i}>{l}</span>)}</span>
        </>
    );
    return (
        <div className={`colgado nota-muro ${enFicha ? 'es-ficha' : ''}`} style={giros(`nota${e.id}`, 1.8)}>
            <span aria-hidden className="colgado-sombra" />
            {enFicha ? <span className="papel-nota">{escrito}</span> : <Link to={`/eventos/${e.id}`} onClick={alAbrir} className="papel-nota">{escrito}</Link>}
            <Tiras clave={e.id} texto={tira} etiqueta={`${boton}: ${e.title}`} arrancada={!!estado} alArrancar={mia || estado || e.cubierto ? undefined : alApuntarme} />
            {sello && <span className={`sello !bottom-[37cqw] ${estampar ? 'se-estampa' : ''}`}>{sello}</span>}
            {pegado && <span className="pegatina !bottom-auto !left-auto !-right-[4cqw] !-top-[4cqw]">{pegado}</span>}
            <img src="/images/muro/chincheta.webp" width={84} height={99} alt="" loading="lazy" decoding="async" className="chincheta" />
        </div>
    );
}

// ─── El equipo ───────────────────────────────────────────────────────────────
const BULTO: Partial<Record<ListingCategory, string>> = {
    guitarras: '3d/guitarra', bajos: '3d/guitarra', cuerdas: '3d/guitarra', teclados: 'figuras/piano', bateria: 'figuras/bateria', pa_sonido: '3d/altavoz', iluminacion: '3d/altavoz',
    recording: '3d/microfono', accesorios: 'figuras/cable', viento: '3d/microfono', partituras: 'figuras/cable', otros: '3d/mesa',
};
// Lo que dice el nombre manda sobre su familia: una mesa y un altavoz van las dos en «sonido»
const POR_NOMBRE: [RegExp, string][] = [[/\bmesa|mezclador|x32/, '3d/mesa'], [/correa/, 'figuras/correa'], [/\bcables?\b|jack|xlr/, 'figuras/cable'], [/tocadiscos|technics|giradiscos/, '3d/tocadiscos'], [/\bmicro/, '3d/microfono'], [/altavo|\bpa\b|monitor/, '3d/altavoz']];
const bultoDe = (l: Pick<Listing, 'title' | 'category'>) => { const t = norm(l.title); return POR_NOMBRE.find(([re]) => re.test(t))?.[1] ?? BULTO[l.category] ?? '3d/mesa'; };
const LAPSO = { dia: 'al día', semana: 'la semana', total: 'el alquiler' } as const;
const precioDe = (l: Listing): [string, string | undefined] => l.type === 'prestamo' ? ['Gratis', 'se presta'] : l.type === 'alquiler' ? [precioBolo(l.price), LAPSO[l.priceUnit ?? 'dia']] : [l.price ? precioBolo(l.price) : 'A hablar', undefined];

const Cuerda = ({ hasta = 84 }: { hasta?: number }) => (
    <svg viewBox="0 0 100 24" aria-hidden className="cuerda">
        {['#8F7349', '#D9C093'].map((c, i) => <path key={c} d={`M50 3 Q ${(50 + 100 - hasta) / 2 + 1} 11 ${100 - hasta} 22 M50 3 Q ${(50 + hasta) / 2 - 1} 11 ${hasta} 22`} fill="none" stroke={c} strokeWidth={i ? 0.62 : 1.05} strokeDasharray={i ? '0.9 0.8' : undefined} strokeLinecap="round" />)}
        <circle cx="50" cy="3" r="2.5" fill="#3D3833" /><circle cx="49.3" cy="2.3" r="1" fill="#A9A298" />
    </svg>
);

export function Anuncio({ l, mio, enFicha, boceto, cual = 0, sello, estampar, alAbrir }: {
    l: Listing; mio?: boolean; enFicha?: boolean;
    /** Mientras se prepara: sin enlace, y con el precio que se lleve dicho */
    boceto?: { cifra: string; nota?: string };
    /** Qué foto se ve */
    cual?: number; sello?: string; estampar?: boolean; alAbrir?: () => void;
}) {
    const [rota, setRota] = useState('');
    const src = l.images?.[cual], foto = src === rota ? undefined : src, [cifra, nota] = boceto ? [boceto.cifra, boceto.nota] : precioDe(l), titulo = l.title.replace(/\s+/g, ' ').trim();
    const dentro = (
        <>
            {foto ? (
                <>
                    <span aria-hidden className="colgado-sombra" />
                    <span className="papel-foto" style={{ '--hueco': 1.12 } as CSSProperties}>
                        <span className="foto"><img src={foto} alt="" loading={enFicha ? undefined : 'lazy'} decoding="async" onError={() => setRota(foto)} draggable={false} /></span>
                        <span className="pie"><span className="nombre">{enFicha ? ciudadCorta(l.userLocation) : titulo}</span></span>
                    </span>
                </>
            ) : <><img src={`/images/${bultoDe(l)}.webp`} alt="" loading="lazy" decoding="async" className="bulto" />{(!enFicha || l.userLocation) && <span className="rotulo">{enFicha ? ciudadCorta(l.userLocation) : titulo}</span>}</>}
            <Cuerda hasta={foto ? 84 : 68} />
            <Etiqueta cifra={cifra} nota={nota} cuelga={giroDe(`${l.id}e`, 8)} />
            {(mio || l.urgent) && !sello && <span className="pegatina !bottom-auto !top-[21cqw]">{mio ? 'Es tuyo' : 'Urge'}</span>}
            {sello && <span className={`sello es-grande ${estampar ? 'se-estampa' : ''}`}>{sello}</span>}
        </>
    );
    return enFicha || boceto
        ? <div className={`colgado anuncio-muro es-ficha ${estampar ? 'se-hunde' : ''}`} style={giros(l.id, 1.6)}>{dentro}</div>
        : <Link to={`/market/${l.id}`} onClick={alAbrir} aria-label={[titulo, cifra, nota, ciudadCorta(l.userLocation)].filter(Boolean).join(', ')} className="colgado anuncio-muro" style={giros(l.id, 1.6)}>{dentro}</Link>;
}
