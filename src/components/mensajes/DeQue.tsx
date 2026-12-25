import { Link } from 'react-router-dom';
import { figuraDeAnuncio } from '../../lib/anuncio';
import { dia } from '../../lib/dias';
import { dinero } from '../../lib/trato';
import { cn } from '../../lib/utils';
import type { Event, Listing, Sobre } from '../../types';
import { cuandoCorto, mesCorto } from '../bolos/tablon';
import { escenaDe } from '../tarjetas/bolo';
import { Foto } from '../tarjetas/Foto';

export interface DatosDeQue { sobre?: Sobre; bolo?: Event | null; anuncio?: Listing | null }

/** La foto de lo que se habla: el bolo, lo que se vende o, si es una fecha suelta, su hoja del calendario */
export function FotoDeQue({ sobre, bolo, anuncio, className }: DatosDeQue & { className?: string }) {
    const clase = cn('shrink-0 rounded-[14px]', className);
    if (bolo) return <Foto src={bolo.imageUrl} figura={escenaDe(bolo)} clave={bolo.id} className={clase} holgura="h-[92%] w-[92%]" />;
    if (anuncio) return <Foto src={anuncio.images?.[0]} figura={figuraDeAnuncio(anuncio)} clave={anuncio.id} className={clase} holgura="h-[78%] w-[78%]" />;
    if (!sobre?.fecha) return <Foto figura="/images/3d/recibo.webp" clave="trato" className={clase} />;
    const d = dia(sobre.fecha);
    return (
        <span aria-hidden className={cn('flex flex-col items-center justify-center bg-background text-foreground ring-1 ring-inset ring-hairline-strong', clase)}>
            <span className="text-[12px] font-semibold leading-none text-muted-foreground">{mesCorto(d)}</span><span className="mt-0.5 text-[20px] font-extrabold leading-none tracking-[-0.03em]">{d.getDate()}</span>
        </span>
    );
}

/** «sáb 26 dic · 600 €» */
const lineaDeQue = (s?: Sobre) => s ? [s.fecha && cuandoCorto(s.fecha), s.precio !== undefined && dinero(s.precio)].filter(Boolean).join(' · ') : '';

/** De qué se habla, en su fila: se toca y se va a ello */
export function DeQue(x: DatosDeQue & { sobre: Sobre }) {
    const a = x.bolo ? `/eventos/${x.bolo.id}` : x.anuncio ? `/market/${x.anuncio.id}` : '', linea = lineaDeQue(x.sobre), dentro = (
        <>
            <FotoDeQue {...x} className="h-[68px] w-[68px]" />
            <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[17px] font-bold leading-[1.2] tracking-[-0.015em] text-foreground">{x.sobre.titulo}</span>
                {linea && <span className="mt-0.5 block text-[15px] leading-snug text-muted-foreground">{linea}</span>}
            </span>
        </>
    );
    return a ? <Link to={a} className="flex items-center gap-4 rounded-[16px] active:opacity-80">{dentro}</Link> : <div className="flex items-center gap-4">{dentro}</div>;
}
