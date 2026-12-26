import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '../../lib/utils';

// Lo que se dice y donde se escribe, igual al hablar con alguien que con Rodrigo.

/** Un mensaje: lo tuyo en negro, a la derecha; lo suyo en gris */
export const Globo = ({ mio, punta, nuevo, children, className }: { mio?: boolean; /** El último de los seguidos: con su pico */ punta?: boolean; /** Acaba de llegar */ nuevo?: boolean; children: ReactNode; className?: string }) => (
    <div className={cn('w-fit max-w-[min(84%,540px)] whitespace-pre-wrap rounded-[22px] px-4 py-[11px] text-[17px] leading-[1.38] [overflow-wrap:anywhere] [&_a]:underline [&_a]:underline-offset-[3px]',
        mio ? 'ml-auto bg-foreground text-background' : 'bg-fill text-foreground', punta && (mio ? 'rounded-br-[7px]' : 'rounded-bl-[7px]'), nuevo && 'llega', className)}>{children}</div>
);

/** Donde se escribe: crece con el texto, Intro envía y Mayúsculas + Intro baja de línea */
export function Redactar({ texto, pista, etiqueta, max = 4000, puede, izquierda, encima, campo, alEscribir, alEnviar }: {
    texto: string; pista: string; etiqueta: string; max?: number; /** Hay algo que enviar */ puede: boolean; izquierda?: ReactNode; encima?: ReactNode;
    campo?: React.RefObject<HTMLTextAreaElement | null>; alEscribir: (t: string) => void; alEnviar: () => void;
}) {
    const suyo = useRef<HTMLTextAreaElement>(null), ref = campo ?? suyo;
    useEffect(() => { const t = ref.current; if (t) { t.style.height = '46px'; t.style.height = `${Math.min(148, Math.max(46, t.scrollHeight))}px`; } }, [texto, ref]);
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (puede) alEnviar(); } };
    return (
        <form onSubmit={e => { e.preventDefault(); if (puede) alEnviar(); }} className="flex items-end gap-1 rounded-[27px] bg-fill p-1 ring-inset focus-within:ring-2 focus-within:ring-foreground">
            {izquierda}
            <div className={cn('min-w-0 flex-1', !izquierda && 'pl-3')}>
                {encima}
                <textarea ref={ref} rows={1} value={texto} maxLength={max} onChange={e => alEscribir(e.target.value)} onKeyDown={tecla} enterKeyHint="send" placeholder={pista} aria-label={etiqueta}
                    className="block h-[46px] max-h-[148px] w-full resize-none bg-transparent px-2 py-[11px] !text-[17px] leading-6 text-foreground placeholder:truncate placeholder:text-muted-foreground focus:outline-none" />
            </div>
            <button type="submit" disabled={!puede} aria-label="Enviar" className="pulsable flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:bg-transparent disabled:text-foreground disabled:opacity-35"><ArrowUp className="h-6 w-6" strokeWidth={2.4} /></button>
        </form>
    );
}

/** Frases hechas, para no empezar de cero: en el móvil se deslizan */
export const Frases = ({ frases, etiqueta, alElegir, className }: { frases: string[]; etiqueta: string; alElegir: (f: string) => void; className?: string }) => (
    <div role="group" aria-label={etiqueta} className={cn('-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 hide-scrollbar md:mx-0 md:flex-wrap md:px-0', className)}>
        {frases.map(f => <button key={f} type="button" onClick={() => alElegir(f)} className="pulsable h-11 shrink-0 whitespace-nowrap rounded-full border border-hairline-strong bg-background px-4 text-[16px] font-medium text-foreground hover:bg-fill focus-visible:outline focus-visible:outline-2 focus-visible:outline-foreground">{f}</button>)}
    </div>
);
