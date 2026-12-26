import { Fragment, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { useDesplegable } from '../../hooks/useDesplegable';
import type { Conocido } from '../../hooks/useMensajes';
import { tieneContacto } from '../../lib/fuga';
import { diasHasta, enTexto } from '../../lib/dias';
import { enTira, fechaLarga } from '../../lib/propuesta';
import { segun, sinBusca } from '../../lib/texto';
import { comoVa, deAhora, filasDeTrato, loHablado, pasosDe } from '../../lib/trato';
import { cn } from '../../lib/utils';
import type { ChatMessage, Event, Listing, Sobre } from '../../types';
import { Avatar } from '../ui/Avatar';
import { AMARILLO, FOCO, GRIS, MAL } from '../ui/estilos';
import { FotoDeQue } from './DeQue';
import { Frases, Globo, Redactar } from './Globo';
import { Avance } from './Pasos';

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
const OPCION = 'block w-full rounded-[14px] px-3.5 py-2.5 text-left text-[17px] font-semibold hover:bg-fill focus-visible:bg-fill focus-visible:outline-none';

/** Una conversación. Debajo del nombre, de qué va y cómo va; si cabe, eso se ve entero al lado */
export function Charla({ el, otro, yo, hoy, mensajes, listo, sobre, bolo, anuncio, texto, alEscribir, adjunto, alAdjuntar, alEnviar, alResponder, preguntas, libre, conTrato, abrirTrato, abrirSets, alVolver, fallo }: {
    otro: string; el: Conocido & { corto: string }; yo: string; hoy: Date;
    mensajes: ChatMessage[]; listo: boolean; sobre?: Sobre; bolo?: Event | null; anuncio?: Listing | null;
    texto: string; alEscribir: (v: string) => void; adjunto?: Adjunto; alAdjuntar: (a?: Adjunto) => void; alEnviar: () => void; alResponder: (m: ChatMessage, si: boolean) => Promise<void>;
    preguntas: string[]; libre: boolean;
    /** Cómo va ya se ve al lado */
    conTrato: boolean; abrirTrato: () => void; abrirSets: () => void; alVolver?: () => void; fallo?: string;
}) {
    const caja = useRef<HTMLDivElement>(null), campo = useRef<HTMLTextAreaElement>(null), [desde] = useState(() => Date.now()), [ocupado, setOcupado] = useState(false);
    const { abierto: masAbierto, alternar, cerrar, caja: cajaMas } = useDesplegable();
    const ultimo = mensajes[mensajes.length - 1];
    // Al abrir, abajo del todo; luego, solo si ya se estaba abajo o lo último es tuyo
    const primera = useRef(true), cuantos = mensajes.length, mio = ultimo?.senderId === yo;
    useLayoutEffect(() => {
        const e = caja.current;
        if (!e || !cuantos) return;
        if (primera.current || mio || e.scrollHeight - e.scrollTop - e.clientHeight < 260) e.scrollTo({ top: e.scrollHeight, behavior: primera.current ? 'auto' : 'smooth' });
        primera.current = false;
    }, [cuantos, mio]);
    const poner = (t: string) => { alEscribir(texto.trim() ? `${texto.trim()} ${t}` : t); campo.current?.focus(); };
    // Con el día, el sitio y el precio ya hablados, la barra lo enseña y ofrece cerrarlo
    // Si se empieza a hablar de otra cosa, el trato de antes no cuenta para esta; pero si quedó una propuesta por contestar, se puede aceptar igual
    const ahora = useMemo(() => deAhora(mensajes, sobre), [mensajes, sobre]), ultima = comoVa(mensajes, yo);
    const { estado, propuesta } = comoVa(ahora, yo), hablado = estado === 'nada' && loHablado(sobre, ahora, yo, hoy), pasos = pasosDe(ahora, yo, el.corto, sobre, hoy);
    // El día ya está en la hoja de calendario de al lado: solo se repite si lo han cambiado
    const que = propuesta?.propuesta ?? hablado, resumen = que ? enTira(que, !bolo && !anuncio && que.fecha === sobre?.fecha) : '', toca = estado === 'espera-mia' || !!hablado;
    const va = estado === 'hecho' ? `Trato hecho: ${resumen}` : estado === 'espera-mia' ? `Te ${segun(el.corto, 'propone', 'proponen')} ${resumen}` : estado === 'espera-suya' ? `Falta que ${el.corto} ${segun(el.corto, 'acepte', 'acepten')}` : estado === 'no' ? 'No ha salido. ¿Otra cosa?' : resumen || pasos.find(p => !p.hecho)!.dice;
    const acepta = async (m: ChatMessage) => { if (ocupado) return; setOcupado(true); try { await alResponder(m, true); } finally { setOcupado(false); } };

    return (
        <section aria-label={`Conversación con ${el.nombre}`} className="flex h-full min-w-0 flex-1 flex-col">
            <header className="flex shrink-0 items-center gap-3 px-4 py-2.5 md:px-6 md:py-4">
                {alVolver && <button type="button" onClick={alVolver} aria-label="Volver a los mensajes" className={cn('pulsable flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fill text-foreground', FOCO)}><ArrowLeft className="h-[22px] w-[22px]" strokeWidth={2.4} /></button>}
                <Link to={`/profile/${otro}`} className={cn('group flex min-w-0 flex-1 items-center gap-3 rounded-[14px]', FOCO)}>
                    <Avatar src={el.foto} name={el.nombre} className="h-11 w-11 shrink-0 text-[17px] md:h-12 md:w-12" />
                    <span className="min-w-0">
                        <span role="heading" aria-level={2} className="block truncate text-[18px] font-bold leading-tight tracking-[-0.02em] text-foreground group-hover:underline group-hover:underline-offset-4 md:text-[20px]">{el.nombre}</span>
                        {el.ciudad && <span className="block truncate text-[15px] leading-snug text-muted-foreground">{el.ciudad}</span>}
                    </span>
                </Link>
            </header>
            {conTrato ? <span aria-hidden className="block border-b border-hairline" /> : (
                <button type="button" onClick={abrirTrato} className="flex w-full shrink-0 items-center gap-3.5 border-y border-hairline px-4 py-3 text-left hover:bg-fill/60 focus-visible:bg-fill focus-visible:outline-none md:px-6">
                    <FotoDeQue sobre={sobre} bolo={bolo} anuncio={anuncio} className="h-[54px] w-[54px]" />
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-bold leading-tight tracking-[-0.01em] text-foreground">{sobre?.titulo ?? 'Día, sitio y precio'}</span>
                        <span className="mt-0.5 block truncate text-[15px] leading-snug text-muted-foreground first-letter:uppercase">{va}</span>
                        <Avance pasos={pasos} className="mt-2" />
                    </span>
                    <span className={cn('flex h-9 shrink-0 items-center rounded-full px-4 text-[15px] font-semibold', toca ? 'bg-primary text-primary-foreground' : 'bg-fill-strong text-foreground')}>{estado === 'espera-mia' ? 'Responder' : estado === 'nada' ? 'Proponer' : 'Ver'}</span>
                </button>
            )}

            <div ref={caja} className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-none" role="log" aria-live="polite" aria-label="Lo que os habéis dicho" tabIndex={0}>
                <div className="mx-auto flex min-h-full max-w-[820px] flex-col justify-end px-4 pb-4 pt-6 md:px-6">
                    {listo && !mensajes.length && <p className="mx-auto max-w-[22em] pb-6 text-center text-[17px] leading-snug text-muted-foreground">Cuéntale qué necesitas, qué día y dónde.</p>}
                    {mensajes.map((m, i) => {
                        const suya = m.senderId === yo, antes = mensajes[i - 1], luego = mensajes[i + 1];
                        const dia = !antes || !mismoDia(antes.timestamp, m.timestamp), sola = !luego || luego.senderId !== m.senderId || luego.timestamp - m.timestamp > 300_000 || luego.tipo === 'respuesta';
                        const set = m.tipo === 'set' && m.enlace ? rutaDeSet(m.enlace.url) : null, viva = m.id === ultima.propuesta?.id, deAntes = viva && m.id !== propuesta?.id;
                        const cambia = !!sobre?.desde && !!antes && antes.tipo !== 'apuntado' && antes.timestamp < sobre.desde && m.timestamp >= sobre.desde, seApunta = m.tipo === 'apuntado';
                        return (
                            <Fragment key={m.id}>
                                {dia && <p className="mb-4 mt-5 text-center text-[14px] font-semibold text-muted-foreground first:mt-0">{diaDe(m.timestamp, hoy)}</p>}
                                {cambia && <p className="mx-auto mb-4 mt-1 max-w-full truncate rounded-full bg-fill px-4 py-1.5 text-[14px] font-semibold text-foreground">{sobre!.titulo}{sobre!.fecha ? `, ${fechaLarga(sobre!.fecha).replace(',', '')}` : ''}</p>}
                                {seApunta && <p className="mx-auto mb-4 mt-1 w-fit max-w-full rounded-[20px] bg-fill px-4 py-1.5 text-center text-[14px] font-semibold text-foreground text-balance">{suya ? 'Te has' : `${el.corto} se ${segun(el.corto, 'ha', 'han')}`} apuntado a «{sinBusca(sobre?.titulo ?? bolo?.title ?? 'tu bolo')}»</p>}
                                {seApunta && !m.text ? null : m.tipo === 'respuesta' ? (
                                    <p className={cn('mx-auto mb-4 mt-2 w-fit rounded-full px-4 py-2 text-center text-[15px] font-semibold', m.aceptada ? 'bg-pastel-menta text-pastel-menta-ink' : 'bg-fill text-muted-foreground', m.timestamp > desde && 'llega')}>
                                        {m.aceptada ? `Trato hecho. ${suya ? 'Lo has aceptado' : `${el.corto} lo ${segun(el.corto, 'ha', 'han')} aceptado`}` : `${suya ? 'Has' : `${el.corto} ${segun(el.corto, 'ha', 'han')}`} dicho que no a la propuesta`}
                                    </p>
                                ) : (
                                    <div className={sola ? 'mb-3.5' : 'mb-1'}>
                                        {m.tipo === 'propuesta' && m.propuesta ? (
                                            <div className={cn('w-[min(100%,330px)] rounded-[22px] border border-hairline-strong bg-sheet p-4', suya && 'ml-auto', m.timestamp > desde && 'llega', !viva && 'opacity-60')}>
                                                <p className="text-[17px] font-bold tracking-[-0.015em] text-foreground">{suya ? 'Tu propuesta' : `${el.corto} te ${segun(el.corto, 'propone', 'proponen')}`}</p>
                                                <dl className="mt-2.5 grid gap-1.5">
                                                    {filasDeTrato(m.propuesta).map(f => <div key={f.etiqueta} className="grid grid-cols-[76px_minmax(0,1fr)] gap-2 text-[16px] leading-snug"><dt className="text-muted-foreground">{f.etiqueta}</dt><dd className="font-semibold text-foreground [overflow-wrap:anywhere]">{f.valor}</dd></div>)}
                                                </dl>
                                                {viva && ultima.estado === 'espera-mia' && (!conTrato || deAntes) && (
                                                    <div className="mt-4 flex gap-2">
                                                        <button type="button" onClick={() => void acepta(m)} disabled={ocupado} className={cn(AMARILLO, 'h-11 flex-1 px-4 text-[16px] disabled:opacity-60')}>Aceptar</button>
                                                        {!deAntes && <button type="button" onClick={abrirTrato} className={cn(GRIS, 'h-11 flex-1 px-4 text-[16px]')}>Cambiar algo</button>}
                                                    </div>
                                                )}
                                            </div>
                                        ) : set ? (
                                            <Link to={set} className={cn('flex w-[min(100%,330px)] items-center gap-3.5 rounded-[22px] border border-hairline-strong bg-sheet p-3 pr-4', suya && 'ml-auto', FOCO)}>
                                                <img src="/images/3d/recibo.webp" alt="" className="h-14 w-14 shrink-0 rounded-[14px] bg-pastel-lavanda object-contain p-1.5" />
                                                <span className="min-w-0 flex-1"><span className="line-clamp-2 text-[17px] font-bold leading-tight tracking-[-0.015em] text-foreground">{m.enlace!.nombre}</span><span className="mt-0.5 block text-[15px] text-muted-foreground">{m.enlace!.temas} {m.enlace!.temas === 1 ? 'tema' : 'temas'}. Abrir el set</span></span>
                                            </Link>
                                        ) : <Globo mio={suya} punta={sola} nuevo={m.timestamp > desde}>{conEnlaces(m.text)}</Globo>}
                                        {sola && <p className={cn('mt-1.5 px-1 text-[13px] text-muted-foreground', suya && 'text-right')}>{horaDe(m.timestamp)}{m.pendiente ? ', saldrá cuando haya cobertura' : ''}</p>}
                                    </div>
                                )}
                            </Fragment>
                        );
                    })}
                </div>
            </div>

            <div className="mx-auto w-full max-w-[820px] shrink-0 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-1 md:px-6 md:pb-6">
                {preguntas.length > 0 && !texto && !adjunto && <Frases frases={preguntas} etiqueta="Para empezar" alElegir={poner} />}
                {!libre && tieneContacto(texto) && (
                    <p role="note" className="mb-3 rounded-[16px] bg-pastel-mantequilla px-4 py-3 text-[16px] leading-snug text-pastel-mantequilla-ink">
                        El teléfono y el correo salen tapados hasta que cerréis el trato. <Link to="/privacidad#chat" className="underline underline-offset-[3px]">Por qué</Link>
                    </p>
                )}
                {fallo && <p role="alert" className={cn(MAL, 'mb-2')}>{fallo}</p>}
                <Redactar campo={campo} texto={texto} alEscribir={alEscribir} alEnviar={alEnviar} puede={!!texto.trim() || !!adjunto} pista={el.corto.length > 15 ? 'Escribe un mensaje' : `Escribe a ${el.corto}`} etiqueta={`Escribe a ${el.nombre}`}
                    encima={adjunto && <p className="mx-1 mt-1.5 flex items-center gap-2 rounded-[18px] bg-background py-1 pl-3.5 pr-1 text-[16px] font-semibold text-foreground"><span className="min-w-0 flex-1 truncate">Set: {adjunto.nombre}</span><button type="button" onClick={() => alAdjuntar(undefined)} aria-label="Quitar el set" className="flex h-9 w-9 items-center justify-center rounded-full"><X className="h-5 w-5" /></button></p>}
                    izquierda={
                        <div ref={cajaMas} className="relative shrink-0">
                            <button type="button" onClick={alternar} aria-haspopup="menu" aria-expanded={masAbierto} aria-label="Pasarle algo" className="pulsable flex h-[46px] w-[46px] items-center justify-center rounded-full text-foreground"><Plus className={cn('h-6 w-6 transition-transform duration-200', masAbierto && 'rotate-45')} strokeWidth={2.2} /></button>
                            {masAbierto && (
                                <div role="menu" className="absolute bottom-[calc(100%+12px)] left-0 z-10 w-[264px] rounded-[20px] bg-sheet p-1.5 text-foreground shadow-e3">
                                    <button type="button" role="menuitem" onClick={() => { cerrar(); abrirSets(); }} className={OPCION}>Un set tuyo<small className="block text-[15px] font-medium text-muted-foreground">Con los acordes, para tocarlo</small></button>
                                    {!conTrato && <button type="button" role="menuitem" onClick={() => { cerrar(); abrirTrato(); }} className={OPCION}>Una propuesta<small className="block text-[15px] font-medium text-muted-foreground">Día, sitio y precio, por escrito</small></button>}
                                </div>
                            )}
                        </div>
                    } />
            </div>
        </section>
    );
}
