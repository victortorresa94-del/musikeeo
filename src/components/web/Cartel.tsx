import { useEffect, useRef, useState } from 'react';
import { acciones, DONDE, PUEBLO, QUIEN } from '../../lib/web/cartel';
import { menosMovimiento } from '../../lib/web/calma';
import { FlechaAbajo } from './Iconos';
import { CartelImpreso, Desgarro, HojaAmarilla, PapelRasgado } from './Papel';
import { Rodillo } from './Rodillo';

interface Pegado { id: number; quien: number; donde: number; para: number }
type Hueco = 'quien' | 'donde' | 'para';

/** Cómo cae cada cartel al pegarlo: ninguno queda recto del todo */
const CAIDA = ['rotate-[-2.4deg]', 'rotate-[3deg] translate-x-3 translate-y-1', 'rotate-[-4.4deg] -translate-x-2 translate-y-3', 'rotate-[1.6deg] translate-x-1 -translate-y-2'];
/** Lo que va cambiando solo hasta que alguien toca la frase */
const DEMO: Partial<Record<Hueco, number>>[] = [{ quien: 1, donde: 2 }, { quien: 6, donde: 1 }, { quien: 2, donde: 5 }, { quien: 5, donde: 4 }, { quien: 3, donde: 3 }, { quien: 0, donde: 0 }];

/** Un hueco de la frase: una tira de papel que se toca y enseña las demás */
function Tira({ nombre, opciones, puesta, alPoner, forma, className = '' }: { nombre: string; opciones: string[]; puesta: number; alPoner: (i: number) => void; forma: number; className?: string }) {
    const [abierta, setAbierta] = useState(false);
    const caja = useRef<HTMLSpanElement>(null), lista = useRef<HTMLUListElement>(null), boton = useRef<HTMLButtonElement>(null);
    const texto = opciones[puesta];
    useEffect(() => {
        if (!abierta) return;
        lista.current?.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true });
        const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierta(false); };
        document.addEventListener('pointerdown', fuera);
        return () => document.removeEventListener('pointerdown', fuera);
    }, [abierta]);
    const cierra = () => { setAbierta(false); boton.current?.focus({ preventScroll: true }); };
    const teclas = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') { e.preventDefault(); return cierra(); }
        const paso = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (!paso) return;
        e.preventDefault();
        const bs = [...lista.current!.querySelectorAll<HTMLElement>('[role=option]')];
        bs[(bs.indexOf(document.activeElement as HTMLElement) + paso + bs.length) % bs.length]?.focus();
    };
    return (
        <span ref={caja} className={`relative inline-block align-middle ${abierta ? 'z-30' : 'z-10'} ${className}`}>
            <button ref={boton} type="button" aria-haspopup="listbox" aria-expanded={abierta} aria-label={`${nombre}: ${texto}. Cambiar`} onClick={() => setAbierta(a => !a)}
                className="tira relative isolate flex items-center gap-[0.16em] whitespace-nowrap px-[0.32em] pb-[0.22em] pt-[0.18em]">
                <PapelRasgado forma={forma} />
                <Rodillo texto={texto} />
                <FlechaAbajo className={`h-[0.42em] w-[0.42em] shrink-0 transition-transform duration-300 ${abierta ? 'rotate-180' : ''}`} />
            </button>
            {abierta && (
                <ul ref={lista} role="listbox" aria-label={nombre} onKeyDown={teclas} className="abanico absolute left-0 top-[calc(100%+4px)] z-30 w-max max-w-[86vw] text-[clamp(24px,2.1vw,32px)]">
                    {opciones.map((o, i) => (
                        <li key={o} role="presentation" className="relative isolate" style={{ '--orden': i } as React.CSSProperties}>
                            <PapelRasgado forma={i + forma + 1} />
                            <button type="button" role="option" aria-selected={i === puesta} onClick={() => { alPoner(i); cierra(); }}
                                className="block w-full px-5 py-[0.32em] text-left max-md:py-[0.44em] leading-[1.15] focus-visible:outline-offset-[-6px] aria-selected:underline aria-selected:decoration-amarillo aria-selected:decoration-[5px] aria-selected:underline-offset-[6px]">{o}</button>
                        </li>
                    ))}
                </ul>
            )}
        </span>
    );
}

/** «Busco un bajista en Girona para mi grupo»: la persona rellena la frase y el cartel se pega en la pared */
export function Cartel() {
    const seccion = useRef<HTMLElement>(null);
    const [pared, setPared] = useState<Pegado[]>([{ id: 0, quien: 0, donde: 0, para: 0 }]);
    const [suya, setSuya] = useState(false);
    const ahora = pared[pared.length - 1], quien = QUIEN[ahora.quien], donde = DONDE[ahora.donde], para = quien.para[ahora.para];
    const [principal, otra] = acciones(quien, donde, para);
    const pega = (cambio: Partial<Record<Hueco, number>>) => setPared(p => {
        // Cada cosa tiene su para qué: al cambiarla, vuelve al primero
        const u = p[p.length - 1], n = { ...u, ...(cambio.quien !== undefined && cambio.quien !== u.quien ? { para: 0 } : {}), ...cambio, id: u.id + 1 };
        return n.quien === u.quien && n.donde === u.donde && n.para === u.para ? p : [...p.slice(-3), n];
    });
    const pone = (h: Hueco) => (i: number) => { setSuya(true); pega({ [h]: i }); };

    // Mientras nadie la toca, la frase se va cambiando sola para que se vea que se puede
    useEffect(() => {
        const s = seccion.current;
        if (suya || !s || menosMovimiento()) return;
        let reloj = 0, i = 0;
        const ojo = new IntersectionObserver(([e]) => {
            clearInterval(reloj);
            if (e.isIntersecting) reloj = window.setInterval(() => pega(DEMO[i++ % DEMO.length]), 3400);
        }, { threshold: 0.55 });
        ojo.observe(s);
        return () => { ojo.disconnect(); clearInterval(reloj); };
    }, [suya]);

    return (
        <section ref={seccion} aria-labelledby="t-cartel" className="cartelera relative isolate overflow-x-clip pb-0 md:min-h-[min(100svh,960px)]" onPointerDown={() => setSuya(true)}>
            <picture>
                <source media="(max-width: 767px)" srcSet="/images/web/pared-movil.webp" />
                <img src="/images/web/pared.webp" alt="" loading="lazy" width={1080} height={954} className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover md:w-[60%]" />
            </picture>
            <HojaAmarilla className="-left-6 bottom-[27rem] right-[-3vw] top-0 -z-10 md:bottom-[-1.5rem] md:right-[33%]" />
            <Desgarro lado="arriba" />

            <div className="ancho md:grid md:min-h-[min(100svh,960px)] md:grid-cols-[minmax(0,1.86fr)_minmax(0,1fr)]">
                <div className="flex flex-col justify-center pb-16 pt-20 md:py-24">
                    <h2 id="t-cartel" className="sr-only">Escribe lo que buscas y cuélgalo</h2>
                    <div className="frase font-cartel leading-[1.16]">
                        <span className="renglon renglon-doble"><span data-entra>Busco</span> <Tira nombre="Qué buscas" opciones={QUIEN.map(q => q.texto)} puesta={ahora.quien} alPoner={pone('quien')} forma={0} className="tira-larga rotate-[-1.6deg]" /></span>
                        <span className="renglon"><span data-entra>en</span> <Tira nombre="Dónde" opciones={DONDE} puesta={ahora.donde} alPoner={pone('donde')} forma={1} className="tira-corta rotate-[1.2deg]" /></span>
                        <span className="renglon renglon-doble"><span data-entra>para</span> <Tira nombre="Para qué" opciones={quien.para} puesta={ahora.para} alPoner={pone('para')} forma={2} className="tira-media rotate-[-0.8deg]" /></span>
                    </div>
                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 md:mt-10">
                        <a href={principal.destino} className="boton boton-negro">{principal.texto}</a>
                        <a href={otra.destino} className="py-2 font-semibold underline decoration-2 underline-offset-[5px]">{otra.texto}</a>
                    </div>
                    <p className="bajada mt-5 max-w-[27em] font-medium">{quien.falta === 'bolo' ? 'Los que están abiertos, con su fecha y lo que pagan. Te apuntas y habláis directamente. Sin comisión.' : 'Lo cuelgas en un minuto, te contesta quien puede y eliges tú. Sin comisión.'}</p>
                </div>

                {/* La pared: cada cambio pega un cartel nuevo encima del anterior, y la figura sale de él */}
                <div aria-hidden className="relative h-[27rem] md:h-auto">
                    <div className="absolute left-1/2 top-2 w-[min(64vw,17rem)] -translate-x-[62%] md:left-auto md:right-[8%] md:top-1/2 md:w-[min(23vw,21rem)] md:-translate-y-[60%] md:translate-x-0">
                        {pared.map((c, i) => (
                            <div key={c.id} className={`${i ? 'absolute inset-0' : 'relative'} ${CAIDA[c.id % CAIDA.length]}`}>
                                <div className={`cartel-pegado aspect-[2/3] ${c.id ? 'pega' : ''}`}>
                                    <CartelImpreso className="h-full" arriba="Se busca" titulo={QUIEN[c.quien].corto} figura={QUIEN[c.quien].figura} abajo={[`${DONDE[c.donde] === PUEBLO ? `en ${PUEBLO}` : DONDE[c.donde]} · para ${QUIEN[c.quien].para[c.para]}`]} />
                                </div>
                            </div>
                        ))}
                    </div>
                    <div key={ahora.quien} className="de-papel absolute bottom-[-0.9rem] right-[2%] h-[calc(15.5rem*var(--talla))] md:right-[-3%] md:h-[calc(min(46svh,25rem)*var(--talla))]" style={{ aspectRatio: quien.medida.join('/'), '--talla': quien.talla ?? 1 } as React.CSSProperties}>
                        <span className="sombra-pies absolute inset-x-[4%] -bottom-3 h-8" />
                        <img src={`/images/figuras/${quien.figura}.webp`} alt="" loading="lazy" width={quien.medida[0]} height={quien.medida[1]} className="relative h-full w-full" />
                    </div>
                </div>
            </div>
        </section>
    );
}
