import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { enTexto } from '../../lib/dias';
import { DESPLAZAMIENTO_BOLO, ESPACIO_BOLO, SONIDO_BOLO } from '../../lib/detallesBolo';
import { leerFotos, type Foto } from '../../lib/fotos';
import { conPuntos } from '../../lib/texto';
import { cn } from '../../lib/utils';
import type { DetallesBolo } from '../../types';
import { Icono } from '../layout/iconos';
import { CAMPO_FILA, Filita } from '../ui/filitas';

// Las fotos y los detalles de lo que se publica.

/** Las fotos, en cuadros: la primera es la portada y tocando otra se pone ella */
export function Fotos({ fotos, max = 3, alCambiar }: { fotos: Foto[]; max?: number; alCambiar: (f: Foto[]) => void }) {
    return (
        <div className="grid grid-cols-3 gap-2.5">
            {fotos.map((f, i) => (
                <div key={f.url} className="relative aspect-square overflow-hidden rounded-[18px] bg-fill">
                    {i === 0 ? <img src={f.url} alt="" className="h-full w-full object-cover" />
                        : <button type="button" aria-label={`Poner la foto ${i + 1} de portada`} onClick={() => alCambiar([f, ...fotos.filter((_, n) => n !== i)])} className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground"><img src={f.url} alt="" className="h-full w-full object-cover" /></button>}
                    {i === 0 && <span className="absolute bottom-2 left-2 rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold leading-none text-[#0E0E11]">Portada</span>}
                    <button type="button" aria-label={`Quitar la foto ${i + 1}`} onClick={() => alCambiar(fotos.filter((_, n) => n !== i))} className="pulsable absolute right-0 top-0 flex h-11 w-11 items-center justify-center"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"><X className="h-4 w-4" strokeWidth={2.6} /></span></button>
                </div>
            ))}
            {fotos.length < max && (
                <PonerFoto varias alElegir={fs => alCambiar([...fotos, ...fs].slice(0, max))} className={cn('pulsable flex flex-col items-center justify-center gap-1.5 rounded-[18px] border-2 border-dashed border-foreground/20 text-[15px] font-semibold text-foreground', fotos.length ? 'aspect-square' : 'col-span-3 h-[132px]')}>
                    <Icono n="mas" className="h-7 w-7" />{fotos.length ? 'Otra' : 'Añadir fotos'}
                </PonerFoto>
            )}
        </div>
    );
}

/** Un botón que abre las fotos del móvil o del ordenador */
export function PonerFoto({ varias, className, children, alElegir }: { varias?: boolean; className?: string; children: ReactNode; alElegir: (f: Foto[]) => void }) {
    return (
        <label className={cn('cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground', className)}>
            {children}
            <input type="file" accept="image/*" multiple={varias} className="sr-only" onChange={e => { const fs = leerFotos(e.target.files); e.target.value = ''; if (fs.length) alElegir(varias ? fs : fs.slice(0, 1)); }} />
        </label>
    );
}

// ─── Los detalles ────────────────────────────────────────────────────────────
export const Entre = <T extends string>({ puesta, opciones, alElegir }: { puesta?: T; opciones: { valor: T; pastilla: string }[]; alElegir: (v?: T) => void }) => (
    <div className="flex flex-wrap gap-2 py-2">
        {opciones.map(o => (
            <button key={o.valor} type="button" aria-pressed={puesta === o.valor} onClick={() => alElegir(puesta === o.valor ? undefined : o.valor)}
                className={cn('pulsable h-10 rounded-full px-4 text-[15px] font-semibold', puesta === o.valor ? 'bg-foreground text-background' : 'bg-background text-foreground')}>{o.pastilla}</button>
        ))}
    </div>
);

type Texto = 'formato' | 'duracion' | 'repertorio' | 'escenario' | 'parking' | 'comida' | 'pago' | 'lugar';
export function Detalles({ d, dia, hoy, alCambiar }: { d: DetallesBolo; dia: string; hoy: Date; alCambiar: (d: DetallesBolo) => void }) {
    // Lo vacío no se guarda: la clave se quita
    const pon = <K extends keyof DetallesBolo>(k: K, v: DetallesBolo[K] | undefined) => { const n = { ...d }; if (v === undefined || v === '') delete n[k]; else n[k] = v; alCambiar(n); };
    const texto = (k: Texto, que: string, ejemplo: string) => <Filita key={k} que={que}><input value={d[k] ?? ''} onChange={e => pon(k, e.target.value)} placeholder={ejemplo} maxLength={80} className={CAMPO_FILA} /></Filita>;
    return (
        <>
            {texto('lugar', 'El sitio', 'Masía Can Ribes')}
            {texto('duracion', 'Cuánto se toca', '2 pases de 45 minutos')}
            {texto('formato', 'Cuántos son', 'De 3 a 5 músicos')}
            {texto('repertorio', 'Repertorio', 'Versiones conocidas')}
            <Filita que="Llegada y prueba"><input type="time" value={d.llegada ?? ''} onChange={e => pon('llegada', e.target.value || undefined)} className={CAMPO_FILA} /></Filita>
            <Filita que="Sonido" sinCampo><Entre puesta={d.sonido} opciones={SONIDO_BOLO} alElegir={v => pon('sonido', v)} /></Filita>
            <Filita que="Dónde se toca" sinCampo><Entre puesta={d.espacio} opciones={ESPACIO_BOLO} alElegir={v => pon('espacio', v)} /></Filita>
            {texto('escenario', 'Escenario', 'Sí, de 6 por 4 metros')}
            <Filita que="Cuánta gente"><input inputMode="numeric" value={d.invitados ? conPuntos(d.invitados) : ''} onChange={e => pon('invitados', Number(e.target.value.replace(/\D/g, '')) || undefined)} placeholder="120" className={CAMPO_FILA} /></Filita>
            {texto('parking', 'Aparcar y cargar', 'En la puerta')}
            {texto('comida', 'Comida', 'Cena para la banda')}
            {texto('pago', 'Cómo se paga', 'Transferencia al acabar')}
            <Filita que="Desplazamiento" sinCampo><Entre puesta={d.desplazamiento} opciones={DESPLAZAMIENTO_BOLO.filter(o => o.valor !== 'no_aplica')} alElegir={v => pon('desplazamiento', v)} /></Filita>
            <Filita que="Se cierra el"><input type="date" min={enTexto(hoy)} max={dia || undefined} value={d.cierra ?? ''} onChange={e => pon('cierra', e.target.value || undefined)} className={CAMPO_FILA} /></Filita>
        </>
    );
}
