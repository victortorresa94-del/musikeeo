import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';
import { precioBolo } from '../bolos/tablon';
import type { Paquete } from '../ficha-artista/datos';
import { Icono } from '../layout/iconos';
import { FONDOS_CARTA, objetoDePlato } from './carta';

/** Lo que ofrece y a cuánto, como la carta de un restaurante: se toca lo que se quiere y se pide */
export function Carta({ platos, elegido, dibujo, alElegir }: { platos: Paquete[]; elegido?: string; /** El objeto de lo que no se reconoce */ dibujo?: string; /** Sin esto, solo se lee */ alElegir?: (p: Paquete) => void }) {
    return (
        <ul className="mt-2 divide-y divide-hairline">
            {platos.map((p, i) => {
                const va = elegido === p.id, notas = [[p.descripcion.replace(/[.\s]+$/, ''), /\d\s*(h|min)|minuto|hora/i.test(p.descripcion) ? '' : p.duracion].filter(Boolean).join(' · '), p.incluye.length ? `Incluye ${p.incluye.map(x => x.charAt(0).toLowerCase() + x.slice(1)).join(', ')}` : ''].filter(Boolean);
                const dentro = (
                    <>
                        <span className={cn('relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-[18px] md:h-[92px] md:w-[92px]', FONDOS_CARTA[i % FONDOS_CARTA.length])}><img src={objetoDePlato(p.nombre, dibujo)} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 m-auto h-[82%] w-[82%] object-contain" /></span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-[17px] font-bold leading-snug tracking-[-0.015em] text-foreground md:text-[18px]">{p.nombre}</span>
                            {notas.map(n => <span key={n} className="mt-0.5 line-clamp-2 text-[15px] leading-snug text-muted-foreground">{n}</span>)}
                            <span className="mt-1 block text-[16px] font-bold text-foreground md:text-[17px]">{p.precio ? precioBolo(p.precio) : 'A hablar'}</span>
                        </span>
                        {alElegir && <span aria-hidden className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors', va ? 'bg-primary text-primary-foreground' : 'bg-fill-strong text-foreground')}>{va ? <Check className="h-[22px] w-[22px]" strokeWidth={3} /> : <Icono n="mas" className="h-[22px] w-[22px]" />}</span>}
                    </>
                );
                const fila = 'flex w-full items-center gap-4 py-4 text-left';
                return <li key={p.id}>{alElegir ? <button type="button" aria-pressed={va} onClick={() => alElegir(p)} className={cn(fila, 'active:opacity-80')}>{dentro}</button> : <div className={fila}>{dentro}</div>}</li>;
            })}
        </ul>
    );
}
