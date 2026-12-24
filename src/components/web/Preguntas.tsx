import type { Pregunta } from '../../config/webDatos';
import { Mas } from './Iconos';

/** Preguntas que se abren de una en una. Es HTML de siempre (details): funciona sin JavaScript */
export function ListaPreguntas({ preguntas, grupo }: { preguntas: Pregunta[]; grupo: string }) {
    return (
        <div className="border-t border-hilo">
            {preguntas.map((q, i) => (
                <details key={q.p} name={grupo} open={i === 0} className="pregunta group border-b border-hilo">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[19px] font-semibold leading-snug tracking-[-0.015em] md:py-6 md:text-[23px]">
                        {q.p}
                        <Mas className="h-6 w-6 shrink-0 transition-transform duration-300 group-open:rotate-45" />
                    </summary>
                    <p className="max-w-[38em] pb-6 pr-10 text-[17px] leading-relaxed text-tinta-suave md:pb-8 md:text-[18px]">{q.r}</p>
                </details>
            ))}
        </div>
    );
}

export function Preguntas({ preguntas, titulo = 'Lo que se pregunta siempre' }: { preguntas: Pregunta[]; titulo?: string }) {
    return (
        <section aria-labelledby="t-preguntas" className="py-20 md:py-28">
            <div className="ancho grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-16">
                <div className="lg:sticky lg:top-[calc(var(--cab)+32px)] lg:self-start">
                    <h2 id="t-preguntas" data-entra className="titular titular-2 max-w-[8em]">{titulo}</h2>
                    <p className="mt-5 text-tinta-suave">¿Otra? <a href="mailto:hola@musikeeo.com" className="enlace text-tinta">hola@musikeeo.com</a></p>
                </div>
                <ListaPreguntas preguntas={preguntas} grupo="preguntas" />
            </div>
        </section>
    );
}
