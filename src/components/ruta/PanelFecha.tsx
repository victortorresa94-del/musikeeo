import type { ReactNode } from 'react';
import { titularDe, type Fecha } from '../../lib/ruta';
import { Apuntada } from './FechaApuntada';
import { Colgada } from './FechaColgada';
import { Libre } from './FechaLibre';
import { Propia } from './FechaPropia';

/** Todo lo de una fecha, debajo de la carretera. Cambia según de quién sea el bolo: tuyo, de otro,
 *  uno que has colgado tú o ninguno todavía. Nada de cajas: columnas abiertas, como un programa de mano. */
export function PanelFecha({ f, hoy, apunte }: { f: Fecha; hoy: Date; apunte: string }) {
    const titular = <Titular f={f} hoy={hoy} apunte={apunte} />;
    return (
        <div className="mx-auto w-full max-w-[1520px] px-5 md:px-10 xl:px-14 pt-7 md:pt-9 pb-16 md:pb-24">
            {f.clase === 'libre' ? <Libre f={f} hoy={hoy} titular={titular} />
                : f.clase === 'publicado' ? <Colgada f={f} titular={titular} />
                    : f.clase === 'apuntado' ? <Apuntada f={f} hoy={hoy} titular={titular} />
                        : <Propia f={f} hoy={hoy} titular={titular} />}
        </div>
    );
}

/** En el ordenador el titular va aquí; en el móvil ya está escrito en el cielo */
function Titular({ f, hoy, apunte }: { f: Fecha; hoy: Date; apunte: string }) {
    const [, cuando, que] = titularDe(f, hoy).match(/^([^,]*), (.*)$/s) ?? ['', titularDe(f, hoy), ''];
    return (
        <div className="max-md:hidden">
            <h1 className="text-[clamp(34px,2.9vw,46px)] font-extrabold leading-[1.02] tracking-[-0.035em] text-foreground text-balance">{cuando}{que && <>,<br />{que}</>}</h1>
            <p className="mt-2.5 text-[17px] font-medium text-muted-foreground">{apunte}</p>
        </div>
    );
}

/** Una columna del panel: su título y lo suyo */
export function Columna({ titulo, dato, children, className = '' }: { titulo: string; dato?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <section className={`min-w-0 ${className}`}>
            <h2 className="flex items-baseline justify-between gap-3 text-[22px] md:text-[25px] font-bold leading-tight tracking-[-0.025em] text-foreground">
                <span>{titulo}</span>
                {dato && <span className="text-[15px] font-medium tracking-normal text-muted-foreground tabular-nums">{dato}</span>}
            </h2>
            <div className="mt-3 md:mt-4">{children}</div>
        </section>
    );
}
