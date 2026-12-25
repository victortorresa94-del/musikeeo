import { useEffect, useRef, useState } from 'react';
import { FlechaAbajo, Hecho } from './Iconos';
import { Rodillo } from './Rodillo';

/** Un hueco de una frase: se toca y se elige de una lista */
export function Elige({ nombre, opciones, puesta, alPoner, className = '', style }: { nombre: string; opciones: string[]; puesta: number; alPoner: (i: number) => void; className?: string; style?: React.CSSProperties }) {
    const [abierta, setAbierta] = useState(false);
    const caja = useRef<HTMLSpanElement>(null), lista = useRef<HTMLUListElement>(null), boton = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!abierta) return;
        lista.current?.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true });
        lista.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierta(false); };
        document.addEventListener('pointerdown', fuera);
        return () => document.removeEventListener('pointerdown', fuera);
    }, [abierta]);
    const cierra = () => { setAbierta(false); boton.current?.focus({ preventScroll: true }); };
    const teclas = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') { e.preventDefault(); return cierra(); }
        if (e.key === 'Tab') return setAbierta(false);
        const paso = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (!paso) return;
        e.preventDefault();
        const bs = [...lista.current!.querySelectorAll<HTMLElement>('[role=option]')];
        bs[(bs.indexOf(document.activeElement as HTMLElement) + paso + bs.length) % bs.length]?.focus();
    };
    return (
        <span ref={caja} className={`elige ${abierta ? 'abierta' : ''} ${className}`} style={style}>
            <button ref={boton} type="button" aria-haspopup="listbox" aria-expanded={abierta} aria-label={`${nombre}: ${opciones[puesta]}. Cambiar`} onClick={() => setAbierta(a => !a)} className="elige-hueco">
                <Rodillo texto={opciones[puesta]} />
                <FlechaAbajo className="elige-flecha" />
            </button>
            {abierta && (
                <ul ref={lista} role="listbox" aria-label={nombre} onKeyDown={teclas} className="elige-lista font-sans">
                    {opciones.map((o, i) => (
                        <li key={o} role="presentation">
                            <button type="button" role="option" aria-selected={i === puesta} onClick={() => { alPoner(i); cierra(); }}>{o}{i === puesta && <Hecho className="h-5 w-5" />}</button>
                        </li>
                    ))}
                </ul>
            )}
        </span>
    );
}
