import { useState } from 'react';
import { toast } from 'sonner';
import { Scissors, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { cancioneroService } from '../../services/cancioneroService';
import { ponerBloque } from '../../lib/tablero';
import type { Cancion } from '../../types/cancionero';
import { bloqueDe, estiloBloque } from './estilo';
import { BotonHoja, Hoja } from './Hoja';

// «Dividir el reper en bloques o tandas» (11-dic). El bloque es el de siempre: «[Bloque]» en la
// primera línea de la canción (como llegan las fichas del setlist), así Tocar, el Cifrado, la vista
// Bloques y el enlace del grupo lo enseñan sin cambiar nada. Aquí se corta la lista en tandas:
// un corte encima de un tema empieza un bloque que dura hasta el siguiente corte

// Nombres que el lector toma por una parte de la canción (Intro, Estribillo…), no por un bloque
const NO_VALE = /^(intro|estrofa|verso|coro|estribillo|pre|puente|solo|final|outro|interludio|riff|letra|instrumental)\b/i;

// Dónde empieza cada bloque (índice del tema → nombre), leído de los temas
function cortesDe(temas: Cancion[]): Map<number, string> {
    const cortes = new Map<number, string>();
    temas.forEach((c, i) => {
        const b = bloqueDe(c);
        if (b && (i === 0 || b !== bloqueDe(temas[i - 1]))) cortes.set(i, b);
        // Un tema sin bloque detrás de uno con bloque: ahí acaba ese bloque
        if (!b && i > 0 && bloqueDe(temas[i - 1])) cortes.set(i, '');
    });
    return cortes;
}

export function DividirEnBloques({ abierta, onCerrar, temas }: { abierta: boolean; onCerrar: () => void; temas: Cancion[] }) {
    const [cortes, setCortes] = useState<Map<number, string>>(() => cortesDe(temas));
    // Cada vez que se abre, desde lo que hay ahora
    const [antesAbierta, setAntesAbierta] = useState(abierta);
    if (abierta !== antesAbierta) { setAntesAbierta(abierta); if (abierta) setCortes(cortesDe(temas)); }

    const cortar = (i: number) => setCortes(m => {
        const n = new Map(m);
        const hay = [...n.values()].filter(Boolean).length;
        n.set(i, `Tanda ${hay + 1}`);
        // Si no había ningún bloque, lo de encima del corte pasa a ser la primera tanda
        if (i > 0 && !hay && !n.has(0)) { n.set(0, 'Tanda 1'); n.set(i, 'Tanda 2'); }
        return n;
    });
    const renombrar = (i: number, nombre: string) => setCortes(m => new Map(m).set(i, nombre));
    const quitar = (i: number) => setCortes(m => { const n = new Map(m); n.delete(i); return n; });

    const guardar = () => {
        const malos = [...cortes.values()].filter(v => v.trim() && NO_VALE.test(v.trim()));
        if (malos.length) { toast.error(`«${malos[0].trim()}» parece una parte de la canción. Ponle otro nombre al bloque.`); return; }
        // El bloque de cada tema: el del último corte por encima
        let actual = '';
        const cambiadas: Cancion[] = [];
        const antes: Cancion[] = [];
        temas.forEach((c, i) => {
            if (cortes.has(i)) actual = cortes.get(i)!.trim().slice(0, 60);
            if ((bloqueDe(c) ?? '') === actual) return;
            antes.push(c);
            cambiadas.push({ ...c, texto: ponerBloque(c.texto, actual) });
        });
        onCerrar();
        if (!cambiadas.length) return;
        cancioneroService.guardarVarias(cambiadas);
        const n = [...cortes.values()].filter(v => v.trim()).length;
        toast.success(n ? `Repertorio en ${n} ${n === 1 ? 'bloque' : 'bloques'}` : 'Sin bloques',
            { action: { label: 'Deshacer', onClick: () => cancioneroService.guardarVarias(antes) } });
    };

    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} alta titulo="Dividir en bloques"
            izquierda={<BotonHoja onClick={onCerrar}>Cancelar</BotonHoja>}
            derecha={<BotonHoja fuerte onClick={guardar}>Guardar</BotonHoja>}>
            <div className="px-4 pb-6">
                <p className="mb-3 text-[14px] text-muted-foreground">Toca la tijera entre dos canciones para empezar ahí un bloque o una tanda. El nombre se cambia tocándolo.</p>
                {temas.map((c, i) => {
                    const corte = cortes.get(i);
                    const nombrado = corte !== undefined && corte !== '';
                    const estilo = nombrado ? estiloBloque(corte) : null;
                    return (
                        <div key={c.id}>
                            {nombrado ? (
                                <div className={cn('mt-4 mb-1 h-12 pl-4 pr-1 rounded-[14px] flex items-center gap-2', estilo?.pastel.fondo ?? 'bg-fill')}>
                                    <input value={corte} onChange={e => renombrar(i, e.target.value)} maxLength={60} aria-label="Nombre del bloque"
                                        placeholder="Nombre del bloque" className="flex-1 min-w-0 bg-transparent text-[16px] font-bold text-foreground focus:outline-none" />
                                    <button onClick={() => quitar(i)} aria-label={`Quitar el bloque ${corte}`}
                                        className="h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-foreground active:bg-fill-strong">
                                        <X className="h-[18px] w-[18px]" />
                                    </button>
                                </div>
                            ) : (
                                <button onClick={() => cortar(i)} aria-label={`Empezar un bloque en ${c.titulo}`}
                                    className="group w-full h-8 flex items-center gap-2 text-muted-foreground active:text-foreground">
                                    <span className="flex-1 border-t border-dashed border-hairline-strong" />
                                    <Scissors className="h-4 w-4" />
                                    <span className="text-[12.5px] font-semibold">{i === 0 ? 'Bloque aquí' : 'Cortar aquí'}</span>
                                    <span className="flex-1 border-t border-dashed border-hairline-strong" />
                                </button>
                            )}
                            <div className="h-11 px-1 flex items-center gap-3 border-b border-hairline">
                                <span className="w-6 shrink-0 text-right text-[13px] font-semibold text-muted-foreground tabular-nums">{i + 1}</span>
                                <span className="flex-1 min-w-0 truncate text-[15px] text-foreground">{c.titulo}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </Hoja>
    );
}
