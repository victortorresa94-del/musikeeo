import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft, SquarePen } from 'lucide-react';
import { empezarDeNuevo, escribirle } from '../../hooks/useRodrigo';
import type { Turno } from '../../lib/rodrigo';
import { cn } from '../../lib/utils';
import { Frases, Globo, Redactar } from '../mensajes/Globo';
import { ENLACE, FOCO, TITULO } from '../ui/estilos';

const REDONDO = cn('pulsable flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fill text-foreground', FOCO), COLUMNA = 'mx-auto w-full max-w-[820px] px-4 md:px-6';

/** Lo que se habla con él. Vacía, se presenta y propone por dónde empezar */
export function Hablado({ turnos, pensando, texto, ejemplos, alDecir, alRepetir, alVolver, desde, dentro }: {
    turnos: Turno[]; pensando: boolean; texto: string; ejemplos: string[];
    alDecir: (t: string) => void; alRepetir: () => void; alVolver?: () => void;
    /** Desde cuándo se mira: lo dicho antes no vuelve a entrar */
    desde: number;
    /** Lo que trae lo que ha dicho: lo encontrado o lo escrito */
    dentro: (t: Turno) => ReactNode;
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
        // Las fotos llegan un momento después y empujan: se le sigue hasta que la persona mueve la lista
        const mira = new ResizeObserver(() => ir('smooth')), suelta = () => mira.disconnect();
        mira.observe(dentro);
        for (const x of ['pointerdown', 'wheel', 'keydown'] as const) e.addEventListener(x, suelta, { once: true, passive: true });
        return () => { suelta(); for (const x of ['pointerdown', 'wheel', 'keydown'] as const) e.removeEventListener(x, suelta); };
    }, [turnos.length, pensando]); // eslint-disable-line react-hooks/exhaustive-deps
    const decir = (t: string) => { alDecir(t); campo.current?.focus({ preventScroll: true }); };
    const escribe = <Redactar campo={campo} texto={texto} max={1000} alEscribir={escribirle} alEnviar={() => decir(texto)} puede={!!texto.trim() && !pensando} etiqueta="Qué necesitas" pista={hablando ? 'Escríbele a Rodrigo' : 'Una banda para el sábado…'} />;

    return (
        <section aria-label="Hablar con Rodrigo" className="flex h-full min-w-0 flex-col">
            {(hablando || alVolver) && (
                <header className={cn(COLUMNA, 'flex shrink-0 items-center gap-3 py-2.5 md:py-4')}>
                    {alVolver && <button type="button" onClick={alVolver} aria-label="Volver" className={REDONDO}><ArrowLeft className="h-[22px] w-[22px]" strokeWidth={2.4} /></button>}
                    {hablando && <>
                        <img src="/images/rodrigo.webp" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full object-cover" />
                        <span className="min-w-0 flex-1"><h1 className="text-[18px] font-bold leading-tight tracking-[-0.02em] text-foreground md:text-[20px]">Rodrigo</h1><span className="block text-[15px] leading-snug text-muted-foreground">Asistente con IA</span></span>
                        <button type="button" onClick={() => { empezarDeNuevo(); campo.current?.focus({ preventScroll: true }); }} aria-label="Empezar de nuevo" className={REDONDO}><SquarePen className="h-[21px] w-[21px]" strokeWidth={2.2} /></button>
                    </>}
                </header>
            )}
            {hablando ? <>
                <div ref={caja} className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-none" role="log" aria-live="polite" aria-label="Lo que os habéis dicho" tabIndex={0}>
                    <div className={cn(COLUMNA, 'pb-4 pt-4')}>
                        {turnos.map((t, i) => (
                            <div key={t.id} data-turno={t.id} className={turnos[i + 1]?.mio === t.mio ? 'mb-1' : 'mb-5'}>
                                <Globo mio={t.mio} punta={turnos[i + 1]?.mio !== t.mio} nuevo={parseInt(t.id.slice(0, 8), 36) > desde}>{t.texto}</Globo>
                                {t.solo && t === ultimo && <button type="button" onClick={alRepetir} className={cn(ENLACE, 'mt-1 px-1')}>Preguntárselo otra vez</button>}
                                {!t.mio && dentro(t)}
                            </div>
                        ))}
                        {pensando ? <div className="llega flex w-fit gap-1.5 rounded-[22px] rounded-bl-[7px] bg-fill px-5 py-[19px]"><span className="sr-only">Rodrigo está buscando</span>{['', '[animation-delay:.15s]', '[animation-delay:.3s]'].map(d => <i key={d} aria-hidden className={cn('h-2 w-2 animate-pulse rounded-full bg-foreground/45', d)} />)}</div>
                            : ultimo?.mio && <button type="button" onClick={alRepetir} className={cn(ENLACE, 'ml-auto flex px-1')}>No llegó a contestar. Preguntárselo otra vez</button>}
                    </div>
                </div>
                <div className={cn(COLUMNA, 'shrink-0 pt-1')}>{escribe}</div>
            </> : (
                <div className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto">
                    <div className="mx-auto w-full max-w-[680px] px-4 py-6 text-center md:px-6">
                        <img src="/images/rodrigo.webp" alt="" width={112} height={112} className="mx-auto h-24 w-24 rounded-full object-cover md:h-28 md:w-28" />
                        <h1 className={cn(TITULO, 'mt-5')}>¿Qué necesitas?</h1>
                        <p className="mx-auto mt-3 max-w-[27em] text-[17px] leading-[1.42] text-muted-foreground text-pretty">Soy Rodrigo. Busco por ti en Musikeeo o te dejo el anuncio escrito. Tú decides si se publica.</p>
                        <div className="mt-7 text-left">{escribe}</div>
                        <Frases frases={ejemplos} etiqueta="Por ejemplo" alElegir={decir} className="mt-4 md:justify-center" />
                    </div>
                </div>
            )}
            <p className="shrink-0 px-4 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2 text-center text-[14px] text-muted-foreground md:pb-4">Rodrigo es una IA y se puede equivocar.</p>
        </section>
    );
}
