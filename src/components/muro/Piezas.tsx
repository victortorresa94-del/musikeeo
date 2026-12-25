import { memo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { faltaDe } from '../../config/faltas';
import { aMaquina, cuelgaDe, giroDe, semillaDe } from '../../lib/carteles';
import { decirCuando, type Frase } from '../../lib/frase';
import { huecoDe, type Hueco, type Persona, type Pieza } from '../../lib/muro';
import { minuscula } from '../../lib/texto';
import type { Event, Listing, ListingCategory } from '../../types';
import { ciudadCorta, cuandoCorto, diaSemana, etiquetasDe, fechaDe, horaDe, mesCorto, norm, precioBolo } from '../bolos/tablon';
import { contestar } from '../detalle-bolo/ficha';
import { VideoSolo } from '../feed/VideoSolo';
import { Cartel } from './Cartel';
import { Etiqueta } from './Foto';

// Lo que hay colgado en el muro. Cada cosa es lo que sería en una pared de verdad: un bolo, un cartel;
// un «se busca», una nota con tiras; una persona, su foto; el equipo, colgado de un clavo.

export type EstadoApuntado = 'pending' | 'accepted' | 'rejected';
export interface Acciones {
    /** El vídeo en el visor o la foto en grande */
    ver: (p: Pieza) => void;
    /** Se ha abierto o se ha ido a su ficha */
    abrir: (p: Pieza) => void;
    gustar: (p: Pieza, on: boolean) => void;
    elegir: (g: Persona) => void;
    apuntarme: (e: Event) => void;
}
interface Suelta {
    p: Pieza; acciones: Acciones;
    likes?: number; gusta?: boolean;
    /** Se puede elegir para preguntar; `undefined`, no toca elegir */
    elegida?: boolean;
    estado?: EstadoApuntado; mia?: boolean; prioridad?: boolean;
    /** En tu pared todo es tuyo: aquí va cuántos han contestado, o nada */
    aviso?: string;
    frase: Frase; hoy: Date; colgarEn: Record<Hueco, string>;
    /** Fuera del muro no se cuentan los me gusta */
    sinCorazon?: boolean;
}

const giros = (clave: string, max?: number) => cuelgaDe(clave, max) as CSSProperties;
const CELOS = ['amarillo', 'crema', 'amarillo', 'amarillo', 'negro'] as const;
export const Celo = ({ clave }: { clave: string }) => <img src={`/images/muro/celo-${CELOS[semillaDe(clave) % CELOS.length]}.webp`} width={300} height={99} alt="" loading="lazy" decoding="async" className="celo" />;

export const PiezaMuro = memo(function PiezaMuro({ p, acciones, likes = 0, gusta = false, elegida, estado, mia, aviso, prioridad, frase, hoy, colgarEn, sinCorazon }: Suelta) {
    switch (p.tipo) {
        case 'bolo': {
            const pronto = p.e.sinDia ? '' : cuandoCorto(p.e.date);
            return <Cartel e={p.e} estado={estado} pegado={aviso} aviso={mia ? aviso === undefined ? 'Es tuyo' : undefined : pronto === 'Hoy' ? 'Es hoy' : pronto === 'Mañana' ? 'Mañana' : undefined} onAbrir={() => acciones.abrir(p)} />;
        }
        case 'nota': return <Nota e={p.e} estado={estado} mia={mia} pegado={aviso} alAbrir={() => acciones.abrir(p)} alApuntarme={() => acciones.apuntarme(p.e)} />;
        case 'anuncio': return <Anuncio l={p.l} mio={mia && aviso === undefined} alAbrir={() => acciones.abrir(p)} />;
        case 'invita': return <Invita hueco={p.hueco} frase={frase} hoy={hoy} a={colgarEn[p.hueco]} />;
        case 'sala': return <Impresa clave={p.clave} src={p.s.photoURL} dibujo="/images/figuras/sala.webp" hueco={huecoDe(p)} nombre={p.s.displayName} linea={ciudadCorta(p.s.location)} a={`/profile/${p.s.uid}`} alAbrir={() => acciones.abrir(p)} />;
        case 'post': return (
            <Impresa clave={p.clave} src={p.p.mediaType === 'video' ? p.p.posterUrl : p.p.mediaUrl} video={p.p.mediaType === 'video' ? p.p.mediaUrl : undefined} dibujo="/images/3d/microfono.webp"
                hueco={huecoDe(p)} nombre={p.p.authorName} a={`/profile/${p.p.authorId}`} prioridad={prioridad} alVer={() => acciones.ver(p)} alAbrir={() => acciones.abrir(p)}
                corazon={<Corazon puesto={gusta} cuantos={likes} de={p.p.authorName} alTocar={() => acciones.gustar(p, !gusta)} />} />
        );
        case 'gente': return (
            <Impresa clave={p.clave} src={p.g.foto} video={p.g.clip} poster={p.g.poster} dibujo={p.g.dibujo} hueco={huecoDe(p)} nombre={p.g.nombre}
                linea={[p.g.ciudad, p.g.precio ? `desde ${precioBolo(p.g.precio)}`.replace(/ /g, '\u00a0') : p.g.estilos.toLowerCase()].filter(Boolean).join(', ')}
                a={p.g.a} prioridad={prioridad} alVer={p.g.clip ? () => acciones.ver(p) : undefined} alAbrir={() => acciones.abrir(p)}
                nota={mia ? 'Tú' : p.g.agenda === 'libre' ? `Libre ${decirCuando(frase.cuando, hoy)}` : undefined}
                corazon={p.clave.startsWith('artista_') && elegida === undefined && !sinCorazon ? <Corazon puesto={gusta} cuantos={likes} de={p.g.nombre} alTocar={() => acciones.gustar(p, !gusta)} /> : undefined}
                elegida={mia ? undefined : elegida} alElegir={() => acciones.elegir(p.g)} />
        );
    }
});

/** Una foto en papel: tocar la foto pone el vídeo (o abre la ficha) y tocar el nombre lleva a su ficha */
function Impresa({ clave, src, video, poster, dibujo, hueco, nombre, linea, a, nota, prioridad, corazon, elegida, alVer, alAbrir, alElegir }: {
    clave: string; src?: string; video?: string; poster?: string; dibujo: string; hueco: number; nombre: string; linea?: string; a: string; nota?: string; prioridad?: boolean; corazon?: ReactNode;
    elegida?: boolean; alVer?: () => void; alAbrir: () => void; alElegir?: () => void;
}) {
    const [rota, setRota] = useState(false), [sinVideo, setSinVideo] = useState(false);
    const foto = rota ? undefined : src;
    const dentro = (
        <>
            <img src={foto ?? dibujo} alt="" loading={prioridad ? undefined : 'lazy'} fetchPriority={prioridad ? 'high' : undefined} decoding="async" onError={() => setRota(true)} className={foto ? undefined : 'es-figura'} draggable={false} />
            {video && !sinVideo && <VideoSolo src={video} poster={poster || foto} onFallo={() => setSinVideo(true)} />}
        </>
    );
    return (
        <div className="colgado" style={giros(clave, 2.6)}>
            <span aria-hidden className="colgado-sombra" />
            <div className="papel-foto" style={{ '--hueco': hueco } as CSSProperties}>
                {alVer
                    ? <button type="button" onClick={alVer} aria-label={video ? `Ver el vídeo de ${nombre}` : `Ver la foto de ${nombre}`} className="foto">{dentro}</button>
                    : <Link to={a} onClick={alAbrir} aria-hidden tabIndex={-1} className="foto">{dentro}</Link>}
                <div className={`pie ${linea ? 'es-doble' : ''}`}>
                    {video && <svg viewBox="0 0 14 16" aria-hidden className="toca"><path d="M1.6 1.1c4 1.9 7.9 4.2 11.4 6.8-3.6 2.7-7.4 5-11.5 7C1.9 10.2 1.9 5.7 1.6 1.1Z" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></svg>}
                    <Link to={a} onClick={alAbrir} className="min-w-0 flex-1"><span className="nombre block">{nombre}</span>{linea && <span className="linea">{linea}</span>}</Link>
                    {corazon}
                </div>
            </div>
            {nota && <span className="pegatina">{nota}</span>}
            <Celo clave={clave} />
            {elegida !== undefined && alElegir && (
                <button type="button" role="checkbox" aria-checked={elegida} aria-label={`Preguntar a ${nombre}`} onClick={alElegir} className="absolute -right-2 -top-2 z-[4] flex h-12 w-12 items-center justify-center">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#14110D] shadow-e2 transition-colors ${elegida ? 'bg-primary' : 'bg-[#FCF9F2]'}`}>{elegida && <Check className="h-[18px] w-[18px] text-[#14110D]" strokeWidth={3.2} />}</span>
                </button>
            )}
        </div>
    );
}

function Corazon({ puesto, cuantos, de, alTocar }: { puesto: boolean; cuantos: number; de: string; alTocar: () => void }) {
    return (
        <button type="button" aria-pressed={puesto} aria-label={`Me gusta ${de}${cuantos ? `, ${cuantos}` : ''}`} onClick={alTocar} className="corazon">
            <svg viewBox="0 0 24 24" aria-hidden><path d="M12.1 20.3C8.2 17.6 3.3 13.7 3 9.1 2.8 6.2 4.8 4.1 7.3 4.2c2.100.1 3.700 1.300 4.700 3.200C13.200 5.200 15 4 17.200 4.100c2.400.2 4.100 2.200 3.900 4.900-.4 4.600-5.200 8.600-9 11.300Z" /></svg>
            {cuantos > 0 && <span aria-hidden>{cuantos}</span>}
        </button>
    );
}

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

// ─── Los huecos, para colgar algo ────────────────────────────────────────────
const Pon = ({ children }: { children: ReactNode }) => <span className="pulsable inline-flex h-9 items-center rounded-full bg-primary px-4 font-sans text-[15px] font-semibold tracking-normal text-primary-foreground">{children}</span>;

function Invita({ hueco, frase, hoy, a }: { hueco: Hueco; frase: Frase; hoy: Date; a: string }) {
    const cuando = decirCuando(frase.cuando, hoy), que = faltaDe(frase.falta);
    if (hueco === 'bolo') return (
        <Link to={a} className="colgado cartel-muro invita-muro" style={{ ...giros('invita-bolo', 2), '--papel-color': '#F6EDDA' } as CSSProperties}>
            <span aria-hidden className="colgado-sombra" /><span aria-hidden className="cartel-papel" />
            <span className="cartel-tinta">
                <span className="cartel-titulo" style={{ fontSize: '19.5cqw' }}><span>¿Organizas</span><span>algo?</span></span>
                <span className="block"><span className="a-mano mb-[4cqw] block text-[11cqw]">Este sitio es para tu bolo</span><Pon>Colgarlo</Pon></span>
            </span>
            <Celo clave="invita-bolo" />
        </Link>
    );
    if (hueco === 'equipo') return (
        <Link to={a} className="colgado anuncio-muro invita-muro" style={giros('invita-equipo', 2)}>
            <span aria-hidden className="colgado-sombra" />
            <span className="papel-foto" style={{ '--hueco': 1.12 } as CSSProperties}>
                <span className="foto papel-hueco !flex"><span className="flex flex-col items-center gap-[4cqw] px-[6cqw] pb-[3cqw]"><span className="a-mano text-[12.5cqw]">¿Algo que ya no usas?</span><Pon>Colgarlo</Pon></span></span>
                <span className="pie"><span className="nombre">Véndelo o alquílalo</span></span>
            </span>
            <Cuerda /><Etiqueta cifra="? €" cuelga={-6} />
        </Link>
    );
    // La nota que colgarías tú, ya escrita con lo que has pedido
    const escrita = que?.tipo === 'gente' && que.id !== 'musico' ? `Se busca ${que.nombre.replace(/^(un|una) /, '')}.` : que?.tipo === 'gente' ? 'Se busca músico.' : '¿Qué te falta?';
    const { lineas, talla } = aMaquina(escrita);
    const detalle = que?.tipo === 'gente' ? [[cuando && `Para ${cuando}`, frase.donde && `en ${frase.donde}`].filter(Boolean).join(', ').replace(/^e/, 'E')] : ['Escríbelo aquí.'];
    return (
        <Link to={a} className="colgado nota-muro invita-muro" style={giros('invita-grupo', 1.8)}>
            <span aria-hidden className="colgado-sombra" />
            <span className="papel-nota">
                <span className="busca" style={{ fontSize: `${talla}cqw` }}>{lineas.map((l, i) => <span key={i}>{l}{i < lineas.length - 1 ? ' ' : ''}</span>)}</span>
                <span className="detalle">{detalle.filter(Boolean).map(l => <span key={l}>{l}</span>)}</span>
                <span className="mt-auto pb-[2cqw]"><Pon>Colgarla</Pon></span>
            </span>
            <Tiras clave="invita" texto="Tu nombre" />
            <img src="/images/muro/chincheta.webp" width={84} height={99} alt="" loading="lazy" decoding="async" className="chincheta" />
        </Link>
    );
}

/** Mientras llega lo que hay: los papeles, todavía sin escribir */
export function PiezaEnBlanco({ p }: { p: Pieza }) {
    if (p.tipo === 'bolo') return <div aria-hidden className="colgado cartel-muro en-blanco" style={{ ...giros(p.clave), '--papel-color': '#F6EDDA' } as CSSProperties}><span className="colgado-sombra" /><span className="cartel-papel" /></div>;
    if (p.tipo === 'nota') return <div aria-hidden className="colgado nota-muro en-blanco" style={giros(p.clave, 1.8)}><span className="colgado-sombra" /><span className="papel-nota" /><Tiras clave={p.clave} texto="" /></div>;
    return <div aria-hidden className="colgado en-blanco" style={giros(p.clave, 2.4)}><span className="colgado-sombra" /><div className="papel-foto" style={{ '--hueco': p.tipo === 'gente' ? huecoDe(p) : 1 } as CSSProperties}><span className="foto" /><span className="pie es-doble" /></div></div>;
}
