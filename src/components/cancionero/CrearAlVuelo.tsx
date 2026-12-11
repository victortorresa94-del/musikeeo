import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { leerAcorde } from '../../lib/acordes';
import { useCancionero } from '../../hooks/useCancionero';
import type { Cancion } from '../../types/cancionero';
import { AcordesRapidos } from './AcordesRapidos';

// Crear una canción al vuelo desde «Añadir canciones» del repertorio (11-dic). Víctor: «no
// siempre debo poder elegir una, debería poder crear una nueva al momento para por ejemplo solo
// poner título y acordes». Título, tono si lo sabes y los acordes (a mano o por partes); se
// guarda en el cancionero y entra en el set o en extras sin salir de la pantalla
export function CrearAlVuelo({ tituloInicial, destino, onCreada, onCancelar }: {
    tituloInicial: string; destino: 'set' | 'extras'; onCreada: (c: Cancion) => void; onCancelar: () => void;
}) {
    const { nuevaCancion, guardar } = useCancionero();
    const [titulo, setTitulo] = useState(tituloInicial);
    const [tono, setTono] = useState('');
    const [texto, setTexto] = useState('');
    const refTitulo = useRef<HTMLInputElement>(null);
    const refAcordes = useRef<HTMLTextAreaElement>(null);
    // Con el título ya escrito (venía del buscador), directo a los acordes
    useEffect(() => { (tituloInicial ? refAcordes : refTitulo).current?.focus(); }, [tituloInicial]);

    // «am» → «Am», «f#m» → «F#m»; si no es un acorde, no se guarda como tono
    const tonoLimpio = tono.trim() ? tono.trim().charAt(0).toUpperCase() + tono.trim().slice(1) : '';
    const tonoMalo = !!tonoLimpio && !leerAcorde(tonoLimpio);
    const listo = !!titulo.trim() && !tonoMalo;

    const crear = () => {
        if (!listo) return;
        const c = nuevaCancion({ titulo: titulo.trim(), artista: '', texto: texto.replace(/\s+$/, '') });
        onCreada(guardar(tonoLimpio ? { ...c, ficha: { tono: tonoLimpio } } : c));
    };

    const campo = 'w-full rounded-xl bg-sheet px-3 text-[16px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/10';
    return (
        <section aria-label="Canción nueva" className="mb-3 rounded-[20px] bg-pastel-mantequilla p-3">
            <div className="flex items-center justify-between gap-2 px-1">
                <h3 className="font-heading text-[17px] font-bold text-foreground">Canción nueva</h3>
                <button type="button" onClick={onCancelar} aria-label="Cancelar" className="h-8 w-8 -mr-1 rounded-full flex items-center justify-center text-muted-foreground active:opacity-60">
                    <X className="h-5 w-5" />
                </button>
            </div>
            <div className="mt-2 flex gap-2">
                <input ref={refTitulo} value={titulo} onChange={e => setTitulo(e.target.value.slice(0, 120))} placeholder="Título" aria-label="Título"
                    enterKeyHint="next" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); refAcordes.current?.focus(); } }}
                    className={cn(campo, 'flex-1 min-w-0 h-11 font-semibold')} />
                <input value={tono} onChange={e => setTono(e.target.value.slice(0, 6))} placeholder="Tono" aria-label="Tono (opcional)"
                    autoCapitalize="characters" autoCorrect="off" spellCheck={false}
                    className={cn(campo, 'w-[76px] shrink-0 h-11 text-center font-mono', tonoMalo && 'ring-2 ring-destructive/60')} />
            </div>
            <textarea ref={refAcordes} value={texto} onChange={e => setTexto(e.target.value.slice(0, 20000))} rows={4}
                placeholder={'Acordes, como quieras:\nEstrofa: G - C - D\nEstribillo: Em - C - G - D'}
                aria-label="Acordes" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                className={cn(campo, 'mt-2 py-2.5 font-mono leading-snug resize-y')} />
            <AcordesRapidos texto={texto} onCambio={setTexto} />
            {tonoMalo && <p className="mt-1.5 px-1 text-[12.5px] text-destructive">«{tono.trim()}» no es un tono: prueba G, Am, F#m…</p>}
            <button type="button" onClick={crear} disabled={!listo}
                className="pulsable mt-3 w-full h-[52px] rounded-[14px] bg-primary text-primary-foreground text-[16px] font-bold disabled:opacity-40">
                Crear y añadir {destino === 'set' ? 'al set' : 'a extras'}
            </button>
            <p className="mt-1.5 px-1 text-[12.5px] text-muted-foreground">Se guarda en tu cancionero. La letra se la puedes pegar luego.</p>
        </section>
    );
}
