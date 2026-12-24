import type { CSSProperties } from 'react';
import { giroDe } from '../../lib/carteles';
import { elDiaDe, type Hoja } from '../../lib/hojas';
import { dia, enTexto } from '../../lib/portada';
import { Redondel } from './Redondel';

const corto = (d: Date, que: 'weekday' | 'month') => d.toLocaleDateString('es-ES', { [que]: 'short' }).replace('.', '');

/** Hojas de calendario clavadas en la pared: se rodea con el rotulador el día por el que se pregunta */
export function Taco({ hojas, elegida, hoy, titulo, alElegir }: {
    hojas: Hoja[]; elegida: string; hoy: Date; titulo: string;
    /** Con '' se borra el redondel */
    alElegir: (fecha: string) => void;
}) {
    // «Otro día» se cuelga como una hoja más, en su sitio del calendario
    const todas = !elegida || hojas.some(h => h.fecha === elegida) ? hojas : [...hojas, { fecha: elegida }].sort((a, b) => a.fecha.localeCompare(b.fecha));
    return (
        <section aria-label={titulo} className="mt-9 md:mt-10">
            <h2 className="font-mano text-[27px] leading-none text-foreground md:text-[31px]">{titulo}</h2>
            <div className="hojas">
                {todas.map(h => {
                    const d = dia(h.fecha), va = h.fecha === elegida, no = h.estado === 'ocupado', nota = h.tuya ?? (no ? 'ya tiene bolo' : h.estado === 'libre' ? 'libre' : '');
                    return (
                        <button key={h.fecha} type="button" aria-pressed={va} disabled={no} onClick={() => alElegir(va ? '' : h.fecha)}
                            aria-label={[elDiaDe(h.fecha), nota].filter(Boolean).join(', ')} className={`hoja-dia ${no ? 'es-no' : ''}`} style={{ '--giro': `${giroDe(`${h.fecha}h`, 1.7)}deg` } as CSSProperties}>
                            <span className="hoja-papel"><span>{corto(d, 'weekday')}</span><b>{d.getDate()}</b><span>{corto(d, 'month')}</span>{va && <Redondel />}</span>
                            {nota && <span className="hoja-nota">{nota}</span>}
                        </button>
                    );
                })}
                <label className="hoja-dia es-otra" style={{ '--giro': '1.3deg' } as CSSProperties}>
                    <span className="hoja-papel"><span className="font-mano text-[21px] leading-[0.95]">Otro día</span></span>
                    <input type="date" aria-label="Otro día" min={enTexto(hoy)} value="" onClick={e => { try { e.currentTarget.showPicker?.(); } catch { /* el navegador abre el suyo */ } }} onChange={e => { if (e.target.value) alElegir(e.target.value); }} />
                </label>
            </div>
        </section>
    );
}
