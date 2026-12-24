import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { proximosFindes, type Finde } from '../../lib/tablonBolos';
import type { Cita } from '../../lib/portada';
import { escenaDeBolo, OBJETO_3D } from '../../config/objetos3d';
import type { Event } from '../../types';
import { ciudadCorta, horaDe, fechaDe, precioBolo } from './tablon';

// Los próximos findes, cada uno en su columna: los bolos que hay, los días que ya tocas (del
// Cancionero) y los que tienes libres. Nochevieja y las noches señaladas llevan la suya.

function BaldosaBolo({ e, a }: { e: Event; a: { pathname: string; search: string } }) {
    const { objeto, fondo } = escenaDeBolo(e);
    return (
        <Link to={a} className={cn('pulsable group relative flex-1 min-h-[214px] max-h-[440px] flex flex-col rounded-[20px] overflow-hidden p-4', fondo)}>
            <span className="relative flex-1 min-h-0">
                <img src={objeto} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-105 drop-shadow-[0_8px_10px_rgba(0,0,0,0.16)]" />
            </span>
            <span className="mt-3 text-[16px] font-bold leading-tight text-foreground line-clamp-2">{e.title}</span>
            <span className="mt-1 truncate text-[14px] text-foreground/70">{[ciudadCorta(e.location), horaDe(fechaDe(e.date))].filter(Boolean).join(' · ')}</span>
            <span className="mt-0.5 text-[16px] font-bold text-foreground">{precioBolo(e.price)}</span>
        </Link>
    );
}

function Ocupado({ cita }: { cita: Cita }) {
    return (
        <Link to={cita.a} className="pulsable relative flex-1 min-h-[180px] max-h-[440px] flex flex-col rounded-[20px] overflow-hidden bg-foreground text-background p-4">
            <span className="relative flex-1 min-h-0"><img src={OBJETO_3D.escenario} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain grayscale" /></span>
            <span className="mt-3 text-[16px] font-bold leading-tight">Tocas</span>
            <span className="mt-1 text-[14px] leading-snug opacity-75 line-clamp-2">{cita.titulo}{cita.hora && `, ${cita.hora}`}</span>
        </Link>
    );
}

export function Findes({ hoy, bolos, citas, conAgenda, search, onLista }: {
    hoy: Date; bolos: Event[]; citas: Cita[];
    conAgenda: boolean;         // lleva sus bolos en el Cancionero: entonces «Libre» quiere decir algo
    search: string; onLista: () => void;
}) {
    const carril = useRef<HTMLDivElement>(null);
    const columnas = useMemo(() => proximosFindes(hoy, 9).map((f: Finde) => ({
        ...f,
        abiertos: bolos.filter(b => f.dias.includes(b.date.slice(0, 10))),
        tuyos: citas.filter(c => c.tipo !== 'tarea' && f.dias.includes(c.fecha)),
    })), [hoy, bolos, citas]);
    const dentro = new Set(columnas.flatMap(c => c.abiertos.map(b => b.id)));
    const fuera = bolos.filter(b => !dentro.has(b.id)).length;
    const mover = (sentido: 1 | -1) => { const c = carril.current; c?.scrollBy({ left: sentido * c.clientWidth * 0.8, behavior: 'smooth' }); };

    return (
        <div className="mx-auto max-w-[1440px] md:px-5 lg:px-8">
            <div ref={carril} className="flex overflow-x-auto snap-x snap-mandatory md:snap-proximity hide-scrollbar scroll-px-4 md:scroll-px-0">
                {columnas.map((c, i) => (
                    <motion.section key={c.clave} aria-label={c.senalado ?? `El finde del ${c.dia} de ${c.mes}`}
                        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: Math.min(i, 5) * 0.05, ease: [0.16, 1, 0.3, 1] }}
                        className={cn('snap-start shrink-0 w-[74vw] max-w-[300px] md:w-[252px] md:max-w-none lg:w-1/4 xl:w-1/5 flex flex-col px-3 md:px-4 pt-5 pb-6 border-hairline first:pl-4 md:first:pl-0', i > 0 && 'md:border-l')}>
                        <h2 className="flex items-baseline gap-2">
                            <span className={cn('text-[54px] font-bold leading-[0.9] tracking-tighter tabular-nums', i === 0 || c.senalado ? 'text-foreground' : 'text-foreground/35')}>{c.dia}</span>
                            <span className="text-[17px] font-semibold text-muted-foreground">{c.senalado ? `${c.mes}, ${c.senalado}` : c.mes}</span>
                        </h2>
                        <div className="mt-4 flex-1 flex flex-col gap-3 md:min-h-[440px]">
                            {c.tuyos.map(t => <Ocupado key={t.clave} cita={t} />)}
                            {c.abiertos.map(e => <BaldosaBolo key={e.id} e={e} a={{ pathname: `/eventos/${e.id}`, search }} />)}
                            {c.tuyos.length + c.abiertos.length === 0 && (
                                <div className="flex-1 min-h-[180px] max-h-[440px] rounded-[20px] border-2 border-dashed border-hairline-strong flex flex-col items-center justify-center gap-1 text-center px-4">
                                    <span className="text-[16px] font-semibold text-muted-foreground">{conAgenda ? 'Libre' : 'Sin bolos aún'}</span>
                                    {!conAgenda && <Link to="/publicar" className="text-[14px] font-medium text-foreground underline underline-offset-2">Publicar uno</Link>}
                                </div>
                            )}
                        </div>
                    </motion.section>
                ))}
            </div>
            <div className="px-4 md:px-0 pb-6 flex items-center justify-between gap-4">
                {fuera > 0 ? (
                    <button type="button" onClick={onLista} className="h-11 text-left text-[15px] text-muted-foreground hover:text-foreground">
                        {fuera === 1 ? 'Hay 1 bolo más entre semana o más adelante' : `Hay ${fuera} bolos más entre semana o más adelante`}. <span className="font-semibold text-foreground underline underline-offset-2">Verlos en la lista</span>
                    </button>
                ) : <span />}
                <span className="hidden md:flex gap-2">
                    <button type="button" onClick={() => mover(-1)} aria-label="Findes anteriores" className="pulsable h-10 w-10 rounded-full bg-fill text-foreground flex items-center justify-center"><ChevronLeft className="h-5 w-5" /></button>
                    <button type="button" onClick={() => mover(1)} aria-label="Findes siguientes" className="pulsable h-10 w-10 rounded-full bg-fill text-foreground flex items-center justify-center"><ChevronRight className="h-5 w-5" /></button>
                </span>
            </div>
        </div>
    );
}
