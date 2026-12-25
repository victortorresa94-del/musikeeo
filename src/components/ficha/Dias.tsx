import { useEffect, useRef } from 'react';
import { dia, enTexto } from '../../lib/dias';
import { elDiaDe, type Hoja } from '../../lib/hojas';
import { cn } from '../../lib/utils';
import { Icono } from '../layout/iconos';

const corto = (d: Date, que: 'weekday' | 'month') => d.toLocaleDateString('es-ES', { [que]: 'short' }).replace('.', '');
const CASILLA = 'pulsable relative flex h-[88px] w-[68px] shrink-0 flex-col items-center justify-center rounded-[18px] text-center';

/** «¿Para cuándo?»: los días por los que tiene sentido preguntar, y cualquier otro */
export function Dias({ hojas, elegida, hoy, titulo, reja, alElegir }: {
    hojas: Hoja[]; elegida: string; hoy: Date; titulo: string;
    /** En cuadrícula y no en una fila que se desliza */
    reja?: boolean;
    /** Con '' se quita */
    alElegir: (fecha: string) => void;
}) {
    // «Otro día» entra como uno más, en su sitio del calendario
    const todas = !elegida || hojas.some(h => h.fecha === elegida) ? hojas : [...hojas, { fecha: elegida }].sort((a, b) => a.fecha.localeCompare(b.fecha));
    const notas = todas.map(h => ({ h, no: h.estado === 'ocupado', nota: h.tuya ? 'Tu bolo' : h.estado === 'ocupado' ? 'Ocupado' : h.estado === 'libre' ? 'Libre' : '' }));
    // La fila se abre por el día elegido, aunque quede lejos (al volver de entrar, por ejemplo)
    const fila = useRef<HTMLDivElement>(null);
    useEffect(() => { const f = fila.current, e = f?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (f && e && e.offsetLeft + e.offsetWidth > f.scrollLeft + f.clientWidth) f.scrollLeft = e.offsetLeft - (f.clientWidth - e.offsetWidth) / 2; }, []);
    return (
        <div ref={fila} role="group" aria-label={titulo} className={reja ? 'grid grid-cols-4 gap-2 [&>*]:w-auto' : 'relative -mx-5 flex gap-2.5 overflow-x-auto px-5 py-1 hide-scrollbar'}>
            {notas.map(({ h, no, nota }) => {
                const d = dia(h.fecha), va = h.fecha === elegida;
                return (
                    <button key={h.fecha} type="button" aria-pressed={va} disabled={no} onClick={() => alElegir(va ? '' : h.fecha)} aria-label={[elDiaDe(h.fecha), h.tuya ?? nota].filter(Boolean).join(', ')}
                        className={cn(CASILLA, va ? 'bg-foreground text-background' : 'bg-fill text-foreground', no && 'opacity-40')}>
                        <span className={cn('text-[13px] font-medium leading-none', !va && 'text-muted-foreground')}>{corto(d, 'weekday')}</span>
                        <span className="mt-1.5 text-[22px] font-extrabold leading-none tracking-[-0.03em]">{d.getDate()}</span>
                        <span className="mt-1 text-[13px] font-semibold leading-none">{corto(d, 'month')}</span>
                        {nota && <span className={cn('mt-1.5 text-[11px] font-semibold leading-none', va ? 'text-background/75' : nota === 'Libre' ? 'text-pastel-menta-ink' : 'text-muted-foreground')}>{nota}</span>}
                    </button>
                );
            })}
            <label className={cn(CASILLA, 'cursor-pointer bg-fill text-foreground focus-within:ring-2 focus-within:ring-foreground')}>
                <Icono n="mas" className="h-5 w-5" />
                <span className="mt-1.5 text-[13px] font-semibold leading-[1.1]">Otro día</span>
                <input type="date" aria-label="Otro día" min={enTexto(hoy)} value="" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onClick={e => { try { e.currentTarget.showPicker?.(); } catch { /* el navegador abre el suyo */ } }} onChange={e => { if (e.target.value) alElegir(e.target.value); }} />
            </label>
        </div>
    );
}
