import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { faltaDe } from '../../config/faltas';
import { aDonde, decirCuando, FRASE_VACIA, type Frase } from '../../lib/frase';
import { mayuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { ElegirCuando, ElegirDonde, ElegirQue } from '../tarjetas/Elegir';
import { Icono } from '../layout/iconos';
import { Elige } from '../tarjetas/Elige';
import { FOCO } from '../ui/estilos';
import { FILA } from './atajos';

/** El inicio del ordenador: la pregunta, un buscador grande con qué, dónde y cuándo, y todo lo que se puede pedir */
export function PortadaAncha({ hoy, ciudad, ciudades, onCiudad }: { hoy: Date; ciudad: string; ciudades: string[]; onCiudad: (c: string) => void }) {
    const navigate = useNavigate();
    const [suya, setF] = useState<Frase>(FRASE_VACIA), f = { ...suya, donde: ciudad };
    const pone = (x: Frase) => { setF(x); if (x.donde !== ciudad) onCiudad(x.donde); };
    const que = [faltaDe(f.falta)?.nombre.replace(/^(un|una) /, ''), f.q].filter(Boolean).join(' ');
    return (
        <div className="hidden md:block">
            <div className="lado pt-12 text-center lg:pt-16">
                <h1 className="text-[46px] font-extrabold leading-none tracking-[-0.05em] text-foreground lg:text-[58px]">¿Qué necesitas?</h1>
                <div role="search" className="mx-auto mt-8 flex max-w-[880px] items-center rounded-full bg-sheet p-2 shadow-[0_1px_2px_rgba(14,14,20,0.06),0_8px_28px_rgba(14,14,20,0.10)] ring-1 ring-hairline-strong">
                    <Trozo titulo="Qué" dice={que ? mayuscula(que) : ''} pista="Una banda, un bajista…" className="flex-[1.35]" ancho="w-[min(700px,86vw)]">{cerrar => <ElegirQue f={f} hoy={hoy} ciudades={ciudades} onCambio={x => { pone(x); cerrar(); }} />}</Trozo>
                    <span aria-hidden className="h-8 w-px bg-hairline-strong" />
                    <Trozo titulo="Dónde" dice={f.donde} pista="Toda España" ancho="w-[360px]">{cerrar => <ElegirDonde f={f} ciudades={ciudades} onCambio={x => { pone(x); cerrar(); }} />}</Trozo>
                    <span aria-hidden className="h-8 w-px bg-hairline-strong" />
                    <Trozo titulo="Cuándo" dice={mayuscula(decirCuando(f.cuando, hoy))} pista="Cuando sea" ancho="w-[440px]" alLado>{cerrar => <ElegirCuando f={f} hoy={hoy} onCambio={x => { pone(x); cerrar(); }} />}</Trozo>
                    <button type="button" onClick={() => navigate(aDonde(f))} className={cn('pulsable ml-1 flex h-14 shrink-0 items-center gap-2 rounded-full bg-primary px-6 text-[17px] font-semibold text-primary-foreground', FOCO)}><Icono n="buscar" className="h-[22px] w-[22px]" strokeWidth={2.4} />Buscar</button>
                </div>
                <nav aria-label="Qué se puede pedir" className="mx-auto mt-10 flex max-w-[1120px] justify-between gap-1 lg:mt-12">
                    {FILA.map(x => (
                        <Link key={x.id} to={x.a} className={cn('group flex min-w-0 flex-1 flex-col items-center gap-2 rounded-2xl py-2', FOCO)}>
                            <img src={x.objeto} alt="" decoding="async" draggable={false} className="h-[68px] w-[68px] object-contain transition-transform duration-300 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.06] motion-reduce:transform-none lg:h-[84px] lg:w-[84px]" />
                            <span className="whitespace-nowrap text-[15px] font-semibold text-foreground lg:text-[16px]">{x.nombre}</span>
                        </Link>
                    ))}
                </nav>
            </div>
        </div>
    );
}

function Trozo({ titulo, dice, pista, className, ancho, alLado, children }: { titulo: string; dice: string; pista: string; className?: string; ancho: string; alLado?: boolean; children: (cerrar: () => void) => ReactNode }) {
    return (
        <Elige titulo={titulo} ancho={ancho} alLado={alLado} className={cn('min-w-0 flex-1', className)} boton={b => (
            <button type="button" id={b.id} onClick={b.onClick} aria-haspopup="dialog" aria-expanded={b.abierto} className={cn('flex h-14 w-full flex-col justify-center rounded-full px-6 text-left', b.abierto ? 'bg-fill-strong' : 'hover:bg-fill', FOCO)}>
                <span className="text-[13px] font-semibold leading-tight text-foreground">{titulo}</span>
                <span className={cn('w-full truncate text-[16px] leading-tight', dice ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{dice || pista}</span>
            </button>
        )}>{children}</Elige>
    );
}
