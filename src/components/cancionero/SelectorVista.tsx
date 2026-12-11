import type { ReactNode } from 'react';
import { Columns3, FileText, List, Music2, Table2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export type Vista = 'lista' | 'cifrado' | 'detalle' | 'bloques' | 'tabla';

const OPCIONES: Record<Vista, { nombre: string; icono: ReactNode }> = {
    lista: { nombre: 'Lista', icono: <List className="h-4 w-4" /> },
    cifrado: { nombre: 'Cifrado', icono: <Music2 className="h-4 w-4" /> },
    detalle: { nombre: 'Detalle', icono: <FileText className="h-4 w-4" /> },
    bloques: { nombre: 'Bloques', icono: <Columns3 className="h-4 w-4" /> },
    tabla: { nombre: 'Tabla', icono: <Table2 className="h-4 w-4" /> },
};

// Cómo ver las canciones: la lista (para ordenar), el cifrado rápido (cada parte con sus acordes),
// el detalle (la canción entera, con letra) o en bloques
// compacto: en el móvil, solo el icono de las que no están elegidas (así caben las cinco sin cortarse)
export function SelectorVista({ valor, onCambio, opciones = ['lista', 'cifrado', 'bloques', 'tabla'], className, compacto, nombres }: {
    valor: Vista; onCambio: (v: Vista) => void; opciones?: Vista[]; className?: string; compacto?: boolean;
    // Otro nombre para alguna (el enlace de los músicos: «Cifrado completo» y «Normal»)
    nombres?: Partial<Record<Vista, string>>;
}) {
    return (
        <div role="radiogroup" aria-label="Vista" className={cn('inline-flex max-w-full overflow-x-auto hide-scrollbar p-1 rounded-full bg-fill gap-0.5', className)}>
            {opciones.map(v => (
                <button key={v} role="radio" aria-checked={valor === v} onClick={() => onCambio(v)} aria-label={nombres?.[v] ?? OPCIONES[v].nombre} title={nombres?.[v] ?? OPCIONES[v].nombre}
                    className={cn('h-8 px-2.5 shrink-0 rounded-full text-[13.5px] font-semibold flex items-center gap-1.5',
                        valor === v ? 'bg-foreground text-background' : 'text-foreground')}>
                    {OPCIONES[v].icono}<span className={cn(compacto && valor !== v && 'hidden sm:inline')}>{nombres?.[v] ?? OPCIONES[v].nombre}</span>
                </button>
            ))}
        </div>
    );
}
