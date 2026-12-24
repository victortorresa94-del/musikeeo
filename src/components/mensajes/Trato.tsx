import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { diasHasta, enTexto } from '../../lib/portada';
import { fechaLarga } from '../../lib/propuesta';
import { aBorrador, aPropuesta, borradorDe, comoVa, deEquipo, dinero, importeDe, leerCharla, queFalta, type Borrador, type Campo } from '../../lib/trato';
import type { ChatMessage, PropuestaBolo, Sobre } from '../../types';
import { Redondel } from '../muro/Redondel';
import { AMARILLO, ENLACE } from '../ruta/piezas';

export interface DatosTrato {
    sobre?: Sobre;
    mensajes: ChatMessage[];
    yo: string;
    /** Cómo se llama cada uno, en corto */
    nombres: { yo: string; el: string };
    hoy: Date;
    alProponer: (p: PropuestaBolo) => Promise<void>;
    alResponder: (m: ChatMessage, si: boolean) => Promise<void>;
    /** Lo que se puede hacer cuando está hecho: ponerlo en la ruta */
    hecho?: (p: PropuestaBolo) => ReactNode;
}
const FALTA: Partial<Record<Campo, string>> = { fecha: 'Falta el día.', sitio: 'Falta dónde es.', cache: 'Falta el precio.' };

/** El trato: un papel que se rellena solo con lo que se va hablando. Lo impreso, a máquina; lo vuestro,
 *  a mano. Se propone, y cuando la otra persona dice que sí, cae el sello */
export function Trato({ sobre, mensajes, yo, nombres, hoy, alProponer, alResponder, hecho, enHoja }: DatosTrato & { enHoja?: boolean }) {
    const { estado, propuesta, respuesta } = comoVa(mensajes, yo), equipo = propuesta ? propuesta.propuesta!.clase === 'equipo' : deEquipo(sobre);
    const [cambia, setCambia] = useState<string>(''), [tocado, setTocado] = useState<Partial<Borrador>>({}), [mas, setMas] = useState(false), [fallo, setFallo] = useState(''), [ocupado, setOcupado] = useState(false);
    const papel = useRef<HTMLDivElement>(null);
    const abierto = estado === 'nada' || cambia === propuesta?.id;
    const dicho = useMemo(() => estado === 'nada' ? leerCharla(mensajes) : {}, [estado, mensajes]);
    const base = useMemo(() => propuesta ? aBorrador(propuesta.propuesta!) : borradorDe(sobre, dicho, hoy), [propuesta, sobre, dicho, hoy]);
    const b: Borrador = abierto ? { ...base, ...tocado } : base;
    const pon = (c: Campo, v: string) => { setTocado(t => ({ ...t, [c]: v })); setFallo(''); };
    // Lo que ha salido de la conversación y no se ha tocado va marcado con rotulador
    const marca = (c: 'fecha' | 'hora' | 'cache') => abierto && estado === 'nada' && dicho[c] && tocado[c] === undefined && b[c] === dicho[c] ? 'dicho' : '';
    const hayMarca = (['fecha', 'hora', 'cache'] as const).some(marca);

    const proponer = async () => {
        const falta = queFalta(b, equipo, hoy);
        if (falta) { setFallo(FALTA[falta]!); papel.current?.querySelector<HTMLElement>(`[data-campo="${falta}"]`)?.focus(); return; }
        setOcupado(true);
        try { await alProponer(aPropuesta(b, equipo)); setTocado({}); setCambia(''); } catch { setFallo('No se ha enviado. Prueba otra vez.'); } finally { setOcupado(false); }
    };
    const responder = async (si: boolean) => { if (ocupado) return; setOcupado(true); try { await alResponder(propuesta!, si); } finally { setOcupado(false); } };
    const importe = importeDe(b.cache), precio = b.cache && Number.isFinite(importe) ? dinero(importe) : '';
    const pasada = !!b.fecha && diasHasta(hoy, b.fecha) < 0;

    return (
        <section aria-label="El trato">
            <div ref={papel} className={cn('trato', enHoja && 'es-hoja', estado === 'hecho' && respuesta && Date.now() - respuesta.timestamp < 4000 && 'se-hunde')}>
                <img src="/images/muro/chincheta.webp" width={84} height={99} alt="" className="trato-pin" />
                <h2>El trato</h2>
                {abierto && <p className="trato-pista">{hayMarca ? 'Lo marcado sale de lo que habéis hablado.' : estado === 'nada' ? 'Se va rellenando con lo que habláis.' : 'Cambia lo que haga falta y se lo vuelves a proponer.'}</p>}

                <div className="mt-3">
                    {(abierto || b.que) && (
                        <Renglon que="Qué">
                            {abierto ? <input value={b.que} onChange={e => pon('que', e.target.value)} maxLength={90} placeholder={equipo ? 'qué cosa' : 'qué bolo'} aria-label="Qué es" className="valor !text-[25px]" /> : <span className="valor">{b.que}</span>}
                        </Renglon>
                    )}
                    <Renglon que="Cuándo">
                        <span className="par">
                            <Toca abierto={abierto} tipo="date" campo="fecha" valor={b.fecha} dice={b.fecha ? fechaLarga(b.fecha).replace(',', '') : ''} hueco="qué día" min={enTexto(hoy)} clase={marca('fecha')} alPoner={v => pon('fecha', v)} />
                            {(abierto || b.hora) && <Toca abierto={abierto} tipo="time" campo="hora" valor={b.hora} dice={b.hora} hueco="a qué hora" clase={marca('hora')} alPoner={v => pon('hora', v)} />}
                        </span>
                    </Renglon>
                    {(abierto || (b.sitio && b.sitio !== 'Por decir')) && (
                        <Renglon que="Dónde">
                            {abierto ? <Crece valor={b.sitio} alPoner={v => pon('sitio', v)} max={120} hueco={equipo ? 'dónde se recoge' : 'sala o pueblo'} campo="sitio" etiqueta="Dónde" /> : <span className="valor">{b.sitio}</span>}
                        </Renglon>
                    )}
                    <Renglon que={equipo ? 'Precio' : 'Caché'}>
                        {abierto ? (
                            <span className="flex items-baseline gap-1.5">
                                <input data-campo="cache" inputMode="decimal" value={b.cache} onChange={e => pon('cache', e.target.value.replace(/[^\d.,]/g, '').slice(0, 9))} placeholder="cuánto" aria-label={equipo ? 'Precio en euros' : 'Caché en euros'}
                                    className={`valor !text-[25px] ${marca('cache')}`} style={{ width: `${Math.max(3, b.cache.length || 6) * 0.6}em` }} />
                                {b.cache && <span className="valor">{b.cache === '0' ? '€, gratis' : '€'}</span>}
                            </span>
                        ) : <span className="valor">{precio}</span>}
                    </Renglon>
                    {(b.duracion || (abierto && mas)) && !equipo && (
                        <Renglon que="Rato">{abierto ? <input value={b.duracion} onChange={e => pon('duracion', e.target.value)} maxLength={60} placeholder="2 pases de 45" aria-label="Cuánto rato se toca" className="valor !text-[25px]" /> : <span className="valor">{b.duracion}</span>}</Renglon>
                    )}
                    {(b.notas || (abierto && mas)) && (
                        <Renglon que="Y…">{abierto ? <Crece valor={b.notas} alPoner={v => pon('notas', v)} max={300} hueco={equipo ? 'fianza, fundas…' : 'cena, sonido, ropa…'} campo="notas" etiqueta="Lo demás" /> : <span className="valor">{b.notas}</span>}</Renglon>
                    )}
                </div>
                {abierto && !mas && !b.notas && <button type="button" onClick={() => setMas(true)} className={`${ENLACE} mt-1.5 !text-[15px] !text-[#14110D]`}>{equipo ? 'Añadir algo más' : 'Añadir el rato o algo más'}</button>}

                {!abierto && estado !== 'no' && (
                    <p className={cn('de-acuerdo', estado === 'hecho' && 'con-sello')}>
                        <small>De acuerdo</small>
                        <span>{propuesta!.senderId === yo ? nombres.yo : nombres.el}<Redondel /></span>
                        <span className={estado === 'hecho' ? undefined : 'aun-no'}>{propuesta!.senderId === yo ? nombres.el : nombres.yo}{estado === 'hecho' && <Redondel />}</span>
                    </p>
                )}
                {estado === 'hecho' && !abierto && <span className="sello se-estampa">Trato hecho</span>}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1.5">
                {abierto ? <>
                    <button type="button" onClick={() => void proponer()} disabled={ocupado} aria-busy={ocupado} className={`${AMARILLO} disabled:opacity-60 max-md:w-full`}>{ocupado ? 'Enviando…' : estado === 'nada' ? `Proponérselo a ${nombres.el}` : 'Proponer este'}</button>
                    {cambia && <button type="button" onClick={() => { setCambia(''); setTocado({}); setFallo(''); }} className={ENLACE}>Dejarlo como estaba</button>}
                </> : estado === 'espera-mia' ? <>
                    {!pasada && <button type="button" onClick={() => void responder(true)} disabled={ocupado} aria-busy={ocupado} className={`${AMARILLO} disabled:opacity-60 max-md:w-full`}>Trato hecho</button>}
                    <button type="button" onClick={() => setCambia(propuesta!.id)} className={ENLACE}>Cambiar algo</button>
                    <button type="button" onClick={() => void responder(false)} className={`${ENLACE} !text-muted-foreground`}>No me va bien</button>
                </> : estado === 'espera-suya' ? <>
                    <p className="w-full text-[17px] leading-snug text-foreground">Falta que {nombres.el} diga que sí.</p>
                    <button type="button" onClick={() => setCambia(propuesta!.id)} className={ENLACE}>Cambiar algo</button>
                </> : estado === 'no' ? <>
                    <p className="w-full text-[17px] leading-snug text-foreground">{respuesta!.senderId === yo ? 'Has dicho que no a este.' : `A ${nombres.el} no le va bien así.`}</p>
                    <button type="button" onClick={() => setCambia(propuesta!.id)} className={ENLACE}>Proponer otra cosa</button>
                </> : <>
                    {hecho?.(propuesta!.propuesta!)}
                    <p className="w-full text-[16px] leading-snug text-muted-foreground">Ya podéis pasaros el teléfono por aquí.</p>
                    <button type="button" onClick={() => { setCambia(propuesta!.id); setTocado({ fecha: '', hora: '' }); }} className={ENLACE}>Hacer otro trato</button>
                </>}
                {fallo && <p role="alert" className="w-full pt-1 text-[16px] font-semibold text-destructive">{fallo}</p>}
                {abierto && estado === 'nada' && <p className="w-full text-[15px] leading-snug text-muted-foreground">Queda por escrito para los dos. <Link to="/privacidad#chat" className="underline underline-offset-[3px]">Y se destapan los teléfonos</Link>.</p>}
            </div>
        </section>
    );
}

const Renglon = ({ que, children }: { que: string; children: ReactNode }) => <div className="renglon"><span className="que">{que}</span><div className="min-w-0">{children}</div></div>;

/** El día y la hora: se leen escritos y al tocarlos sale el calendario o el reloj del móvil */
function Toca({ abierto, tipo, campo, valor, dice, hueco, min, clase, alPoner }: { abierto: boolean; tipo: 'date' | 'time'; campo: Campo; valor: string; dice: string; hueco: string; min?: string; clase: string; alPoner: (v: string) => void }) {
    if (!abierto) return <span className="valor">{dice}</span>;
    return (
        <span className="toca-hueco">
            <span aria-hidden className={`valor ${dice ? clase : 'es-hueco'}`}>{dice || hueco}</span>
            <input key={valor} data-campo={campo} type={tipo} defaultValue={valor} min={min} step={tipo === 'time' ? 900 : undefined} aria-label={tipo === 'date' ? 'Qué día' : 'A qué hora'}
                onClick={e => { try { e.currentTarget.showPicker(); } catch { /* el navegador ya lo abre solo */ } }}
                onChange={e => { const v = e.target.value; if (v && (!min || v >= min) && v < '2100') alPoner(v); }} />
        </span>
    );
}

/** Un renglón que crece si no cabe */
function Crece({ valor, alPoner, max, hueco, campo, etiqueta }: { valor: string; alPoner: (v: string) => void; max: number; hueco: string; campo: Campo; etiqueta: string }) {
    return (
        <span className="grid">
            <span aria-hidden className="valor invisible col-start-1 row-start-1 whitespace-pre-wrap">{valor || hueco} </span>
            <textarea data-campo={campo} rows={1} value={valor} onChange={e => alPoner(e.target.value.replace(/\n/g, ' ').slice(0, max))} placeholder={hueco} aria-label={etiqueta} className="valor col-start-1 row-start-1 h-full overflow-hidden !text-[25px]" />
        </span>
    );
}
