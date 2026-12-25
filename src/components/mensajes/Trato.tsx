import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { diasHasta, enTexto } from '../../lib/dias';
import { fechaLarga } from '../../lib/propuesta';
import { mayuscula, segun } from '../../lib/texto';
import { aBorrador, aPropuesta, borradorDe, comoVa, deEquipo, filasDeTrato, importeDe, leerCharla, loHablado, pasosDe, queFalta, type Borrador, type Campo as Hueco } from '../../lib/trato';
import type { ChatMessage, PropuestaBolo } from '../../types';
import { Filas } from '../ficha/Marco';
import { Campo, Texto } from '../ui/campos';
import { AMARILLO, ENLACE, ENTRADA, GRIS, MAL } from '../ui/estilos';
import { DeQue, type DatosDeQue } from './DeQue';
import { Pasos } from './Pasos';

export interface DatosTrato extends DatosDeQue {
    mensajes: ChatMessage[];
    yo: string;
    /** Cómo se llama la otra persona, en corto */
    el: string;
    hoy: Date;
    alProponer: (p: PropuestaBolo) => Promise<void>;
    alResponder: (m: ChatMessage, si: boolean) => Promise<void>;
    /** Lo que se puede hacer cuando está hecho: añadirlo a tus bolos */
    hecho?: (p: PropuestaBolo) => ReactNode;
}
const FALTA: Partial<Record<Hueco, string>> = { fecha: 'Falta el día.', sitio: 'Falta dónde es.', cache: 'Falta el precio.' };
const PRINCIPAL = cn(AMARILLO, 'w-full disabled:opacity-60'), OTRA = cn(GRIS, 'w-full disabled:opacity-60');

/** Cómo va lo que has pedido: los pasos, lo acordado y lo que toca hacer ahora. En la hoja del móvil,
 *  si aún no hay trato, se abre directamente para proponerlo */
export function Trato({ sobre, bolo, anuncio, mensajes, yo, el, hoy, alProponer, alResponder, hecho, enHoja }: DatosTrato & { enHoja?: boolean }) {
    const { estado, propuesta, respuesta } = comoVa(mensajes, yo), equipo = propuesta ? propuesta.propuesta!.clase === 'equipo' : deEquipo(sobre);
    const [cambia, setCambia] = useState(''), [tocado, setTocado] = useState<Partial<Borrador>>({}), [mas, setMas] = useState(false), [fallo, setFallo] = useState<{ de?: Hueco; dice: string }>(), [ocupado, setOcupado] = useState(false);
    const caja = useRef<HTMLFormElement>(null), id = useId();
    const hablado = useMemo(() => estado === 'nada' && !!loHablado(sobre, mensajes, yo, hoy), [estado, sobre, mensajes, yo, hoy]);
    const abierto = estado === 'nada' ? enHoja || hablado || cambia === 'nada' : cambia === propuesta?.id;
    const dicho = useMemo(() => estado === 'nada' ? leerCharla(mensajes) : {}, [estado, mensajes]);
    const base = useMemo(() => propuesta ? aBorrador(propuesta.propuesta!) : borradorDe(sobre, dicho, hoy), [propuesta, sobre, dicho, hoy]);
    const b: Borrador = { ...base, ...tocado }, pon = (c: Hueco, v: string) => { setTocado(t => ({ ...t, [c]: v })); setFallo(undefined); };
    const deLaCharla = estado === 'nada' && (['fecha', 'hora', 'cache'] as const).some(c => dicho[c] && tocado[c] === undefined && b[c] === dicho[c]);
    const abre = (que: string) => { setCambia(que); setTocado({}); setFallo(undefined); };

    const proponer = async () => {
        const falta = queFalta(b, equipo, hoy);
        if (falta) { setFallo({ de: falta, dice: FALTA[falta]! }); caja.current?.querySelector<HTMLElement>(`[data-campo="${falta}"]`)?.focus(); return; }
        setOcupado(true);
        try { await alProponer(aPropuesta(b, equipo)); setTocado({}); setCambia(''); } catch { setFallo({ dice: 'No se ha enviado. Prueba otra vez.' }); } finally { setOcupado(false); }
    };
    const responder = async (si: boolean) => { if (ocupado) return; setOcupado(true); try { await alResponder(propuesta!, si); } finally { setOcupado(false); } };
    const pasada = !!propuesta && diasHasta(hoy, propuesta.propuesta!.fecha) < 0, importe = importeDe(b.cache);
    const marca = (c: Hueco) => fallo?.de === c && 'ring-2 ring-inset ring-destructive';

    return (
        <section aria-label="Cómo va">
            {(!enHoja || !abierto) && <>
                {sobre && <DeQue sobre={sobre} bolo={bolo} anuncio={anuncio} />}
                <div className={cn(sobre && 'mt-6')}><Pasos pasos={pasosDe(mensajes, yo, el, sobre, hoy)} /></div>
            </>}

            {abierto ? (
                <form ref={caja} noValidate onSubmit={e => { e.preventDefault(); void proponer(); }} className={cn('grid gap-5', !enHoja && 'mt-7 border-t border-hairline pt-6')}>
                    {deLaCharla && <p className="rounded-[16px] bg-pastel-cielo px-4 py-3 text-[15px] leading-snug text-pastel-cielo-ink">Está relleno con lo que ya habéis hablado. Repásalo antes de enviarlo.</p>}
                    <Campo que="Qué"><input value={b.que} onChange={e => pon('que', e.target.value)} maxLength={90} placeholder={equipo ? 'Dos altavoces' : 'Boda en Sitges'} className={ENTRADA} /></Campo>
                    <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-3">
                        <Reloj que="Día" tipo="date" campo="fecha" valor={b.fecha} dice={b.fecha ? mayuscula(fechaLarga(b.fecha).replace(',', '')) : ''} min={enTexto(hoy)} className={marca('fecha')} alPoner={v => pon('fecha', v)} />
                        <Reloj que="Hora" tipo="time" campo="hora" valor={b.hora} dice={b.hora} alPoner={v => pon('hora', v)} />
                    </div>
                    <Campo que={equipo ? 'Dónde se recoge' : 'Dónde'}><input data-campo="sitio" value={b.sitio} onChange={e => pon('sitio', e.target.value.slice(0, 120))} placeholder="Sala o pueblo" className={cn(ENTRADA, marca('sitio'))} /></Campo>
                    <Campo que="Precio" al={<span className="pointer-events-none pr-3 text-[17px] text-muted-foreground">€</span>}>
                        <input data-campo="cache" inputMode="decimal" value={b.cache} onChange={e => pon('cache', e.target.value.replace(/[^\d.,]/g, '').slice(0, 9))} placeholder="600" className={cn(ENTRADA, 'pr-10', marca('cache'))} />
                    </Campo>
                    {(mas || b.duracion) && !equipo && <Campo que="Duración"><input value={b.duracion} onChange={e => pon('duracion', e.target.value)} maxLength={60} placeholder="Dos pases de 45 minutos" className={ENTRADA} /></Campo>}
                    {(mas || b.notas) && <Campo que="Notas"><Texto valor={b.notas} max={300} filas={2} ejemplo={equipo ? 'Fianza, fundas…' : 'Cena, sonido, ropa…'} alEscribir={v => pon('notas', v)} /></Campo>}
                    {!mas && !b.notas && <button type="button" onClick={() => setMas(true)} className={cn(ENLACE, '-my-2 justify-self-start')}>{equipo ? 'Añadir una nota' : 'Añadir la duración o una nota'}</button>}
                    {fallo && <p role="alert" id={`${id}-mal`} className={MAL}>{fallo.dice}</p>}
                    <div className="grid gap-1">
                        <button type="submit" disabled={ocupado} aria-busy={ocupado} className={PRINCIPAL}>{ocupado ? 'Enviando…' : importe === 0 && !equipo ? 'Enviar la propuesta' : `Enviárselo a ${el}`}</button>
                        {cambia && <button type="button" onClick={() => abre('')} className={cn(ENLACE, 'justify-self-center')}>Dejarlo como estaba</button>}
                        <p className="mt-2 text-center text-[15px] leading-snug text-muted-foreground">Queda por escrito para los dos. <Link to="/privacidad#chat" className="underline underline-offset-[3px]">Con el trato hecho, ya se ven los teléfonos</Link>.</p>
                    </div>
                </form>
            ) : propuesta ? (
                <div className="mt-5">
                    <Filas filas={filasDeTrato(propuesta.propuesta!)} className="border-y border-hairline [&>div]:grid-cols-[88px_minmax(0,1fr)]" />
                    <div className="mt-5 grid gap-2.5">
                        {estado === 'espera-mia' ? <>
                            {!pasada && <button type="button" onClick={() => void responder(true)} disabled={ocupado} aria-busy={ocupado} className={PRINCIPAL}>Aceptar el trato</button>}
                            <button type="button" onClick={() => abre(propuesta.id)} className={OTRA}>Cambiar algo</button>
                            <button type="button" onClick={() => void responder(false)} disabled={ocupado} className={cn(ENLACE, 'justify-self-center')}>No me va bien</button>
                        </> : estado === 'espera-suya' ? <button type="button" onClick={() => abre(propuesta.id)} className={OTRA}>Cambiar algo</button>
                            : estado === 'no' ? <>
                                <p className="mb-1 text-[16px] leading-snug text-foreground">{respuesta!.senderId === yo ? 'Has dicho que no a esta propuesta.' : `A ${el} no ${segun(el, 'le', 'les')} va bien así.`}</p>
                                <button type="button" onClick={() => abre(propuesta.id)} className={PRINCIPAL}>Proponer otra cosa</button>
                            </> : <>
                                {hecho?.(propuesta.propuesta!)}
                                <p className="rounded-[16px] bg-pastel-menta px-4 py-3 text-[15px] leading-snug text-pastel-menta-ink">Trato hecho. Ya podéis pasaros el teléfono por aquí.</p>
                                <button type="button" onClick={() => { abre(propuesta.id); setTocado({ fecha: '', hora: '' }); }} className={cn(ENLACE, 'justify-self-center')}>Hacer otro trato</button>
                            </>}
                    </div>
                </div>
            ) : <button type="button" onClick={() => abre('nada')} className={cn(OTRA, 'mt-7')}>Proponer día, sitio y precio</button>}
        </section>
    );
}

/** El día y la hora: se leen escritos y al tocarlos sale el calendario o el reloj del móvil */
function Reloj({ que, tipo, campo, valor, dice, min, className, alPoner }: { que: string; tipo: 'date' | 'time'; campo: Hueco; valor: string; dice: string; min?: string; className?: string | false; alPoner: (v: string) => void }) {
    return (
        <Campo que={que}>
            <span className={cn(ENTRADA, 'relative flex items-center focus-within:ring-2 focus-within:ring-inset focus-within:ring-foreground', className)}>
                <span aria-hidden className={cn('truncate', !dice && 'text-muted-foreground')}>{dice || (tipo === 'date' ? 'Elegir' : '21:00')}</span>
                <input key={valor} data-campo={campo} type={tipo} defaultValue={valor} min={min} step={tipo === 'time' ? 900 : undefined} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    onClick={e => { try { e.currentTarget.showPicker(); } catch { /* el navegador ya lo abre solo */ } }}
                    onChange={e => { const v = e.target.value; if (v && (!min || v >= min) && v < '2100') alPoner(v); }} />
            </span>
        </Campo>
    );
}
