import { Link } from 'react-router-dom';
import { dia, diaLargo } from '../../lib/dias';
import { enlacesMapa } from '../../lib/compartirBolo';
import { momentoDe, pasoDe, setDeAhora } from '../../lib/elDia';
import { faltan, horarioDe, paginaDe, setsDe, type Fecha } from '../../lib/misBolos';
import { cn } from '../../lib/utils';
import type { Puesto, Repertorio } from '../../types/cancionero';
import { Etiqueta } from '../tarjetas/Tarjetas';
import { AMARILLO, BOTON } from '../ui/estilos';
import { dondeEs, estadoDe, FONDO } from './fecha';

/** El bolo que viene, en grande. El día que tocas, cuánto queda y por dónde va, como un pedido en camino */
export function Destacado({ f, hoy, ahora, es, puestos, apuntados, repertorios }: { f: Fecha; hoy: Date; ahora: Date; /** Es hoy */ es: boolean; puestos: Puesto[]; apuntados: number; repertorios: Repertorio[] }) {
    const a = paginaDe(f), sitio = dondeEs(f), horario = horarioDe(f), direccion = f.bolo?.direccion || f.lugar, e = estadoDe(f, puestos, apuntados);
    const sets = setsDe(f, repertorios), toca = sets[setDeAhora(sets, f, ahora)]?.r, momento = momentoDe(f, horario, ahora, f.clase !== 'apuntado'), paso = pasoDe(horario, f, ahora), de = horario[paso.ahora];
    const tocar = es && momento.fase !== 'hecho' && !!toca?.canciones.length;
    return (
        <section aria-label="Lo siguiente" className={cn('relative overflow-hidden rounded-[26px] text-foreground', FONDO[f.tipo])}>
            <img src={`/images/mundo/${f.tipo}-m.webp`} alt="" decoding="async" draggable={false} className="pointer-events-none mx-auto h-[172px] w-auto object-contain pt-5 md:absolute md:bottom-6 md:right-7 md:top-6 md:h-[calc(100%-48px)] md:max-w-[44%] md:pt-0" />
            <div className="relative p-5 pt-4 md:min-h-[290px] md:w-[58%] md:p-8">
                <p className="flex flex-wrap items-center gap-2"><Etiqueta className="bg-background">{es ? 'Hoy' : faltan(f, hoy)}</Etiqueta>{e && !es && <Etiqueta className="bg-background">{e.dice}</Etiqueta>}</p>
                <h2 className="mt-3 text-[28px] font-extrabold leading-[1.06] tracking-[-0.035em] text-balance md:text-[38px]"><Link to={a} className="after:absolute after:inset-0">{es ? momento.frase : f.titulo}</Link></h2>
                <p className="mt-2 text-[16px] font-medium leading-snug text-foreground/75 md:text-[18px]">
                    {es ? f.titulo : [diaLargo(dia(f.dia)), f.hora].filter(Boolean).join(' · ')}
                    {sitio && <span className="block">{sitio}</span>}
                </p>
                {es && horario.length > 1 && (
                    <div className="mt-4 max-w-[340px]">
                        <span aria-hidden className="flex gap-1">{horario.map((_, i) => <span key={i} className={cn('h-1.5 flex-1 rounded-full', paso.pasadas[i] || i === paso.ahora ? 'bg-foreground' : 'bg-foreground/15')} />)}</span>
                        {de && <p className="mt-2 text-[16px] font-semibold leading-snug">{de.hora} {de.que}</p>}
                    </div>
                )}
                <p className="relative mt-5 flex flex-wrap gap-2.5">
                    {tocar ? <Link to={`/cancionero/repertorio/${toca.id}/tocar`} className={AMARILLO}>Tocar</Link> : <Link to={a} className={AMARILLO}>Ver el bolo</Link>}
                    {direccion && <a href={enlacesMapa(direccion).google} target="_blank" rel="noopener noreferrer" className={cn(BOTON, 'bg-background px-6 text-foreground')}>Cómo llegar</a>}
                </p>
            </div>
        </section>
    );
}
