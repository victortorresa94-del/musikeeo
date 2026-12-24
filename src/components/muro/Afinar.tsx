import { useMemo, useState, type ReactNode } from 'react';
import * as Slider from '@radix-ui/react-slider';
import { SlidersHorizontal } from 'lucide-react';
import { useDesplegable } from '../../hooks/useDesplegable';
import { useMedia } from '../../hooks/useMedia';
import { CLASES, cuantosPuestos, ESTADOS, EXTRAS, FORMACIONES, ORDENES, SIN_AFINAR, TIPOS, type Afinado, type Facetas } from '../../lib/afinar';
import { cn } from '../../lib/utils';
import { precioBolo } from '../bolos/tablon';
import { BotonHoja, Hoja } from '../cancionero/Hoja';

// Apretar un poco más lo que pide la frase: precio, estilo, cuántos sois, estado… En el ordenador
// cambia el muro mientras se toca; en el móvil, en una hoja que dice cuántos quedan.

const Opcion = ({ puesta, onClick, children }: { puesta: boolean; onClick: () => void; children: ReactNode }) => (
    <button type="button" aria-pressed={puesta} onClick={onClick} className={cn('pulsable h-10 shrink-0 rounded-full px-4 text-[15px] font-semibold', puesta ? 'bg-foreground text-background' : 'bg-fill text-foreground')}>{children}</button>
);
const Bloque = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
    <section aria-label={titulo}>
        <h3 className="text-[17px] font-bold text-foreground">{titulo}</h3>
        <div className="mt-2.5 flex flex-wrap gap-2">{children}</div>
    </section>
);
const cambia = <T,>(xs: T[], x: T) => xs.includes(x) ? xs.filter(y => y !== x) : [...xs, x];

/** El rango de precio, con lo que cuesta de verdad lo que hay */
function Precio({ precios, a, onCambio }: { precios: number[]; a: Afinado; onCambio: (a: Afinado) => void }) {
    const tope = Math.max(...precios), paso = tope > 1000 ? 50 : tope > 100 ? 10 : 1;
    const lo = Math.floor(Math.min(...precios) / paso) * paso, hi = Math.ceil(tope / paso) * paso;
    const v: [number, number] = [Math.max(lo, Math.min(a.min ?? lo, hi)), Math.min(hi, Math.max(a.max ?? hi, lo))];
    const barras = useMemo(() => {
        const c = Array<number>(20).fill(0);
        precios.forEach(p => { c[Math.min(19, Math.floor((p - lo) / (hi - lo || 1) * 20))]++; });
        const m = Math.max(...c, 1);
        return c.map(n => n / m);
    }, [precios, lo, hi]);
    const mango = 'block h-7 w-7 rounded-full border border-hairline-strong bg-background shadow-e2 focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 dark:bg-foreground';
    return (
        <section aria-label="Precio">
            <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[17px] font-bold text-foreground">Precio</h3>
                <p className="text-[15px] font-semibold tabular-nums text-foreground">{precioBolo(v[0] || 1)} a {precioBolo(v[1])}</p>
            </div>
            <svg viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden className="mt-3 block h-10 w-full px-3.5">
                {barras.map((h, i) => {
                    const alto = h ? 5 + h * 21 : 1.4, dentro = lo + (hi - lo) * (i + 1) / 20 >= v[0] && lo + (hi - lo) * i / 20 <= v[1];
                    return <rect key={i} x={i * 5 + 0.6} y={26 - alto} width={3.8} height={alto} rx={0.8} className={dentro ? 'fill-foreground/55' : 'fill-foreground/15'} />;
                })}
            </svg>
            <Slider.Root className="relative flex h-8 touch-none select-none items-center" min={lo} max={hi} step={paso} value={v} minStepsBetweenThumbs={1} aria-label="Precio"
                onValueChange={([x, y]) => onCambio({ ...a, min: x > lo ? x : null, max: y < hi ? y : null })}>
                <Slider.Track className="relative h-1 grow rounded-full bg-fill-strong"><Slider.Range className="absolute h-full rounded-full bg-foreground" /></Slider.Track>
                <Slider.Thumb aria-label="Precio mínimo" className={mango} /><Slider.Thumb aria-label="Precio máximo" className={mango} />
            </Slider.Root>
        </section>
    );
}

function Cuerpo({ fac, a, onCambio }: { fac: Facetas; a: Afinado; onCambio: (a: Afinado) => void }) {
    const pone = (x: Partial<Afinado>) => onCambio({ ...a, ...x });
    // Lo puesto que ya no está entre lo que hay también se ve, para poder quitarlo
    const con = (hay: string[], puestos: string[]) => [...hay, ...puestos.filter(p => !hay.includes(p))];
    const lista = (titulo: string, hay: string[], campo: 'estilos' | 'ideal' | 'servicios' | 'trae') => con(hay, a[campo]).length > 1 && (
        <Bloque titulo={titulo}>{con(hay, a[campo]).map(x => <Opcion key={x} puesta={a[campo].includes(x)} onClick={() => pone({ [campo]: cambia(a[campo], x) })}>{x}</Opcion>)}</Bloque>
    );
    return (
        <div className="space-y-6">
            {fac.ordenes.length > 1 && <Bloque titulo="Primero">{ORDENES.filter(o => fac.ordenes.includes(o.id)).map(o => <Opcion key={o.id} puesta={a.orden === o.id} onClick={() => pone({ orden: o.id })}>{o.nombre}</Opcion>)}</Bloque>}
            {new Set(fac.precios).size > 2 && <Precio precios={fac.precios} a={a} onCambio={onCambio} />}
            {fac.clases.length > 1 && <Bloque titulo="Para">{CLASES.filter(c => fac.clases.includes(c.id)).map(c => <Opcion key={c.id} puesta={a.clase === c.id} onClick={() => pone({ clase: a.clase === c.id ? null : c.id })}>{c.nombre}</Opcion>)}</Bloque>}
            {fac.tipos.length > 1 && <Bloque titulo="Cómo">{TIPOS.filter(t => fac.tipos.includes(t.id)).map(t => <Opcion key={t.id} puesta={a.tipo === t.id} onClick={() => pone({ tipo: a.tipo === t.id ? null : t.id })}>{t.nombre}</Opcion>)}</Bloque>}
            {fac.formaciones.length > 1 && <Bloque titulo="Cuántos tocan">{FORMACIONES.filter(x => fac.formaciones.includes(x.id)).map(x => <Opcion key={x.id} puesta={a.musicos === x.id} onClick={() => pone({ musicos: a.musicos === x.id ? null : x.id })}>{x.nombre}</Opcion>)}</Bloque>}
            {lista('Estilo', fac.estilos, 'estilos')}
            {lista('Qué hace', fac.servicios, 'servicios')}
            {lista('Qué lleva', fac.trae, 'trae')}
            {fac.estados.length > 1 && <Bloque titulo="Cómo está">{ESTADOS.filter(e => fac.estados.includes(e.id)).map(e => <Opcion key={e.id} puesta={a.estado.includes(e.id)} onClick={() => pone({ estado: cambia(a.estado, e.id) })}>{e.nombre}</Opcion>)}</Bloque>}
            {(fac.extras.length > 0 || fac.urge) && (
                <Bloque titulo="Además">
                    {EXTRAS.filter(e => fac.extras.includes(e.id)).map(e => <Opcion key={e.id} puesta={a.extras.includes(e.id)} onClick={() => pone({ extras: cambia(a.extras, e.id) })}>{e.nombre}</Opcion>)}
                    {fac.urge && <Opcion puesta={a.urge} onClick={() => pone({ urge: !a.urge })}>Solo lo que urge</Opcion>}
                </Bloque>
            )}
            {lista('Va bien para', fac.ideal, 'ideal')}
        </div>
    );
}

export function Afinar({ fac, a, contar, onCambio }: { fac: Facetas; a: Afinado; contar: (a: Afinado) => number; onCambio: (a: Afinado) => void }) {
    const { abierto, cerrar, alternar, caja } = useDesplegable();
    const grande = useMedia('(min-width: 768px)'), n = cuantosPuestos(a);
    return (
        <div ref={caja} className="relative shrink-0">
            <button type="button" aria-haspopup="dialog" aria-expanded={abierto} onClick={alternar} aria-label={n ? `Afinar, ${n} puestos` : 'Afinar'}
                className={cn('pulsable flex h-11 items-center gap-2 rounded-full text-[17px] font-semibold text-foreground md:text-[18px]', n ? 'bg-foreground px-4 text-background' : 'max-md:w-11 max-md:justify-center')}>
                <SlidersHorizontal className="h-5 w-5" strokeWidth={2.4} /><span className={cn(!n && 'max-md:hidden')}>{n || 'Afinar'}</span>
            </button>
            {abierto && grande && (
                <div role="dialog" aria-label="Afinar" className="absolute right-0 top-[calc(100%+10px)] z-30 max-h-[min(660px,calc(100vh-270px))] w-[430px] overflow-y-auto overscroll-contain rounded-[26px] border border-hairline bg-sheet p-6 shadow-e3">
                    <Cuerpo fac={fac} a={a} onCambio={onCambio} />
                    {n > 0 && <button type="button" onClick={() => onCambio({ ...SIN_AFINAR, orden: a.orden })} className="mt-5 min-h-[44px] text-[16px] font-semibold text-foreground underline decoration-foreground/25 decoration-2 underline-offset-[5px]">Quitarlo todo</button>}
                </div>
            )}
            {!grande && <EnHoja key={String(abierto)} abierta={abierto} fac={fac} a={a} contar={contar} onCerrar={cerrar} onCambio={x => { onCambio(x); cerrar(); }} />}
        </div>
    );
}

/** En el móvil el muro queda detrás: se prueba aquí y se dice cuántos quedan antes de verlo */
function EnHoja({ abierta, fac, a, contar, onCerrar, onCambio }: { abierta: boolean; fac: Facetas; a: Afinado; contar: (a: Afinado) => number; onCerrar: () => void; onCambio: (a: Afinado) => void }) {
    const [borrador, setBorrador] = useState(a), n = abierta ? contar(borrador) : 0;
    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} titulo="Afinar" izquierda={cuantosPuestos(borrador) > 0 && <BotonHoja onClick={() => setBorrador({ ...SIN_AFINAR, orden: borrador.orden })}>Quitar</BotonHoja>}
            pie={<button type="button" disabled={!n} onClick={() => onCambio(borrador)} className="pulsable h-[52px] w-full rounded-full bg-primary text-[17px] font-semibold text-primary-foreground disabled:opacity-50">{n ? `Ver ${n}` : 'No queda nada con eso'}</button>}>
            <div className="px-5 pb-6 pt-2"><Cuerpo fac={fac} a={borrador} onCambio={setBorrador} /></div>
        </Hoja>
    );
}
