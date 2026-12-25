import { figuraLigera } from '../../lib/ligera';

const TODAS = ['rumbero', 'violinista', 'banda', 'dj', 'cantante', 'tecnico', 'novios'];

/** El final de cada página: qué hacer ahora, y todos asomando por abajo */
export function Cierre({ titulo, accion, segunda, figuras = TODAS }: { titulo: string; accion: [string, string]; segunda?: [string, string]; figuras?: string[] }) {
    return (
        <section aria-labelledby="t-cierre" className="cierre pt-20 text-center md:pt-28">
            <div className="ancho">
                <h2 id="t-cierre" data-entra className="titular titular-1 mx-auto max-w-[10.5em]">{titulo}</h2>
                <div data-entra className="mt-8 flex flex-wrap items-center justify-center gap-2.5 md:mt-10">
                    <a href={accion[1]} className="boton boton-negro">{accion[0]}</a>
                    {segunda && <a href={segunda[1]} className="boton boton-papel">{segunda[0]}</a>}
                </div>
            </div>
            <ul aria-hidden data-entra="saludo" className="saludo mt-12 flex items-end justify-center">
                {figuras.map((f, i) => <li key={f} style={{ '--orden': i } as React.CSSProperties}><img {...figuraLigera(f)} alt="" loading="lazy" className="h-[min(33vw,19rem)] w-auto max-w-none" /></li>)}
            </ul>
        </section>
    );
}
