import { useEffect, useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { useDesplegable } from '../../hooks/useDesplegable';
import { useMedia } from '../../hooks/useMedia';
import { cn } from '../../lib/utils';
import { BotonHoja, Hoja } from '../cancionero/Hoja';

/** Algo que se elige (qué, cuándo, dónde, el precio…): en el ordenador se abre bajo su botón y en el móvil sube una hoja */
export function Elige({ titulo, ancho = 'w-[380px]', alLado, className, boton, children }: {
    titulo: string;
    /** El del panel, en el ordenador */
    ancho?: string;
    /** Que se abra hacia la izquierda, si el botón está a la derecha */
    alLado?: boolean; className?: string;
    boton: (b: { id: string; abierto: boolean; onClick: () => void }) => ReactNode;
    children: (cerrar: () => void) => ReactNode;
}) {
    const { abierto, cerrar, alternar, caja } = useDesplegable();
    const grande = useMedia('(min-width: 768px)'), panel = useRef<HTMLDivElement>(null), id = useId();
    useEffect(() => {
        if (!abierto || !grande) return;
        const p = panel.current;
        (p?.querySelector<HTMLElement>('input[data-primero]') ?? p?.querySelector<HTMLElement>('[aria-selected=true]') ?? p?.querySelector<HTMLElement>('[role=option]'))?.focus({ preventScroll: true });
    }, [abierto, grande]);
    // Que se vea entero: si se sale por un lado, se corre
    useLayoutEffect(() => {
        const p = panel.current;
        if (!abierto || !grande || !p) return;
        const r = p.getBoundingClientRect(), sobra = r.right - (document.documentElement.clientWidth - 20);
        if (sobra > 0) p.style.marginLeft = `${-sobra}px`; else if (r.left < 20) p.style.marginRight = `${r.left - 20}px`;
    }, [abierto, grande]);
    // Al elegir, el foco vuelve a su botón
    const elegido = () => { cerrar(); requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true })); };
    return (
        <div ref={caja} className={cn('relative', abierto && 'z-30', className)}>
            {boton({ id, abierto, onClick: alternar })}
            {abierto && grande && (
                <div ref={panel} role="dialog" aria-label={titulo} onKeyDown={flechas}
                    className={cn('absolute top-[calc(100%+12px)] z-30 max-h-[min(640px,calc(100vh-200px))] overflow-y-auto overscroll-contain rounded-[26px] bg-sheet p-4 text-left shadow-e3 ring-1 ring-hairline', alLado ? 'right-0' : 'left-0', ancho)}>
                    {children(elegido)}
                </div>
            )}
            {!grande && <Hoja abierta={abierto} onCerrar={cerrar} titulo={titulo} derecha={<BotonHoja fuerte onClick={cerrar}>Listo</BotonHoja>}><div className="px-4 pb-6 pt-1">{children(cerrar)}</div></Hoja>}
        </div>
    );
}

/** Las flechas van de una opción a otra: a los lados, la siguiente; arriba y abajo, la de esa columna */
function flechas(e: KeyboardEvent<HTMLElement>) {
    const lado = { ArrowRight: 1, ArrowLeft: -1 }[e.key], alto = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if ((!lado && !alto) || (lado && (e.target as HTMLElement).tagName === 'INPUT')) return;
    const todas = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=option]')], aqui = todas.indexOf(document.activeElement as HTMLElement);
    if (!todas.length) return;
    e.preventDefault();
    if (aqui < 0) { todas[0].focus(); return; }
    if (lado) { todas[(aqui + lado + todas.length) % todas.length].focus(); return; }
    const r = todas[aqui].getBoundingClientRect();
    todas.map(o => ({ o, q: o.getBoundingClientRect() })).filter(({ q }) => alto! > 0 ? q.top > r.top + 4 : q.top < r.top - 4)
        .sort((a, b) => (Math.abs(a.q.top - r.top) + Math.abs(a.q.left - r.left) * 2) - (Math.abs(b.q.top - r.top) + Math.abs(b.q.left - r.left) * 2))[0]?.o.focus();
}
