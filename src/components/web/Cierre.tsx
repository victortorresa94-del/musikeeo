import { Desgarro } from './Papel';

const TODAS = ['rumbero', 'violinista', 'banda', 'dj', 'cantante', 'tecnico', 'novios'];

/** El final de cada página: el cartel amarillo entero y todos asomando por abajo */
export function Cierre({ titulo, accion, segunda, figuras = TODAS }: { titulo: string; accion: [string, string]; segunda?: [string, string]; figuras?: string[] }) {
    return (
        <section aria-labelledby="t-cierre" className="relative isolate overflow-clip bg-amarillo pt-24 text-center md:pt-32">
            <img src="/images/web/papel-amarillo.webp" alt="" loading="lazy" width={1600} height={905} className="absolute inset-0 -z-10 h-full w-full object-cover" />
            <Desgarro lado="arriba" />
            <div className="ancho">
                <h2 id="t-cierre" data-entra className="mx-auto max-w-[9em] font-cartel text-[min(17.5vw,9.4rem)] uppercase leading-[1.1] [text-wrap:balance]">{titulo}</h2>
                <div data-entra className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
                    <a href={accion[1]} className="boton boton-negro">{accion[0]}</a>
                    {segunda && <a href={segunda[1]} className="py-2 font-semibold underline decoration-2 underline-offset-[5px]">{segunda[0]}</a>}
                </div>
            </div>
            <ul aria-hidden data-entra="saludo" className="saludo mt-10 flex items-end justify-center md:mt-6">
                {figuras.map((f, i) => <li key={f} style={{ '--orden': i } as React.CSSProperties}><img src={`/images/figuras/${f}.webp`} alt="" loading="lazy" className="h-[min(33vw,19rem)] w-auto max-w-none" /></li>)}
            </ul>
        </section>
    );
}
