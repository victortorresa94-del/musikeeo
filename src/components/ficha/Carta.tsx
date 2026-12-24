import type { Paquete } from '../ficha-artista/datos';
import { precioBolo } from '../bolos/tablon';
import { Redondel } from '../muro/Redondel';

/** Lo que ofrece y a cuánto, como la carta de un bar: se rodea lo que se quiere y se pregunta por ello */
export function Carta({ platos, elegido, alElegir }: { platos: Paquete[]; elegido?: string; /** Sin esto, solo se lee */ alElegir?: (p: Paquete) => void }) {
    return (
        <section aria-label="Lo que ofrece" className="carta">
            <img src="/images/muro/celo-crema.webp" width={300} height={99} alt="" loading="lazy" decoding="async" className="carta-celo" />
            <h2>Carta</h2>
            <ul>
                {platos.map(p => {
                    const dentro = (
                        <>
                            <span className="plato-linea">
                                <b>{p.nombre}</b><i aria-hidden />
                                <span className="plato-precio">{p.precio ? precioBolo(p.precio) : 'a hablar'}{elegido === p.id && <Redondel />}</span>
                            </span>
                            {(p.descripcion || p.duracion) && <span className="plato-nota">{[p.descripcion.replace(/[.\s]+$/, ''), /\d\s*(h|min)|minuto|hora/i.test(p.descripcion) ? '' : p.duracion].filter(Boolean).join('. ')}</span>}
                            {p.incluye.length > 0 && <span className="plato-nota">Incluye {p.incluye.map(x => x.charAt(0).toLowerCase() + x.slice(1)).join(', ')}</span>}
                        </>
                    );
                    return <li key={p.id}>{alElegir ? <button type="button" aria-pressed={elegido === p.id} onClick={() => alElegir(p)} className="plato">{dentro}</button> : <div className="plato">{dentro}</div>}</li>;
                })}
            </ul>
        </section>
    );
}
