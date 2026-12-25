import { useMemo, useState, type FormEvent } from 'react';
import { Check, Plus } from 'lucide-react';
import { useCancionero } from '../../hooks/useCancionero';
import type { Fecha } from '../../lib/misBolos';
import { ordenTareas, tareaEnContexto } from '../../lib/tareas';
import { cn } from '../../lib/utils';
import { Parte } from '../ficha/Marco';

/** Lo que queda por hacer para ese bolo. Son las mismas tareas del Cancionero */
export function PorHacer({ f }: { f: Fecha }) {
    const { tareas, canciones, repertorios, bolos, crearTarea, guardarTarea } = useCancionero(), [texto, setTexto] = useState('');
    const de = f.bolo ? `b:${f.bolo.id}` : `r:${f.set?.id}`;
    const suyas = useMemo(() => tareas.filter(t => tareaEnContexto(t, de, { canciones, repertorios, bolos })).sort(ordenTareas), [tareas, canciones, repertorios, bolos, de]);
    const quedan = suyas.filter(t => !t.hecha), hechas = suyas.filter(t => t.hecha);
    const apuntar = (e: FormEvent) => {
        e.preventDefault();
        if (!texto.trim()) return;
        crearTarea({ texto, ...(f.bolo ? { boloId: f.bolo.id, boloTitulo: f.bolo.titulo } : { repertorioId: f.set?.id, repertorioNombre: f.set?.nombre }) });
        setTexto('');
    };
    return (
        <Parte titulo="Por hacer" dato={hechas.length ? `${hechas.length} de ${suyas.length}` : undefined}>
            <ul className="mt-2 divide-y divide-hairline text-[17px] leading-snug">
                {[...quedan, ...hechas].slice(0, 12).map(t => (
                    <li key={t.id}>
                        <button type="button" role="checkbox" aria-checked={!!t.hecha} onClick={() => guardarTarea({ ...t, hecha: t.hecha ? undefined : new Date().toISOString() })} className="group flex min-h-[52px] w-full items-center gap-3.5 py-2.5 text-left">
                            <span aria-hidden className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors', t.hecha ? 'border-foreground bg-foreground text-background' : 'border-foreground/30 group-hover:border-foreground')}>{t.hecha && <Check className="h-[15px] w-[15px]" strokeWidth={3.2} />}</span>
                            <span className={t.hecha ? 'text-muted-foreground line-through decoration-1' : 'text-foreground'}>{t.texto}</span>
                        </button>
                    </li>
                ))}
            </ul>
            <form onSubmit={apuntar} className={cn('flex min-h-[56px] items-center gap-3.5', suyas.length > 0 && 'border-t border-hairline')}>
                <Plus aria-hidden className="h-6 w-6 shrink-0 text-muted-foreground" />
                <input value={texto} onChange={e => setTexto(e.target.value)} aria-label="Nueva tarea" placeholder="Llevar cables de repuesto" enterKeyHint="done" maxLength={200} className="h-12 min-w-0 flex-1 bg-transparent text-[17px] text-foreground placeholder:text-muted-foreground/80 focus:outline-none" />
                {texto.trim() && <button type="submit" className="pulsable h-10 shrink-0 rounded-full bg-foreground px-4 text-[15px] font-semibold text-background">Añadir</button>}
            </form>
        </Parte>
    );
}
