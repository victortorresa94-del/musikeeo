import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { fraseFalta, queFalta } from '../../lib/escenario';
import { rotuloDe, type Fecha } from '../../lib/ruta';
import type { Escenario } from '../../types/cancionero';
import { Tarima } from './Tarima';

/** Tus fechas, cada una con su escenario en pequeño: se ve de un vistazo dónde falta alguien */
export function TiraEscenarios({ ruta, actual, hoy, escenarios }: { ruta: Fecha[]; actual: string; hoy: Date; escenarios: Escenario[] }) {
    const tira = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const t = tira.current, a = t?.querySelector<HTMLElement>('[aria-current]');
        if (t && a) t.scrollLeft = a.offsetLeft - t.clientWidth / 2 + a.offsetWidth / 2;
    }, [actual]);
    const fechas = ruta.filter(f => !f.pasada && f.clase !== 'apuntado').slice(0, 9);
    if (fechas.length < 2) return null;
    return (
        <nav ref={tira} aria-label="Tus fechas" className="-mx-5 md:mx-0 mt-10 md:mt-8 flex gap-5 md:gap-9 overflow-x-auto scrollbar-hide px-5 md:px-0 pb-1">
            {fechas.map(f => {
                const puestos = escenarios.find(e => e.id === f.id)?.puestos ?? [], libre = f.clase === 'libre';
                const como = libre ? 'libre' : !puestos.length ? 'sin montar' : queFalta(puestos).length > 1 ? `faltan ${queFalta(puestos).length}` : fraseFalta(puestos).replace(/^Te falta /, 'falta ').replace(/^(Estáis todos|Lo tienes)$/, 'completo');
                return (
                    <Link key={f.id} to={libre ? `/ruta?d=${f.id}` : `/ruta/${f.id}`} replace={!libre} aria-current={f.id === actual ? 'page' : undefined}
                        className="tira-escenario pulsable w-[108px] md:w-[132px] shrink-0 text-center">
                        <Tarima puestos={puestos} mini className="es-chica" />
                        <span className="mt-1.5 block text-[15px] font-bold leading-tight text-foreground">{rotuloDe(f, hoy)}</span>
                        <span className="block truncate text-[15px] leading-tight text-muted-foreground">{como}</span>
                    </Link>
                );
            })}
        </nav>
    );
}
