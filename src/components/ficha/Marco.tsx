import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFranja } from '../../hooks/useFranja';
import { useOrdenador } from '../../hooks/useMedia';
import { hayAntes } from '../../lib/historial';
import { cn } from '../../lib/utils';
import { Icono, type NombreIcono } from '../layout/iconos';
import { BarraFija } from '../ui/Escribir';

// La página de una cosa (una banda, un bolo, un anuncio): las fotos arriba, lo que hay que saber
// debajo y la acción siempre a mano. En el móvil, fija abajo; en el ordenador, en la tarjeta de al lado.

/** Un botón redondo encima de las fotos */
export const Redondo = ({ n, onClick, etiqueta, puesto }: { n: NombreIcono; onClick: () => void; etiqueta: string; puesto?: boolean }) => (
    <button type="button" onClick={onClick} aria-label={etiqueta} aria-pressed={puesto} className="pulsable flex h-11 w-11 items-center justify-center rounded-full bg-background text-foreground shadow-e2">
        <Icono n={n} lleno={puesto} className={cn('h-[23px] w-[23px]', puesto && n === 'corazon' && 'text-[#F0284A]')} />
    </button>
);
/** Lo mismo, con su nombre, en la tarjeta del ordenador */
export const ConNombre = ({ n, onClick, children, puesto }: { n: NombreIcono; onClick: () => void; children: ReactNode; puesto?: boolean }) => (
    <button type="button" onClick={onClick} aria-pressed={puesto} className="pulsable flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-fill px-4 text-[15px] font-semibold text-foreground">
        <Icono n={n} lleno={puesto} className={cn('h-[20px] w-[20px]', puesto && n === 'corazon' && 'text-[#F0284A]')} />{children}
    </button>
);

export function Marco({ fotos, cabeza, vuelve, arriba, barra, lado, abajo, ocupado, children }: {
    fotos: ReactNode;
    /** El nombre y lo que se lee de un vistazo: bajo las fotos en el móvil, al lado en el ordenador */
    cabeza?: ReactNode;
    /** A dónde se vuelve si se ha entrado por un enlace */
    vuelve: string;
    /** Los botones redondos de arriba a la derecha, en el móvil */
    arriba?: ReactNode;
    /** La acción, fija abajo en el móvil */
    barra?: ReactNode;
    /** En el ordenador, debajo de la cabeza: el precio, el día y la acción */
    lado?: ReactNode;
    /** Lo que sigue, a todo lo ancho */
    abajo?: ReactNode;
    ocupado?: boolean; children?: ReactNode;
}) {
    const navigate = useNavigate(), grande = useOrdenador(), [foto] = useFranja<HTMLDivElement>('foto');
    const volver = () => { if (hayAntes()) navigate(-1); else navigate(vuelve); };
    return (
        <article aria-busy={ocupado} className={cn('lado lg:pb-20', barra ? 'pb-[calc(7rem+env(safe-area-inset-bottom))]' : 'pb-12')}>
            <div className="sticky top-[calc(env(safe-area-inset-top)+10px)] z-20 flex h-0 items-start justify-between md:hidden">
                <button type="button" onClick={volver} aria-label="Volver" className="pulsable flex h-11 w-11 items-center justify-center rounded-full bg-background text-foreground shadow-e2"><ArrowLeft className="h-[22px] w-[22px]" strokeWidth={2.4} /></button>
                <div className="flex gap-2.5">{arriba}</div>
            </div>
            <button type="button" onClick={volver} className="mb-3 mt-4 hidden h-11 items-center gap-2 text-[16px] font-semibold text-foreground md:inline-flex"><ArrowLeft className="h-5 w-5" strokeWidth={2.4} />Volver</button>
            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-16">
                <div className="min-w-0">
                    <div ref={foto} className="max-md:-mx-4 max-md:mt-[calc(env(safe-area-inset-top)*-1)]">{fotos}</div>
                    <div className="relative max-md:-mx-4 max-md:-mt-7 max-md:rounded-t-[28px] max-md:bg-background max-md:px-4 max-md:pt-6 md:pt-8">
                        {!grande && cabeza}
                        {children}
                    </div>
                </div>
                {grande && (
                    <aside className="min-w-0"><div className="sticky top-[calc(var(--menu)+24px)] rounded-[26px] border border-hairline bg-sheet p-7 shadow-e2">{cabeza}{lado}</div></aside>
                )}
            </div>
            {abajo}
            {barra && <BarraFija hasta="lg">{barra}</BarraFija>}
        </article>
    );
}

/** El nombre de la cosa */
export const Nombre = ({ children }: { children: ReactNode }) => <h1 className="text-[28px] font-extrabold leading-[1.1] tracking-[-0.035em] text-foreground text-balance [overflow-wrap:anywhere] lg:text-[32px]">{children}</h1>;
/** El precio, en grande */
export const Precio = ({ antes, cifra, lapso, className }: { antes?: string; cifra: string; lapso?: string; className?: string }) => (
    <p className={cn('text-[30px] font-extrabold leading-none tracking-[-0.035em] text-foreground', className)}>{antes && <span className="text-[17px] font-medium tracking-normal text-muted-foreground">{antes} </span>}{cifra}{lapso && <span className="text-[17px] font-medium tracking-normal text-muted-foreground"> {lapso}</span>}</p>
);
/** Un apartado de la ficha, con su título y, a la derecha, un dato corto («3 de 4») */
export const Parte = ({ titulo, dato, children, className, id }: { titulo: string; dato?: string; children: ReactNode; className?: string; id?: string }) => (
    <section id={id} aria-label={titulo} className={cn('mt-9 md:mt-11', className)}>
        <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[21px] font-extrabold leading-tight tracking-[-0.028em] text-foreground md:text-[25px]">{titulo}</h2>
            {dato && <span className="shrink-0 text-[15px] tabular-nums text-muted-foreground md:text-[16px]">{dato}</span>}
        </div>
        {children}
    </section>
);

/** Lo que hay que saber, en filas */
export function Filas({ filas, className }: { filas: { etiqueta: string; valor: ReactNode }[]; className?: string }) {
    if (!filas.length) return null;
    return (
        <dl className={cn('divide-y divide-hairline', className)}>
            {filas.map(f => (
                <div key={f.etiqueta} className="grid grid-cols-[122px_minmax(0,1fr)] gap-x-3 py-3.5 md:grid-cols-[168px_minmax(0,1fr)]">
                    <dt className="text-[16px] leading-snug text-muted-foreground">{f.etiqueta}</dt>
                    <dd className="break-words text-[16px] font-medium leading-snug text-foreground">{f.valor}</dd>
                </div>
            ))}
        </dl>
    );
}

/** Mientras llega */
export const MarcoEnBlanco = ({ vuelve }: { vuelve: string }) => (
    <Marco vuelve={vuelve} ocupado fotos={<div className="aspect-square animate-pulse bg-fill md:aspect-auto md:h-[min(560px,60vh)] md:rounded-[24px]" />}
        cabeza={<div className="animate-pulse space-y-3"><span className="block h-8 w-[70%] rounded-full bg-fill" /><span className="block h-4 w-[45%] rounded-full bg-fill" /></div>} lado={<div className="mt-7 h-[52px] animate-pulse rounded-full bg-fill" />}>
        <div className="mt-8 animate-pulse space-y-3"><span className="block h-4 w-full rounded-full bg-fill" /><span className="block h-4 w-[86%] rounded-full bg-fill" /><span className="block h-4 w-[60%] rounded-full bg-fill" /></div>
    </Marco>
);
