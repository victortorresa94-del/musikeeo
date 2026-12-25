import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMedia } from '../../hooks/useMedia';
import type { Pieza, Seccion } from '../../lib/oferta';
import { cn } from '../../lib/utils';
import { SECCION } from '../ui/estilos';
import { EnBlanco, FilaEnBlanco } from './Tarjetas';
import { Rejilla } from './Tira';

/** Una lista entera con sus apartados («Este finde», «Un poco más lejos»). Con `filas`, los bolos van en
 *  filas en el móvil: se leen por fecha */
export function Listado({ secciones, cargando, pinta, filas, ancha, className }: {
    secciones: Seccion[]; cargando: boolean; pinta: (p: Pieza, o: { prioridad: boolean; fila: boolean }) => ReactNode;
    filas?: boolean; ancha?: boolean; className?: string;
}) {
    const grande = useMedia('(min-width: 768px)'), fila = !!filas && !grande;
    const caja = (cosas: ReactNode[], en = fila) => en ? <div className="space-y-5">{cosas}</div> : <Rejilla ancha={ancha}>{cosas}</Rejilla>;
    if (cargando) return <div className={className}>{caja(Array.from({ length: fila ? 5 : 12 }, (_, i) => fila ? <FilaEnBlanco key={i} /> : <EnBlanco key={i} proporcion={ancha ? 'aspect-[4/3]' : undefined} />))}</div>;
    return (
        <div className={cn('space-y-10 md:space-y-14', className)}>
            {secciones.map((s, i) => {
                const en = fila && s.piezas.every(p => p.tipo === 'bolo' || p.tipo === 'nota');
                return <section key={s.id} aria-label={s.titulo || undefined}>
                    {s.titulo && (
                        <div className="mb-3.5 flex items-end justify-between gap-4 md:mb-5">
                            <h2 className={SECCION}>{s.titulo}</h2>
                            {s.a && <Link to={s.a} aria-label={`Ver todo: ${s.titulo}`} className="-my-2.5 flex h-11 items-center text-[15px] font-semibold text-foreground underline-offset-4 hover:underline md:text-[16px]">Ver todo</Link>}
                        </div>
                    )}
                    {caja(s.piezas.map((p, k) => <div key={p.clave} className="min-w-0">{pinta(p, { prioridad: i === 0 && k < 4, fila: en })}</div>), en)}
                </section>;
            })}
        </div>
    );
}
