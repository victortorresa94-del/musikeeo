import { useEffect, useRef, useState } from 'react';
import { FlechaAbajo } from './Iconos';
import { PapelRasgado } from './Papel';
import { Rodillo } from './Rodillo';

/** Un hueco de la frase: una tira de papel que se toca y enseña las demás */
export function Tira({ nombre, opciones, puesta, alPoner, forma, className = '', style }: { nombre: string; opciones: string[]; puesta: number; alPoner: (i: number) => void; forma: number; className?: string; style?: React.CSSProperties }) {
    const [abierta, setAbierta] = useState(false);
    const caja = useRef<HTMLSpanElement>(null), lista = useRef<HTMLUListElement>(null), boton = useRef<HTMLButtonElement>(null);
    const texto = opciones[puesta];
    useEffect(() => {
        if (!abierta) return;
        lista.current?.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true });
        const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierta(false); };
        document.addEventListener('pointerdown', fuera);
        return () => document.removeEventListener('pointerdown', fuera);
    }, [abierta]);
    const cierra = () => { setAbierta(false); boton.current?.focus({ preventScroll: true }); };
    const teclas = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') { e.preventDefault(); return cierra(); }
        const paso = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (!paso) return;
        e.preventDefault();
        const bs = [...lista.current!.querySelectorAll<HTMLElement>('[role=option]')];
        bs[(bs.indexOf(document.activeElement as HTMLElement) + paso + bs.length) % bs.length]?.focus();
    };
    return (
        <span ref={caja} className={`relative inline-block align-middle ${abierta ? 'z-30' : 'z-10'} ${className}`} style={style}>
            <button ref={boton} type="button" aria-haspopup="listbox" aria-expanded={abierta} aria-label={`${nombre}: ${texto}. Cambiar`} onClick={() => setAbierta(a => !a)}
                className="tira relative isolate flex items-center gap-[0.16em] whitespace-nowrap px-[0.32em] pb-[0.22em] pt-[0.18em]">
                <PapelRasgado forma={forma} />
                <Rodillo texto={texto} />
                <FlechaAbajo className={`h-[0.42em] w-[0.42em] shrink-0 transition-transform duration-300 ${abierta ? 'rotate-180' : ''}`} />
            </button>
            {abierta && (
                <ul ref={lista} role="listbox" aria-label={nombre} onKeyDown={teclas} className="abanico absolute left-0 top-[calc(100%+4px)] z-30 w-max max-w-[86vw] text-left text-[clamp(24px,2.1vw,32px)] tracking-[-0.012em] text-tinta">
                    {opciones.map((o, i) => (
                        <li key={o} role="presentation" className="relative isolate" style={{ '--orden': i } as React.CSSProperties}>
                            <PapelRasgado forma={i + forma + 1} />
                            <button type="button" role="option" aria-selected={i === puesta} onClick={() => { alPoner(i); cierra(); }}
                                className="block w-full px-5 py-[0.32em] text-left max-md:py-[0.44em] leading-[1.15] focus-visible:outline-offset-[-6px] aria-selected:underline aria-selected:decoration-amarillo aria-selected:decoration-[5px] aria-selected:underline-offset-[6px]">{o}</button>
                        </li>
                    ))}
                </ul>
            )}
        </span>
    );
}
