import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { Conocido } from '../../hooks/useMensajes';
import { dinero, type EnMarcha } from '../../lib/trato';
import { segun } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { cuandoCorto } from '../bolos/tablon';
import { Avatar } from '../ui/Avatar';

const titulo = ({ estado, va, mio, equipo }: EnMarcha, el: string) => ({
    propone: `${el} te ${segun(el, 'propone', 'proponen')} un trato`,
    dice: `${el} te ${segun(el, 'ha', 'han')} ${mio && va > 1 ? 'contestado' : 'escrito'}`,
    no: `A ${el} no ${segun(el, 'le', 'les')} va bien así`,
    espera: `Esperando a ${el}`,
    hecho: va < 4 ? `Trato hecho con ${el}` : mio && !equipo ? `Hoy ${segun(el, 'viene', 'vienen')} ${el}` : `Hoy, con ${el}`,
})[estado];

/** Lo que has pedido o te han pedido, como se ve un pedido: con quién, de qué y por dónde va */
export function Pedido({ p, className }: { p: EnMarcha & { quien: Conocido }; className?: string }) {
    const resto = [p.fecha && cuandoCorto(p.fecha), p.precio !== undefined && dinero(p.precio)].filter(Boolean).join(' · ');
    return (
        <Link to={`/messages?chat=${p.chat}`} className={cn('pulsable block rounded-[22px] bg-pastel-cielo p-4 text-foreground md:px-5', className)}>
            <span className="flex items-center gap-3.5">
                <Avatar src={p.quien.foto} name={p.quien.nombre} className="h-14 w-14 shrink-0 text-[21px]" />
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                        <span className="line-clamp-2 min-w-0 flex-1 text-[19px] font-bold leading-[1.15] tracking-[-0.025em] md:text-[21px]">{titulo(p, p.quien.nombre)}</span>
                        <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-foreground/55" strokeWidth={2.4} />
                    </span>
                    {/* Si no cabe, se corta de qué va: el día y el precio se ven siempre */}
                    <span className="mt-1 flex text-[15px] leading-snug text-foreground/70">
                        <span className="truncate">{p.que}</span>
                        {resto && <span className="shrink-0 whitespace-pre"> · {resto}</span>}
                    </span>
                </span>
            </span>
            <Camino va={p.va} equipo={p.equipo} />
        </Link>
    );
}

// Cuatro paradas, una por columna: la raya va del centro de la primera al de la última
const FURGO = ['left-[12.5%]', 'left-[37.5%]', 'left-[62.5%]', 'left-[87.5%]'], ANDADO = ['w-0', 'w-1/3', 'w-2/3', 'w-full'];

/** Por dónde va: la furgoneta, en la última parada a la que ha llegado */
function Camino({ va, equipo }: Pick<EnMarcha, 'va' | 'equipo'>) {
    const paradas = ['Pedido', va > 1 ? 'Contestado' : 'Respuesta', va > 2 ? 'Trato hecho' : 'Trato', equipo ? 'Recogida' : 'El día'];
    return (
        <span aria-hidden className="relative mt-2 block pt-[34px]">
            <img src="/images/mundo/furgo-mini.webp" width={132} height={77} alt="" className={cn('absolute top-0 h-[31px] w-auto -translate-x-1/2', FURGO[va - 1])} />
            <span className="absolute inset-x-[12.5%] top-[39px] h-[3px] rounded-full bg-foreground/15"><span className={cn('block h-full rounded-full bg-foreground', ANDADO[va - 1])} /></span>
            <span className="relative grid grid-cols-4">
                {paradas.map((dice, i) => (
                    <span key={i} className="flex flex-col items-center gap-1.5">
                        <span className={cn('h-[13px] w-[13px] rounded-full border-[3px]', i < va ? 'border-foreground bg-foreground' : 'border-foreground/25 bg-pastel-cielo')} />
                        <span className={cn('text-[13px] leading-none max-[359px]:text-[11px]', i === va - 1 ? 'font-bold text-foreground' : i < va ? 'font-medium text-foreground' : 'text-foreground/60')}>{dice}</span>
                    </span>
                ))}
            </span>
        </span>
    );
}
