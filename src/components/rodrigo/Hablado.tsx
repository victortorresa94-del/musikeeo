import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ArrowUp } from 'lucide-react';
import { empezarDeNuevo, escribirle } from '../../hooks/useRodrigo';
import { giroDe } from '../../lib/carteles';
import type { Turno } from '../../lib/rodrigo';
import { cn } from '../../lib/utils';
import { Redondo, Trazo } from '../muro/Descolgado';
import { ENLACE } from '../ruta/piezas';
import { FotoRodrigo } from './FotoRodrigo';

/** Lo que se habla con él. Vacía, se presenta; en el móvil, lo que encuentra va dentro de la conversación */
export function Hablado({ turnos, pensando, texto, ejemplos, alDecir, alRepetir, alVolver, conSuFoto, desde, dentro, arriba }: {
    turnos: Turno[]; pensando: boolean; texto: string; ejemplos: string[];
    alDecir: (t: string) => void; alRepetir: () => void; alVolver?: () => void;
    /** Su foto, en pequeño, al lado del nombre (en grande ya no está) */
    conSuFoto: boolean;
    /** Lo dicho antes ya estaba pegado: no se vuelve a pegar */
    desde: number;
    dentro?: (t: Turno) => ReactNode;
    /** Antes de hablar, encima del saludo (en la tableta, él y el muro) */
    arriba?: ReactNode;
}) {
    const caja = useRef<HTMLDivElement>(null), campo = useRef<HTMLTextAreaElement>(null), primera = useRef(true), hablando = turnos.length > 0;
    const ultimo = turnos[turnos.length - 1];
    useLayoutEffect(() => {
        const e = caja.current, dentro = e?.firstElementChild;
        if (!e || !dentro) return;
        // Si lo último es suyo y trae cosas, se enseña desde el principio: no se empieza por el final
        const suyo = !primera.current && ultimo && !ultimo.mio && !pensando ? e.querySelector<HTMLElement>(`[data-turno="${ultimo.id}"]`) : null, tuyo = suyo?.previousElementSibling as HTMLElement | null | undefined;
        const desdeDonde = () => {
            if (!suyo) return hablando ? e.scrollHeight : 0;
            // Con lo que le pediste encima, si cabe todo
            const arriba = tuyo && suyo.offsetTop + suyo.offsetHeight - tuyo.offsetTop < e.clientHeight - 16 ? tuyo : suyo;
            return Math.min(e.scrollHeight - e.clientHeight, arriba.offsetTop - e.offsetTop - (arriba === suyo ? 12 : 26));
        };
        const ir = (behavior: ScrollBehavior) => e.scrollTo({ top: desdeDonde(), behavior });
        ir(primera.current ? 'auto' : 'smooth');
        primera.current = false;
        // Lo que cuelga llega un momento después y empuja: se le sigue hasta que la persona mueve la lista
        const mira = new ResizeObserver(() => ir('smooth')), suelta = () => mira.disconnect();
        mira.observe(dentro);
        for (const x of ['pointerdown', 'wheel', 'keydown'] as const) e.addEventListener(x, suelta, { once: true, passive: true });
        return () => { suelta(); for (const x of ['pointerdown', 'wheel', 'keydown'] as const) e.removeEventListener(x, suelta); };
    }, [turnos.length, pensando]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { const t = campo.current; if (t) { t.style.height = '46px'; t.style.height = `${Math.min(148, Math.max(46, t.scrollHeight))}px`; } }, [texto]);
    const decir = (t: string) => { alDecir(t); campo.current?.focus({ preventScroll: true }); };

    return (
        <section aria-label="Hablar con Rodrigo" className={cn('charla rodrigo-habla', hablando && 'ya-habla')}>
            {(hablando || alVolver) && (
                <header className="flex min-h-[64px] shrink-0 items-center gap-2.5 pb-2 pt-2.5 md:gap-4 md:pb-3 md:pt-6">
                    {alVolver && <Redondo onClick={alVolver} etiqueta="Volver"><Trazo n="atras" /></Redondo>}
                    {hablando && <>
                        {conSuFoto && <span aria-hidden className="foto-chica max-md:!w-[46px] max-[359px]:hidden" style={{ '--giro': '-3deg' } as CSSProperties}><img src="/images/rodrigo.webp" alt="" width={56} height={56} className="cara object-cover" /></span>}
                        <h1 className="min-w-0 flex-1 truncate text-[19px] font-bold leading-tight tracking-[-0.02em] text-foreground md:text-[25px]">Rodrigo</h1>
                        <button type="button" onClick={() => { empezarDeNuevo(); campo.current?.focus({ preventScroll: true }); }} className={cn(ENLACE, 'shrink-0')}>Empezar de nuevo</button>
                    </>}
                </header>
            )}
            <div ref={caja} className="charla-notas" role="log" aria-live="polite" tabIndex={hablando ? 0 : undefined}>
                <div className={hablando ? 'charla-dentro' : undefined}>
                    {!hablando && (
                        <div className="rodrigo-saludo">
                            {arriba ?? (alVolver && <FotoRodrigo />)}
                            <h1>Cuéntaselo a Rodrigo.</h1>
                            <p>Busca en el muro por ti y te deja el cartel escrito. Tú decides qué se cuelga.</p>
                        </div>
                    )}
                    {turnos.map((t, i) => (
                        <div key={t.id} data-turno={t.id} className={turnos[i + 1]?.mio === t.mio ? 'mb-1' : 'mb-4'}>
                            <p className={cn('nota-chat', t.mio && 'es-mia', parseInt(t.id.slice(0, 8), 36) > desde && 'es-nueva')} style={{ '--giro': `${giroDe(t.id, 0.7)}deg` } as CSSProperties}>{t.texto}</p>
                            {t.solo && t === ultimo && <button type="button" onClick={alRepetir} className={cn(ENLACE, 'mt-1 px-1')}>Preguntárselo otra vez</button>}
                            {dentro?.(t)}
                        </div>
                    ))}
                    {pensando ? <p className="nota-chat pensando es-nueva mb-4" style={{ '--giro': '-0.6deg' } as CSSProperties}><span className="sr-only">Rodrigo está mirando el muro</span><i aria-hidden /><i aria-hidden /><i aria-hidden /></p>
                        : ultimo?.mio && <button type="button" onClick={alRepetir} className={cn(ENLACE, 'mb-3 self-end px-1')}>No llegó a contestar. Preguntárselo otra vez</button>}
                </div>
            </div>
            {!hablando && (
                <div className="preguntas shrink-0" aria-label="Por ejemplo">
                    {ejemplos.map(p => <button key={p} type="button" onClick={() => decir(p)} className="pregunta-tira" style={{ '--giro': `${giroDe(p, 1.2)}deg` } as CSSProperties}>{p}</button>)}
                </div>
            )}
            <form onSubmit={e => { e.preventDefault(); decir(texto); }} className="shrink-0">
                <div className="escribir">
                    <textarea ref={campo} rows={1} value={texto} maxLength={1000} onChange={e => escribirle(e.target.value)} enterKeyHint="send" aria-label="Qué te hace falta" placeholder={hablando ? 'Escríbele' : '¿Qué te hace falta?'}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); decir(texto); } }} className="block w-full !text-[17px]" />
                    <button type="submit" disabled={!texto.trim() || pensando} aria-label="Enviar" className="pulsable flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-primary text-[#14110D] transition-opacity disabled:bg-transparent disabled:opacity-35"><ArrowUp className="h-6 w-6" strokeWidth={2.4} /></button>
                </div>
            </form>
            <p className="rodrigo-aviso shrink-0 pb-[calc(0.6rem+env(safe-area-inset-bottom))] md:pb-6">Rodrigo es una IA y se puede equivocar.{!hablando && ' Nada se cuelga sin que lo digas tú.'}</p>
            <span aria-hidden className="aire" />
        </section>
    );
}
