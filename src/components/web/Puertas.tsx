import { Flecha } from './Iconos';
import { figuraLigera } from '../../lib/ligera';

const PUERTAS = [
    { ruta: '/contratar', titulo: 'Contrato música', texto: 'Una boda, un bar o la cena de la empresa.', figura: 'novios', medida: [478, 785], color: 'mantequilla', alto: 'h-[76%]' },
    { ruta: '/musicos', titulo: 'Toco', texto: 'Una ficha que suena, bolos y tu repertorio.', figura: 'banda', medida: [877, 860], color: 'cielo', alto: 'h-[47%]' },
    { ruta: '/salas', titulo: 'Tengo una sala', texto: 'La agenda llena sin perseguir a nadie.', figura: 'sala', medida: [500, 776], color: 'menta', alto: 'h-[74%]' },
    { ruta: '/tecnicos', titulo: 'Pongo el sonido', texto: 'Técnicos, backline y tiendas de música.', figura: 'tecnico', medida: [518, 840], color: 'lavanda', alto: 'h-[72%]' },
] as const;

/** Cuatro puertas entornadas: detrás de cada una, quien eres. Se abren al llegar y, del todo, al pasar por encima */
export function Puertas() {
    return (
        <section aria-labelledby="t-puertas" className="relative overflow-x-clip py-20 md:py-28">
            <div className="ancho">
                <h2 id="t-puertas" data-entra className="titular titular-2 max-w-[13em]">¿De qué lado del escenario estás?</h2>
                <ul className="mt-14 grid grid-cols-2 gap-x-5 gap-y-14 sm:grid-cols-4 md:mt-24 lg:gap-x-10">
                    {PUERTAS.map((p, i) => (
                        <li key={p.ruta} data-entra="puerta" style={{ '--orden': i } as React.CSSProperties}>
                            <a href={p.ruta} className={`puerta puerta-${p.color} group block`}>
                                <span aria-hidden className="marco relative block aspect-[10/17]">
                                    <span className="cuarto absolute inset-0 overflow-hidden">
                                        <img {...figuraLigera(p.figura)} alt="" loading="lazy" width={p.medida[0]} height={p.medida[1]} className={`inquilino absolute bottom-[4%] left-1/2 w-auto max-w-none ${p.alto}`} />
                                    </span>
                                    <span className="hoja absolute inset-0"><span className="plafon plafon-alto" /><span className="plafon plafon-bajo" /><span className="pomo" /></span>
                                </span>
                                <span aria-hidden className="luz-puerta block" />
                                <span className="titular titular-3 relative mt-1 block md:mt-2">{p.titulo.split(' ').slice(0, -1).join(' ')} <span className="whitespace-nowrap">{p.titulo.split(' ').at(-1)}<Flecha className="ml-[0.28em] inline-block h-[0.8em] w-[0.8em] align-[-0.06em] transition-transform duration-300 group-hover:translate-x-1" /></span></span>
                                <span className="relative mt-1.5 block text-[15px] leading-snug text-tinta-suave md:text-[17px]">{p.texto}</span>
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
