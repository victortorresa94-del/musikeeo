import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePendulo } from '../../../hooks/usePendulo';
import { enRenglones } from '../../../lib/carteles';
import { colocar } from '../../../lib/escenario';
import { dia } from '../../../lib/dias';
import type { Fecha } from '../../../lib/ruta';
import type { Puesto } from '../../../types/cancionero';
import { ENLACE } from '../../ui/estilos';
import { enlacesMapa } from '../../../lib/compartirBolo';

const sinPunto = (s: string) => s.replace('.', '');

/** El pase plastificado, colgado de su cinta. Se balancea y, al tocarlo, se da la vuelta: detrás, la
 *  dirección, quién os recibe y lo que apuntaste */
export function Credencial({ f, puestos, papel, nombre, llegada }: { f: Fecha; puestos: Puesto[]; papel: string; nombre: string; llegada?: string }) {
    const cuelga = useRef<HTMLDivElement>(null), [vuelta, setVuelta] = useState(false);
    const alTocar = useCallback((e: PointerEvent) => { if (!(e.target as Element).closest('a, button')) setVuelta(v => !v); }, []);
    usePendulo(cuelga, alTocar);

    const d = dia(f.dia), cuando = `${sinPunto(d.toLocaleDateString('es-ES', { weekday: 'long' }))} ${d.getDate()}`;
    const { lineas, talla } = enRenglones(f.ciudad || f.titulo, { ancho: 82, alto: f.hora ? 26 : 56, max: 22, renglones: 3 });
    const b = f.bolo, direccion = b?.direccion || f.lugar, mapa = direccion ? enlacesMapa(direccion) : null, apuntado = !!(b?.contacto || b?.telefono || b?.notas);
    const figuras = colocar(puestos.filter(p => p.estado === 'listo')).slice(0, 6);
    return (
        <div className="pase-ancla">
            <div ref={cuelga} className="pase">
                <img src="/images/muro/cinta-pase.webp" width={258} height={844} alt="" draggable={false} className="pase-cinta" />
                <div className={`pase-tarjeta ${vuelta ? 'dada' : ''}`}>
                    <div className="pase-vuelta">
                        <div className="pase-cara" inert={vuelta || undefined}>
                            <div className="pase-papel">
                                <p className="pase-marca"><img src="/logo-musikeeo.png?v=6" width={64} height={64} alt="" />Musikeeo</p>
                                <div className="pase-datos">
                                    <p className="font-cartel uppercase text-[12cqw] leading-[1.15]">{cuando}</p>
                                    <p className="font-cartel uppercase leading-[1.08]" style={{ fontSize: `${talla}cqw` }}>{lineas.map((l, i) => <span key={i} className="block">{l}</span>)}</p>
                                    {f.hora && <p className="font-cartel text-[32cqw] leading-[1.06] tabular-nums">{f.hora}</p>}
                                    {llegada && <p className="text-[6.6cqw] font-bold leading-tight tracking-[-0.02em]">Llegada {llegada}</p>}
                                </div>
                                {figuras.length > 0
                                    ? <span aria-hidden className="pase-banda">{figuras.map(c => <img key={c.i} src={`/images/figuras/m/${c.figura}.webp`} width={c.medida[0]} height={c.medida[1]} alt="" draggable={false} />)}</span>
                                    : f.tipo !== 'libre' && <img aria-hidden src={`/images/mundo/${f.tipo}-m.webp`} alt="" draggable={false} className="pase-sitio" />}
                                <p className="pase-papel-de"><b>{papel}</b><span>{nombre}</span></p>
                            </div>
                        </div>
                        <div className="pase-cara es-detras" inert={!vuelta || undefined}>
                            <div className="pase-papel es-escrito">
                                <h2 className="font-mano text-[11cqw] leading-none">Lo que hay que saber</h2>
                                {b?.contacto && <p>Os recibe <b>{b.contacto}</b>.</p>}
                                {b?.telefono && <p><a href={`tel:${b.telefono.replace(/[^\d+]/g, '')}`} className="underline decoration-2 underline-offset-4 font-bold">Llamar al {b.telefono}</a></p>}
                                {direccion && <p>{direccion}</p>}
                                {mapa && <p className="flex flex-wrap gap-x-[5cqw]"><a href={mapa.google} target="_blank" rel="noopener noreferrer" className="underline decoration-2 underline-offset-4 font-bold">Maps</a><a href={mapa.waze} target="_blank" rel="noopener noreferrer" className="underline decoration-2 underline-offset-4 font-bold">Waze</a><a href={mapa.apple} target="_blank" rel="noopener noreferrer" className="underline decoration-2 underline-offset-4 font-bold">Apple</a></p>}
                                {b?.notas && <p className="min-h-0 overflow-y-auto whitespace-pre-line">{b.notas}</p>}
                                {!apuntado && b && <p className="opacity-70">Quién os recibe, dónde se aparca, qué ropa lleváis: apúntalo y lo tendrás aquí.</p>}
                                {b && <p className="mt-auto"><Link to={`/cancionero/bolo/${b.id}`} className="underline decoration-2 underline-offset-4 font-bold">{apuntado ? 'Cambiarlo' : 'Apuntarlo'}</Link></p>}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <button type="button" onClick={() => setVuelta(v => !v)} aria-pressed={vuelta} className={`${ENLACE} pase-boton`}>Darle la vuelta</button>
        </div>
    );
}
