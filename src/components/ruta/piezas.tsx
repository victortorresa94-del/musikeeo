import { Link, type To } from 'react-router-dom';
import type { ReactNode } from 'react';
import { enlacesMapa } from '../../lib/compartirBolo';
import { horarioDe, type Fecha } from '../../lib/ruta';

export const BOTON = 'pulsable inline-flex h-[52px] items-center justify-center rounded-full px-7 text-[17px] font-semibold whitespace-nowrap';
export const AMARILLO = `${BOTON} bg-primary text-primary-foreground`;
export const NEGRO = `${BOTON} bg-foreground text-background`;
export const GRIS = `${BOTON} bg-fill-strong text-foreground`;
/** Lo que se puede hacer pero no es lo principal: letra subrayada, sin botón */
export const ENLACE = 'inline-flex min-h-[44px] items-center text-[16px] font-semibold text-foreground underline decoration-foreground/25 decoration-2 underline-offset-[5px] hover:decoration-foreground';

/** A qué hora es cada cosa y cómo se llega */
export function HorarioYSitio({ f, children }: { f: Fecha; children?: ReactNode }) {
    const horas = horarioDe(f), direccion = f.bolo?.direccion || f.lugar;
    const mapa = direccion ? enlacesMapa(direccion) : null;
    return (
        <>
            {horas.length > 0 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-[18px] leading-snug">
                    {horas.map((h, i) => (
                        <div key={i} className="contents">
                            <dt className="font-bold tabular-nums text-foreground">{h.hora || '·'}</dt>
                            <dd className="min-w-0 text-foreground/80">{h.que}{h.hasta ? `, hasta las ${h.hasta}` : ''}</dd>
                        </div>
                    ))}
                </dl>
            )}
            {f.lugar && (
                <p className={`${horas.length ? 'mt-5' : ''} text-[17px] leading-snug text-foreground`}>
                    {f.lugar}
                    {mapa && (
                        <span className="mt-0.5 flex flex-wrap gap-x-5">
                            <a href={mapa.google} target="_blank" rel="noopener noreferrer" className={ENLACE}>Cómo llegar</a>
                            <a href={mapa.waze} target="_blank" rel="noopener noreferrer" className={`${ENLACE} text-muted-foreground`}>Waze</a>
                            <a href={mapa.apple} target="_blank" rel="noopener noreferrer" className={`${ENLACE} text-muted-foreground`}>Apple</a>
                        </span>
                    )}
                </p>
            )}
            {children}
        </>
    );
}

export const Ir = ({ a, children, state }: { a: To; children: ReactNode; state?: unknown }) => <Link to={a} state={state} className={ENLACE}>{children}</Link>;
