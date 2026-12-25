import { Cierre } from '../../components/web/Cierre';
import { HabiaUna } from '../../components/web/HabiaUna';
import { LaNoche } from '../../components/web/LaNoche';
import { enlacePublicar } from '../../lib/web/busco';
import { ASI_ES } from '../../lib/web/historia';

const PEDIR = enlacePublicar({ falta: 'equipo', pide: 'una correa' });

export default function Historia() {
    return (
        <>
            <LaNoche />
            <section aria-labelledby="t-habia" className="habia-una relative">
                <div className="ancho">
                    <h2 id="t-habia" data-entra className="titular titular-2">Había una correa cerca.<br className="max-lg:hidden" /> Lo que no había era cómo saberlo.</h2>
                    <div className="hu-caja">
                        <div className="mt-5 lg:mt-0">
                            <p data-entra className="bajada max-w-[24em]">Eso es Musikeeo. Dices qué te falta y lo lee quien lo tiene, para esta noche o para la boda de junio.</p>
                            <p data-entra className="mt-7"><a href={PEDIR} className="boton boton-amarillo">Pedir lo que me falta</a></p>
                            <p className="hu-pie max-lg:hidden">Así habría sido aquella noche.</p>
                        </div>
                        <HabiaUna />
                        <p className="hu-pie lg:hidden">Así habría sido aquella noche.</p>
                    </div>
                </div>
            </section>
            <section aria-labelledby="t-asi" className="asi-es">
                <div className="ancho ae-caja">
                    <div className="ae-lado">
                        <h2 id="t-asi" data-entra className="titular titular-2">Por eso<br className="max-lg:hidden" /> es como es.</h2>
                        <img src="/images/figuras/guitarra.webp" width={299} height={660} loading="lazy" alt="" className="ae-guitarra" />
                        <img src="/images/figuras/cable.webp" width={455} height={520} loading="lazy" alt="" className="ae-cable" />
                    </div>
                    <div>
                        <ul className="ae-lista">
                            {ASI_ES.map(([que, porque]) => <li key={que} data-entra><b className="titular"><span>{que}</span></b><p>{porque}</p></li>)}
                        </ul>
                        <p className="ae-firma">Víctor, el de la correa</p>
                    </div>
                </div>
            </section>
            <Cierre titulo="Que no te falte." accion={['Ver qué hay cerca', '/inicio']} segunda={['Pedir lo que me falta', PEDIR]} figuras={['rumbero', 'correa', 'guitarra', 'bajista', 'cantante-2', 'cable']} />
        </>
    );
}
