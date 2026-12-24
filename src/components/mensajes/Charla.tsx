import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ChevronRight, Plus, X } from 'lucide-react';
import { useDesplegable } from '../../hooks/useDesplegable';
import type { Conocido } from '../../hooks/useMensajes';
import { giroDe } from '../../lib/carteles';
import { tieneContacto } from '../../lib/fuga';
import { diasHasta, enTexto } from '../../lib/portada';
import { enTira, resumenPropuesta } from '../../lib/propuesta';
import { comoVa, loHablado } from '../../lib/trato';
import { cn } from '../../lib/utils';
import type { ChatMessage, Event, Listing, Sobre } from '../../types';
import { Redondo, Trazo } from '../muro/Descolgado';
import { Avatar } from '../ui/Avatar';
import { Papelito } from './Papelito';

export type Adjunto = NonNullable<ChatMessage['enlace']>;
const horaDe = (ts: number) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const mismoDia = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();
function diaDe(ts: number, hoy: Date) {
    const n = -diasHasta(hoy, enTexto(new Date(ts)));
    return n <= 0 ? 'Hoy' : n === 1 ? 'Ayer' : new Date(ts).toLocaleDateString('es-ES', n < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' }).replace(/^./, l => l.toUpperCase());
}

/** Lo escrito, con sus enlaces para tocarlos (un vídeo, un mapa) */
const conEnlaces = (t: string): ReactNode => t.split(/(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)])/g).map((x, i) => i % 2 ? <a key={i} href={x} target="_blank" rel="noopener noreferrer nofollow">{x.replace(/^https?:\/\/(www\.)?/, '').replace(/^(.{38}).{4,}$/, '$1…')}</a> : <Fragment key={i}>{x}</Fragment>);
/** Un set que se ha pasado: se abre aquí mismo. Solo se sigue si es de verdad uno de los nuestros */
function rutaDeSet(url: string): string | null {
    try { const u = new URL(url); return /^\/(grupo|bolo)(\/|$)/.test(u.pathname) ? u.pathname + u.hash : null; } catch { return null; }
}

/** Una conversación: las notas que os vais pegando. En el ordenador, el trato va al lado; si no cabe, plegado debajo del nombre */
export function Charla({ el, otro, yo, hoy, mensajes, listo, sobre, papel, texto, alEscribir, adjunto, alAdjuntar, alEnviar, preguntas, libre, conTrato, abrirTrato, abrirSets, alVolver, fallo }: {
    otro: string; el: Conocido & { corto: string }; yo: string; hoy: Date;
    mensajes: ChatMessage[]; listo: boolean; sobre?: Sobre; papel: { bolo?: Event | null; anuncio?: Listing | null };
    texto: string; alEscribir: (v: string) => void; adjunto?: Adjunto; alAdjuntar: (a?: Adjunto) => void; alEnviar: () => void;
    preguntas: string[]; libre: boolean;
    /** El trato ya se ve al lado */
    conTrato: boolean; abrirTrato: () => void; abrirSets: () => void; alVolver?: () => void; fallo?: string;
}) {
    const caja = useRef<HTMLDivElement>(null), campo = useRef<HTMLTextAreaElement>(null), [desde] = useState(() => Date.now()), { abierto: masAbierto, alternar, cerrar, caja: cajaMas } = useDesplegable();
    const ultimo = mensajes[mensajes.length - 1];
    // Al abrir, abajo del todo; luego, solo si ya se estaba abajo o lo último es tuyo
    const primera = useRef(true), cuantos = mensajes.length, mio = ultimo?.senderId === yo;
    useLayoutEffect(() => {
        const e = caja.current;
        if (!e || !cuantos) return;
        if (primera.current || mio || e.scrollHeight - e.scrollTop - e.clientHeight < 260) e.scrollTo({ top: e.scrollHeight, behavior: primera.current ? 'auto' : 'smooth' });
        primera.current = false;
    }, [cuantos, mio]);
    // El papel de escribir crece con lo escrito
    useEffect(() => { const t = campo.current; if (t) { t.style.height = '46px'; t.style.height = `${Math.min(148, Math.max(46, t.scrollHeight))}px`; } }, [texto]);
    const poner = (t: string) => { alEscribir(texto.trim() ? `${texto.trim()} ${t}` : t); campo.current?.focus(); };
    // Con el día, el sitio y el precio ya hablados, la tira lo enseña y ofrece cerrarlo
    const { estado, propuesta } = comoVa(mensajes, yo), hablado = estado === 'nada' && loHablado(sobre, mensajes, yo, hoy);
    const que = propuesta?.propuesta ?? hablado, resumen = que ? enTira(que) : '', boton = estado === 'espera-mia' ? 'Verlo' : hablado ? 'Proponerlo' : '';
    const tira = estado === 'espera-mia' ? `${el.corto} te propone: ${resumen}` : estado === 'espera-suya' ? `${resumen}. Falta que ${el.corto} diga que sí` : estado === 'no' ? 'Esto no ha salido. ¿Otra cosa?' : resumen || 'Día, sitio y precio, por escrito';

    return (
        <section aria-label={`Conversación con ${el.nombre}`} className="charla">
            <header className="flex shrink-0 items-center gap-3 pb-2 pt-2.5 md:gap-4 md:pb-3 md:pt-6">
                {alVolver && <Redondo onClick={alVolver} etiqueta="Volver a los mensajes"><Trazo n="atras" /></Redondo>}
                <Link to={`/profile/${otro}`} className="group flex min-w-0 flex-1 items-center gap-3 md:gap-4">
                    <span aria-hidden className="foto-chica max-md:!w-[48px]" style={{ '--giro': `${giroDe(otro, 4)}deg` } as CSSProperties}><Avatar src={el.foto} name={el.nombre} className="cara" /></span>
                    <span className="min-w-0">
                        <span role="heading" aria-level={2} className="block truncate text-[20px] font-bold leading-tight tracking-[-0.02em] text-foreground decoration-2 underline-offset-4 group-hover:underline md:text-[25px]">{el.nombre}</span>
                        {(sobre || el.ciudad) && <span className="block truncate text-[15px] leading-snug text-muted-foreground md:text-[16px]">{sobre?.titulo ?? el.ciudad}</span>}
                    </span>
                </Link>
                {!conTrato && sobre && <Papelito sobre={sobre} {...papel} className="mr-1.5 w-[50px] shrink-0 max-md:-my-1 md:w-[62px]" />}
            </header>
            {!conTrato && (
                <button type="button" onClick={abrirTrato} className={cn('trato-tira mt-1 shrink-0', estado === 'hecho' && 'es-hecho')}>
                    <b className="shrink-0">{estado === 'hecho' ? 'Hecho' : 'El trato'}</b>
                    <span className="line-clamp-2 min-w-0 flex-1 text-[15px] font-medium leading-[1.25]">{tira}</span>
                    {boton ? <span className="shrink-0 rounded-full bg-primary px-3.5 py-1.5 text-[15px] font-semibold text-[#14110D]">{boton}</span> : <ChevronRight aria-hidden className="h-5 w-5 shrink-0 opacity-60" />}
                </button>
            )}

            <div ref={caja} className="charla-notas" role="log" aria-live="polite" tabIndex={0}>
                <div className="charla-dentro">
                    {listo && !mensajes.length && <p className="mx-auto max-w-[22em] pb-8 text-center font-mano text-[25px] leading-[1.1] text-foreground">Cuéntale qué necesitas, qué día y dónde.</p>}
                    {mensajes.map((m, i) => {
                        const suya = m.senderId === yo, antes = mensajes[i - 1], luego = mensajes[i + 1];
                        const dia = !antes || !mismoDia(antes.timestamp, m.timestamp), sola = !luego || luego.senderId !== m.senderId || luego.timestamp - m.timestamp > 300_000 || luego.tipo === 'respuesta';
                        const quien = suya ? 'Has' : `${el.corto} ha`, set = m.tipo === 'set' && m.enlace ? rutaDeSet(m.enlace.url) : null;
                        return (
                            <Fragment key={m.id}>
                                {dia && <p className="mb-3 mt-5 text-center font-mano text-[22px] leading-none text-muted-foreground first:mt-1">{diaDe(m.timestamp, hoy)}</p>}
                                {m.tipo === 'respuesta' ? (m.aceptada
                                    ? <><p className="trato-linea">Trato hecho</p><p className="mb-4 text-center text-[15px] text-muted-foreground">{suya ? 'Lo has aceptado' : `${el.corto} lo ha aceptado`}, {horaDe(m.timestamp)}</p></>
                                    : <p className="my-3 text-center text-[16px] text-muted-foreground">{quien} dicho que no a ese trato</p>
                                ) : (
                                    <div className={sola ? 'mb-3.5' : 'mb-1'}>
                                        <div className={cn('nota-chat', suya && 'es-mia', m.timestamp > desde && 'es-nueva', m.tipo === 'propuesta' && 'es-propuesta', set && 'es-set')} style={{ '--giro': `${giroDe(m.id, 0.7)}deg` } as CSSProperties}>
                                            {m.tipo === 'propuesta' && m.propuesta ? <><b>{suya ? 'Propones' : `${el.corto} propone`}:</b>{resumenPropuesta(m.propuesta).replace(/ €/g, '\u00a0€')}</>
                                                : set ? <><b>{m.enlace!.nombre}</b>{m.enlace!.temas} {m.enlace!.temas === 1 ? 'tema' : 'temas'}. <Link to={set}>Abrirlo</Link></>
                                                    : conEnlaces(m.text)}
                                        </div>
                                        {sola && <p className={cn('mt-1.5 px-1 text-[13px] text-muted-foreground', suya && 'text-right')}>{horaDe(m.timestamp)}{m.pendiente ? ', saldrá cuando haya cobertura' : ''}</p>}
                                    </div>
                                )}
                            </Fragment>
                        );
                    })}
                </div>
            </div>

            <form onSubmit={e => { e.preventDefault(); alEnviar(); }} className="shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:pb-7">
                {preguntas.length > 0 && !texto && !adjunto && (
                    <div className="preguntas" aria-label="Preguntas de siempre">
                        {preguntas.map(p => <button key={p} type="button" onClick={() => poner(p)} className="pregunta-tira" style={{ '--giro': `${giroDe(p, 1.2)}deg` } as CSSProperties}>{p}</button>)}
                    </div>
                )}
                {!libre && tieneContacto(texto) && (
                    <p role="note" className="mb-3 rounded-[3px] bg-pastel-mantequilla px-4 py-3 text-[16px] leading-snug text-pastel-mantequilla-ink">
                        El teléfono y el correo salen tapados hasta que cerréis el trato. <Link to="/privacidad#chat" className="underline underline-offset-[3px]">Por qué</Link>
                        {!conTrato && <button type="button" onClick={abrirTrato} className="ml-3 font-bold underline underline-offset-[3px]">Abrir el trato</button>}
                    </p>
                )}
                {fallo && <p role="alert" className="mb-2 text-[16px] font-semibold text-destructive">{fallo}</p>}
                <div className="escribir">
                    <div ref={cajaMas} className="relative shrink-0">
                        <button type="button" onClick={alternar} aria-haspopup="menu" aria-expanded={masAbierto} aria-label="Pasarle algo" className="pulsable flex h-[46px] w-[46px] items-center justify-center rounded-full"><Plus className={cn('h-6 w-6 transition-transform duration-200', masAbierto && 'rotate-45')} strokeWidth={2.2} /></button>
                        {masAbierto && (
                            <div role="menu" className="absolute bottom-[calc(100%+12px)] left-0 z-10 w-[250px] rounded-[18px] bg-sheet p-1.5 text-foreground shadow-e3">
                                <button type="button" role="menuitem" onClick={() => { cerrar(); abrirSets(); }} className="block w-full rounded-[13px] px-3.5 py-2.5 text-left text-[17px] font-semibold hover:bg-fill focus-visible:bg-fill">Un set tuyo<small className="block text-[15px] font-medium text-muted-foreground">Con los acordes, para tocarlo</small></button>
                                {!conTrato && <button type="button" role="menuitem" onClick={() => { cerrar(); abrirTrato(); }} className="block w-full rounded-[13px] px-3.5 py-2.5 text-left text-[17px] font-semibold hover:bg-fill focus-visible:bg-fill">Un trato<small className="block text-[15px] font-medium text-muted-foreground">Día, sitio y precio, por escrito</small></button>}
                            </div>
                        )}
                    </div>
                    <div className="min-w-0 flex-1">
                        {adjunto && <p className="mx-1 mt-1.5 flex items-center gap-2 border-b-2 border-dotted border-[#14110D]/30 pb-1.5 font-mano text-[22px] leading-tight"><span className="min-w-0 flex-1 truncate">Set: {adjunto.nombre}</span><button type="button" onClick={() => alAdjuntar(undefined)} aria-label="Quitar el set" className="flex h-9 w-9 items-center justify-center"><X className="h-5 w-5" /></button></p>}
                        <textarea ref={campo} rows={1} value={texto} onChange={e => alEscribir(e.target.value)} enterKeyHint="send"
                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); alEnviar(); } }}
                            placeholder={`Escribe a ${el.corto}`} aria-label={`Escribe a ${el.nombre}`} className="block w-full !text-[17px]" />
                    </div>
                    <button type="submit" disabled={!texto.trim() && !adjunto} aria-label="Enviar" className="pulsable flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-primary text-[#14110D] transition-opacity disabled:bg-transparent disabled:opacity-35"><ArrowUp className="h-6 w-6" strokeWidth={2.4} /></button>
                </div>
            </form>
        </section>
    );
}
