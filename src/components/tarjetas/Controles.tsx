import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AMARILLO, CAMPO, FOCO, SECCION } from '../ui/estilos';
import { Icono } from '../layout/iconos';

// Lo que se toca para ordenar una lista, igual en todas las pantallas

/** Dos, tres o cuatro sitios hermanos en una pastilla: Comprar · Alquilar · Bolos · Se busca */
export function Segmentos({ opciones, etiqueta, className }: { etiqueta: string; opciones: { a: string; nombre: string; puesta: boolean; /** Lo que hay sin ver */ nuevos?: number; className?: string }[]; className?: string }) {
    return (
        <nav aria-label={etiqueta} className={cn('flex rounded-full bg-fill p-1', className)}>
            {opciones.map(o => (
                <Link key={o.a} to={o.a} replace aria-current={o.puesta ? 'page' : undefined}
                    className={cn('flex h-10 flex-1 items-center justify-center whitespace-nowrap rounded-full px-1 text-[15px] font-semibold md:flex-none md:px-6 md:text-[16px]', o.puesta ? 'bg-foreground text-background' : 'text-foreground', o.className)}>
                    {o.nombre}{!!o.nuevos && <span className="ml-2 min-w-[20px] rounded-full bg-destructive px-1.5 text-center text-[12px] font-bold leading-[20px] text-destructive-foreground">{o.nuevos > 9 ? '9+' : o.nuevos}<span className="sr-only"> sin ver</span></span>}
                </Link>
            ))}
        </nav>
    );
}

const PASTILLA = 'pulsable flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[15px] font-semibold';
export const Pastilla = ({ puesta, onClick, children, ...resto }: { puesta?: boolean; onClick: () => void; children: ReactNode; id?: string; 'aria-label'?: string; 'aria-expanded'?: boolean; 'aria-haspopup'?: 'dialog' }) => (
    <button type="button" aria-pressed={resto['aria-haspopup'] ? undefined : !!puesta} onClick={onClick} {...resto} className={cn(PASTILLA, FOCO, puesta ? 'bg-foreground text-background' : 'bg-fill text-foreground')}>{children}</button>
);
/** La fila de pastillas: en el móvil se desliza de borde a borde */
export const FilaPastillas = ({ children, className, etiqueta }: { children: ReactNode; className?: string; etiqueta?: string }) => <div role="group" aria-label={etiqueta} className={cn('-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 hide-scrollbar md:mx-0 md:flex-wrap md:overflow-visible md:px-0', className)}>{children}</div>;

/** El campo de buscar dentro de una pantalla. Se busca al parar de escribir */
export function CampoBuscar({ valor, pista, alBuscar, className }: { valor: string; pista: string; alBuscar: (q: string) => void; className?: string }) {
    const [t, setT] = useState(valor), [de, setDe] = useState(valor), espera = useRef(0), campo = useRef<HTMLInputElement>(null);
    // Si lo buscado cambia desde fuera (un enlace, «atrás»), el campo lo sigue
    if (de !== valor) { setDe(valor); setT(valor); }
    useEffect(() => () => window.clearTimeout(espera.current), []);
    const pone = (x: string, ya?: boolean) => { setT(x); window.clearTimeout(espera.current); if (ya) alBuscar(x.trim()); else espera.current = window.setTimeout(() => alBuscar(x.trim()), 280); };
    const enviar = (e: FormEvent) => { e.preventDefault(); pone(t, true); campo.current?.blur(); };
    return (
        <form role="search" onSubmit={enviar} className={cn('relative', className)}>
            <Icono n="buscar" className="pointer-events-none absolute left-4 top-1/2 h-[22px] w-[22px] -translate-y-1/2 text-muted-foreground" />
            <input ref={campo} type="text" inputMode="search" enterKeyHint="search" value={t} onChange={e => pone(e.target.value)} placeholder={pista} aria-label={pista} autoComplete="off" autoCorrect="off" spellCheck={false} className={cn(CAMPO, t && 'pr-12')} />
            {t && <button type="button" onClick={() => { pone('', true); campo.current?.focus(); }} aria-label="Borrar" className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"><X className="h-[18px] w-[18px]" /></button>}
        </form>
    );
}

/** Cuando no hay nada: qué pasa y qué se puede hacer */
export function Vacio({ objeto, titulo, children, a, boton, onClick, className }: { objeto: string; titulo: string; children?: ReactNode; a?: string; boton?: string; onClick?: () => void; className?: string }) {
    return (
        <div className={cn('mx-auto flex max-w-[26rem] flex-col items-center px-4 py-10 text-center md:py-16', className)}>
            <img src={objeto} alt="" decoding="async" className="h-32 w-32 object-contain md:h-40 md:w-40" />
            <h2 className={cn(SECCION, 'mt-4')}>{titulo}</h2>
            {children && <p className="mt-2 text-[16px] leading-snug text-muted-foreground md:text-[17px]">{children}</p>}
            {boton && (a ? <Link to={a} className={cn(AMARILLO, 'mt-6')}>{boton}</Link> : <button type="button" onClick={onClick} className={cn(AMARILLO, 'mt-6')}>{boton}</button>)}
        </div>
    );
}
