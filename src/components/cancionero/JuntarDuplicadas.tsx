import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Check, Copy } from 'lucide-react';
import { BotonHoja, Hoja } from './Hoja';
import { Portada } from './Portada';
import { cn } from '../../lib/utils';
import { useCancionero } from '../../hooks/useCancionero';
import { cancioneroService } from '../../services/cancioneroService';
import { catalogoService } from '../../services/catalogoService';
import { crearCopia, descargarCopia } from '../../lib/biblioteca';
import { buscarDuplicadas, planJuntar } from '../../lib/duplicadas';
import type { Cancion } from '../../types/cancionero';

const contar = (n: number) => `${n} ${n === 1 ? 'canción' : 'canciones'}`;
const lineas = (c: Cancion) => c.texto.split('\n').filter(l => l.trim()).length;
const fecha = (iso: string) => { try { return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } };

// La entrada en «Tu cancionero» (⋯): solo sale si hay repetidas
export function BotonDuplicadas({ onAbrir }: { onAbrir: () => void }) {
    const { canciones, repertorios } = useCancionero();
    const n = useMemo(() => buscarDuplicadas(canciones, repertorios).length, [canciones, repertorios]);
    if (!n) return null;
    return (
        <button type="button" onClick={onAbrir} className="pulsable w-full h-12 px-4 rounded-2xl bg-fill text-[15px] font-semibold text-foreground flex items-center gap-2.5">
            <Copy className="h-[18px] w-[18px]" /> Canciones repetidas <span className="ml-auto text-muted-foreground">{n}</span>
        </button>
    );
}

// Cada canción repetida con sus copias: se ve cuál tiene más (letra, ficha, en qué repertorios
// está), se elige la que se queda y, al juntar, esa coge lo que le falte de las otras, los
// repertorios, listas y tareas pasan a ella y las otras se borran. Antes se descarga una copia
export function JuntarDuplicadas({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
    const { canciones, repertorios, listas, tareas, bolos } = useCancionero();
    // Se calcula al abrir y no se mueve mientras se mira (si no, al juntar cambiaría debajo del dedo)
    const [grupos, setGrupos] = useState(() => buscarDuplicadas(canciones, repertorios));
    const [quedan, setQuedan] = useState<Record<string, string>>({});
    const [saltar, setSaltar] = useState<Set<string>>(new Set());
    const [antes, setAntes] = useState(false);
    if (abierta !== antes) {
        setAntes(abierta);
        if (abierta) { setGrupos(buscarDuplicadas(canciones, repertorios)); setQuedan({}); setSaltar(new Set()); }
    }

    const dondeEsta = useMemo(() => {
        const m = new Map<string, string[]>();
        for (const r of repertorios) for (const id of new Set([...r.canciones, ...(r.extras ?? [])])) m.set(id, [...(m.get(id) ?? []), r.nombre]);
        return m;
    }, [repertorios]);

    const elegidos = grupos.filter(g => !saltar.has(g.clave));
    const aBorrar = elegidos.reduce((n, g) => n + g.canciones.length - 1, 0);

    const juntar = () => {
        const plan = planJuntar(elegidos.map(g => ({ canciones: g.canciones, queda: quedan[g.clave] })), { canciones, repertorios, listas, tareas });
        descargarCopia(crearCopia(canciones, repertorios, catalogoService.paraCopia(), bolos));
        const { borradas, deshacer } = cancioneroService.juntarDuplicadas(plan);
        toast.success(`${contar(borradas)} repetidas fuera. Tus repertorios siguen igual.`, { action: { label: 'Deshacer', onClick: deshacer }, duration: 12000 });
        onCerrar();
    };

    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} titulo="Canciones repetidas" alta
            derecha={<BotonHoja onClick={onCerrar}>Cerrar</BotonHoja>}
            pie={grupos.length > 0 && (
                <div className="px-4 pt-2 pb-[max(12px,env(safe-area-inset-bottom))]">
                    <button type="button" onClick={juntar} disabled={!aBorrar}
                        className="pulsable w-full h-[52px] rounded-[14px] bg-primary text-primary-foreground font-semibold text-[15px] disabled:opacity-40">
                        Juntar {elegidos.length} y borrar {contar(aBorrar)}
                    </button>
                </div>
            )}>
            <div className="px-4 pb-5 space-y-3">
                {!grupos.length ? (
                    <p className="text-[15px] text-muted-foreground py-6 text-center">No hay canciones repetidas.</p>
                ) : (
                    <p className="text-[14px] text-muted-foreground">
                        Toca la que se queda. Coge lo que le falte de las otras y ocupa su sitio en los repertorios. Antes se descarga una copia del cancionero.
                    </p>
                )}
                {grupos.map(g => {
                    const fuera = saltar.has(g.clave);
                    const queda = quedan[g.clave] ?? g.canciones[0].id;
                    return (
                        <div key={g.clave} className={cn('rounded-2xl bg-fill overflow-hidden', fuera && 'opacity-50')}>
                            <div className="flex items-center gap-2 px-4 pt-3 pb-1">
                                <p className="flex-1 min-w-0 truncate text-[15px] font-bold text-foreground">{g.canciones[0].titulo}</p>
                                <button type="button" onClick={() => setSaltar(s => { const n = new Set(s); if (n.has(g.clave)) n.delete(g.clave); else n.add(g.clave); return n; })}
                                    className="pulsable h-8 px-3 rounded-full bg-sheet text-[13px] font-semibold text-foreground">
                                    {fuera ? 'Juntar' : 'No son la misma'}
                                </button>
                            </div>
                            <div className="divide-y divide-hairline">
                                {g.canciones.map(c => {
                                    const esta = c.id === queda;
                                    const reps = dondeEsta.get(c.id) ?? [];
                                    const datos = [
                                        c.artista || 'Sin artista',
                                        lineas(c) ? `${lineas(c)} líneas` : 'sin letra',
                                        c.ficha?.tono && `Tono ${c.ficha.tono}`,
                                        c.version && `Versión ${c.version}`,
                                        `cambiada ${fecha(c.actualizadaEn)}`,
                                    ].filter(Boolean).join(' · ');
                                    return (
                                        <button key={c.id} type="button" disabled={fuera} onClick={() => setQuedan(q => ({ ...q, [g.clave]: c.id }))}
                                            className="w-full px-4 py-2.5 flex items-center gap-3 text-left active:bg-fill-strong">
                                            <Portada src={c.portada} titulo={c.titulo} />
                                            <span className="flex-1 min-w-0">
                                                <span className="block text-[13px] text-muted-foreground">{datos}</span>
                                                {reps.length > 0 && <span className="block text-[13px] text-foreground truncate">En {reps.join(', ')}</span>}
                                                <span className={cn('block text-[13px] font-semibold', esta ? 'text-foreground' : 'text-destructive')}>{esta ? 'Se queda' : 'Se borra'}</span>
                                            </span>
                                            <span className={cn('h-6 w-6 shrink-0 rounded-full flex items-center justify-center', esta ? 'bg-foreground text-background' : 'border border-hairline-strong')}>
                                                {esta && <Check className="h-4 w-4" />}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </Hoja>
    );
}
