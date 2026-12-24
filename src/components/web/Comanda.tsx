import { useEffect, useRef } from 'react';
import type { Plato } from '../../lib/web/platos';
import { Flecha } from './Iconos';

const HORA = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** La cuenta del sushi: cada plato que coges de la cinta cae aquí, con su sitio en Explorar. Y al
 *  final, la única línea que importa: cuánto se queda Musikeeo. En el móvil es una tira fina. */
export function Comanda({ platos, alVaciar }: { platos: Plato[]; alVaciar: () => void }) {
    const lista = useRef<HTMLUListElement>(null);
    const cuantos = platos.length;
    useEffect(() => { const l = lista.current; l?.scrollTo({ top: l.scrollHeight, left: l.scrollWidth, behavior: 'smooth' }); }, [cuantos]);

    return (
        <aside aria-label="Tu comanda" className="comanda absolute inset-x-3 bottom-3 z-20 sm:inset-x-auto sm:bottom-9 sm:right-10 sm:w-[330px]">
            <div className="ticket bg-white px-4 pb-5 pt-3.5 text-[14px] sm:px-5 sm:pb-7 sm:pt-5">
                <div className="hidden items-baseline justify-between sm:flex">
                    <p className="font-display text-[19px] font-extrabold tracking-[-0.03em]">Tu comanda</p>
                    <p className="font-mono text-[12px] text-tinta-suave">{HORA.format(new Date())}</p>
                </div>
                <div className="flex items-center gap-3 sm:block">
                    <ul ref={lista} aria-live="polite" className="flex min-w-0 flex-1 gap-1 overflow-auto border-dashed border-tinta/25 sm:mt-3 sm:block sm:max-h-[min(220px,24svh)] sm:border-y sm:py-2">
                        {platos.map(p => (
                            <li key={p.id} data-plato={p.id} className="linea-comanda shrink-0">
                                <a href={p.destino} className="group flex h-11 items-center gap-3 rounded-lg font-mono">
                                    <span className={`fondo-${p.color} grid h-11 w-11 shrink-0 place-items-center rounded-full sm:h-9 sm:w-9`}>
                                        <img src={p.figura} alt="" className="h-9 w-9 object-contain sm:h-8 sm:w-8" />
                                    </span>
                                    <span className="min-w-0 flex-1 truncate decoration-amarillo decoration-2 underline-offset-4 group-hover:underline max-sm:sr-only">{p.nombre}</span>
                                    <Flecha className="h-4 w-4 shrink-0 max-sm:hidden" />
                                </a>
                            </li>
                        ))}
                    </ul>
                    <dl className="flex shrink-0 items-baseline justify-between gap-2 font-mono sm:mt-3">
                        <dt>Comisión<span className="max-sm:sr-only"> de Musikeeo</span></dt>
                        <dd className="text-[20px] font-bold">0 €</dd>
                    </dl>
                </div>
                <a href={cuantos === 1 ? platos[0].destino : '/explorar'} className="boton boton-amarillo mt-3 h-12 w-full">Ver quién puede</a>
                <button type="button" onClick={alVaciar} className="mx-auto mt-1 hidden px-3 py-2 text-[14px] text-tinta-suave underline-offset-4 hover:underline sm:block">Devolver los platos</button>
            </div>
        </aside>
    );
}
