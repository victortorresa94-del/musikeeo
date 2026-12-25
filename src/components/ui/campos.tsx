import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Plus } from 'lucide-react';
import { rodeada } from '../../lib/miFicha';
import { mayuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { ENTRADA, FOCO } from './estilos';

// Lo que se rellena, igual en toda la app: entrar, publicar, tu ficha y los ajustes.

/** Un campo con su nombre encima. `al`: lo que va dentro, a la derecha («Ver» la contraseña) */
export function Campo({ que, nota, al, children, className }: { que: string; nota?: ReactNode; al?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <div className={cn('relative', className)}>
            <label className="block"><span className="mb-2 block text-[16px] font-semibold text-foreground">{que}</span>{children}</label>
            {al && <span className="absolute right-1.5 top-[33px] flex h-[54px] items-center">{al}</span>}
            {nota && <p className="mt-2 text-[15px] leading-snug text-muted-foreground">{nota}</p>}
        </div>
    );
}
/** Para contar algo en varias líneas: crece con lo que se escribe */
export function Texto({ valor, ejemplo, max = 1200, filas = 4, alEscribir }: { valor: string; ejemplo?: string; max?: number; filas?: number; alEscribir: (t: string) => void }) {
    const campo = useRef<HTMLTextAreaElement>(null);
    useLayoutEffect(() => { const c = campo.current; if (c) { c.style.height = 'auto'; c.style.height = `${c.scrollHeight}px`; } }, [valor]);
    return <textarea ref={campo} value={valor} onChange={e => alEscribir(e.target.value.slice(0, max))} rows={filas} placeholder={ejemplo} className={cn(ENTRADA, 'block h-auto resize-none overflow-hidden py-3.5 leading-[1.45]')} />;
}
/** Varias opciones con su nombre encima: no es un `label`, que dentro hay botones */
export const Bloque = ({ que, nota, children, className }: { que: string; nota?: ReactNode; children: ReactNode; className?: string }) => (
    <div role="group" aria-label={que} className={className}>
        <p className="mb-2 text-[16px] font-semibold text-foreground">{que}{nota && <span className="font-medium text-muted-foreground"> {nota}</span>}</p>
        {children}
    </div>
);

/** Una casilla que se marca, con lo que se acepta al lado */
export const Casilla = ({ puesta, alCambiar, children, className }: { puesta: boolean; alCambiar: (si: boolean) => void; children: ReactNode; className?: string }) => (
    <label className={cn('relative grid cursor-pointer grid-cols-[28px_minmax(0,1fr)] gap-3 text-[15px] leading-[1.42] text-muted-foreground', className)}>
        <input type="checkbox" checked={puesta} onChange={e => alCambiar(e.target.checked)} className="peer absolute h-7 w-7 cursor-pointer opacity-0" />
        <span aria-hidden className={cn('flex h-7 w-7 items-center justify-center rounded-[9px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground', puesta ? 'bg-foreground text-background' : 'border-2 border-foreground/30')}>
            {puesta && <Check className="h-[18px] w-[18px]" strokeWidth={3.2} />}
        </span>
        <span className="min-w-0 self-center">{children}</span>
    </label>
);

/** Encendido o apagado */
export const Interruptor = ({ puesto, etiqueta, ocupado, onClick }: { puesto: boolean; etiqueta: string; ocupado?: boolean; onClick: () => void }) => (
    <button type="button" role="switch" aria-checked={puesto} aria-label={etiqueta} disabled={ocupado} onClick={onClick}
        className={cn('relative h-8 w-[52px] shrink-0 rounded-full transition-colors before:absolute before:-inset-2 disabled:opacity-50', FOCO, puesto ? 'bg-foreground' : 'bg-fill-strong')}>
        <span aria-hidden className={cn('absolute left-[3px] top-[3px] h-[26px] w-[26px] rounded-full bg-background shadow-e1 transition-transform duration-200', puesto && 'translate-x-5')} />
    </button>
);

/** Una de varias, con su explicación debajo: el círculo se rellena */
export const Radio = ({ puesta, titulo, nota, onClick }: { puesta: boolean; titulo: string; nota?: string; onClick: () => void }) => (
    <button type="button" role="radio" aria-checked={puesta} onClick={onClick} className={cn('flex w-full items-center gap-4 rounded-[18px] bg-fill px-4 py-3.5 text-left', FOCO, puesta && 'ring-2 ring-inset ring-foreground')}>
        <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-semibold leading-snug text-foreground">{titulo}</span>
            {nota && <span className="mt-0.5 block text-[15px] leading-snug text-muted-foreground">{nota}</span>}
        </span>
        <span aria-hidden className={cn('h-6 w-6 shrink-0 rounded-full', puesta ? 'border-[7px] border-foreground' : 'border-2 border-foreground/30')} />
    </button>
);

/** Una palabra que se elige de un toque. La elegida, en negro */
export const Eleccion = ({ puesta, onClick, children, className }: { puesta: boolean; onClick: () => void; children: ReactNode; className?: string }) => (
    <button type="button" aria-pressed={puesta} onClick={onClick} className={cn('pulsable inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-[18px] text-[16px] font-semibold', FOCO, puesta ? 'bg-foreground text-background' : 'bg-fill text-foreground', className)}>{children}</button>
);
/** Varias palabras para elegir y, con `otra`, una que se escribe */
export function Elecciones({ opciones, puestas, otra, ejemplo, alTocar, className }: { opciones: { dice: string; guarda: string }[]; puestas: string[]; otra?: string; ejemplo?: string; alTocar: (guarda: string) => void; className?: string }) {
    const [escribe, setEscribe] = useState<string | null>(null);
    const pon = () => { const t = (escribe ?? '').trim(); setEscribe(null); if (t && !rodeada(puestas, t)) alTocar(t); };
    return (
        <div className={cn('flex flex-wrap gap-2', className)}>
            {opciones.map(p => <Eleccion key={p.guarda} puesta={rodeada(puestas, p.guarda)} onClick={() => alTocar(p.guarda)}>{mayuscula(p.dice.replace(/^(un|una) /, ''))}</Eleccion>)}
            {otra && (escribe === null
                ? <Eleccion puesta={false} onClick={() => setEscribe('')}><Plus className="-ml-1 h-[18px] w-[18px]" strokeWidth={2.4} />{mayuscula(otra)}</Eleccion>
                : <input autoFocus aria-label={mayuscula(otra)} value={escribe} onChange={e => setEscribe(e.target.value.slice(0, 28))} onBlur={pon} enterKeyHint="done" placeholder={ejemplo}
                    onKeyDown={e => { if (e.key === 'Escape') setEscribe(null); if (e.key === 'Enter') { e.preventDefault(); pon(); } }}
                    className="h-11 w-[170px] rounded-full bg-fill px-[18px] text-[16px] font-semibold text-foreground placeholder:font-medium placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground" />)}
        </div>
    );
}
