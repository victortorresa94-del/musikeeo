import { useRef, useState } from 'react';
import { useProgreso } from '../../lib/web/progreso';
import { Flecha } from './Iconos';
import { RelojLed } from './RelojLed';

const PASOS = [
    { hora: '21:30', titulo: 'Son las 21:30 y se ha roto la correa.', texto: 'Quedan treinta minutos para salir a tocar.' },
    { hora: '21:37', titulo: 'Tres tiendas. Las tres, cerradas.', texto: 'Es sábado por la noche. Claro que están cerradas.' },
    { hora: '21:44', titulo: 'En Wallapop hay una. A 40 minutos.', texto: 'Ida y vuelta, una hora y veinte. No llegas.' },
    { hora: '21:53', titulo: 'El cinturón del coche de su madre.', texto: 'El de seguridad, de un Ford Focus, haciendo de correa.' },
    { hora: '22:00', titulo: 'Y tocó. De esa noche sale Musikeeo.', texto: 'Le pasó a Víctor. Si Musikeeo hubiera existido esa noche, un músico a 600 metros le habría dejado una correa por 5 €.' },
];

/** La noche de la que sale Musikeeo. Al bajar corre el reloj; el cinturón cruza la pantalla y hace clic */
export function Noche() {
    const caja = useRef<HTMLElement>(null), plano = useRef<HTMLDivElement>(null);
    const [paso, setPaso] = useState(0);
    useProgreso(caja, p => {
        const i = Math.min(PASOS.length - 1, Math.floor(p * PASOS.length * 0.999));
        setPaso(i);
        // El cinturón entra durante el cuarto paso y se queda abrochado
        const c = Math.min(1, Math.max(0, (p - 0.55) / 0.13)), s = plano.current?.style;
        s?.setProperty('--cinturon', (1 - Math.pow(1 - c, 3)).toFixed(4));
        s?.setProperty('--noche', p.toFixed(4));
        plano.current?.classList.toggle('abrochado', c === 1);
    });

    return (
        <section ref={caja} aria-labelledby="t-noche" className="noche en-oscuro relative bg-noche text-papel">
            <div ref={plano} className="noche-plano sticky top-0 h-[100svh] min-h-[560px] overflow-clip">
                <div aria-hidden className="noche-foto absolute">
                    <picture>
                        <source media="(max-width: 767px)" srcSet="/images/web/noche-movil.webp" />
                        <img src="/images/web/noche.webp" alt="" loading="lazy" width={2200} height={1244} className="h-full w-full" />
                    </picture>
                    <span className="noche-bombilla" />
                    <RelojLed hora={PASOS[paso].hora} className="noche-reloj absolute" />
                </div>
                <span aria-hidden className="noche-velo absolute inset-0" />

                <div className="ancho relative flex h-full flex-col justify-between pb-[calc(28px+env(safe-area-inset-bottom))] pt-[calc(var(--cab)+12px)] md:justify-center md:pb-16">
                    <h2 id="t-noche" className="sr-only">La noche de la que sale Musikeeo</h2>
                    <ol className="noche-pasos relative grid flex-1 md:flex-none">
                        {PASOS.map((p, i) => (
                            <li key={p.hora} className={`noche-paso flex flex-col justify-between md:block ${i === paso ? 'ahora' : i < paso ? 'antes' : ''}`}>
                                <p className="titular titular-2 max-w-[10.2em] md:max-w-[9.5em]">{p.titulo}</p>
                                <div className="md:mt-6">
                                    <p className="bajada max-w-[25em] text-[#E6E0D4]">{p.texto}</p>
                                    {i === PASOS.length - 1 && <a href="/historia" tabIndex={i === paso ? undefined : -1} className="enlace mt-4 inline-flex items-center gap-2 py-2">Lee la historia <Flecha className="h-4 w-4" /></a>}
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>

                {/* El cinturón de seguridad: la lengüeta entra por la izquierda, el cierre por la derecha */}
                <div aria-hidden className="cinturon">
                    <span className="cinta-tela cinta-izq" /><span className="lengueta" />
                    <span className="cinta-tela cinta-der" /><span className="hebilla"><span className="boton-rojo">PRESS</span></span>
                </div>
            </div>
        </section>
    );
}
