import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cuelgaDe, giroDe, PAPELES_COLOR, type ColorPapel } from '../../lib/carteles';
import { leerFotos, type Foto } from '../../lib/fotos';
import { enTexto } from '../../lib/portada';
import { conPuntos } from '../../lib/texto';
import { cn } from '../../lib/utils';
import type { DetallesBolo } from '../../types';
import { DESPLAZAMIENTO_BOLO, ESPACIO_BOLO, SONIDO_BOLO } from '../../pages/events/publish/opciones';
import { Redondel } from '../muro/Redondel';

// Lo que se puede añadir después de la frase. Nada de esto hace falta para colgarlo.

/** Una hoja rayada para contarlo a mano. Crece con lo que se escribe */
export function Cuartilla({ titulo, valor, ejemplo, max = 1200, alEscribir }: { titulo: string; valor: string; ejemplo: string; max?: number; alEscribir: (t: string) => void }) {
    const campo = useRef<HTMLTextAreaElement>(null);
    useLayoutEffect(() => {
        const c = campo.current;
        if (!c) return;
        const ajusta = () => { c.style.height = 'auto'; c.style.height = `${c.scrollHeight}px`; };
        ajusta();
        // La letra a mano llega después y mide otra cosa
        void document.fonts?.ready.then(ajusta);
    }, [valor]);
    return (
        <label className="cuartilla">
            <span className="cuartilla-titulo">{titulo}</span>
            <textarea ref={campo} value={valor} onChange={e => alEscribir(e.target.value.slice(0, max))} rows={3} placeholder={ejemplo} />
        </label>
    );
}

const NOMBRE_COLOR: Record<ColorPapel, string> = { amarillo: 'Amarillo', azul: 'Azul', coral: 'Coral', verde: 'Verde', crema: 'Crema', rosa: 'Rosa' };
/** De qué papel es el cartel: se rodea a rotulador */
export function Colores({ puesto, alElegir }: { puesto: ColorPapel; alElegir: (c: ColorPapel) => void }) {
    return (
        <div role="radiogroup" aria-label="De qué color es el papel" className="flex justify-center gap-0.5">
            {(Object.keys(PAPELES_COLOR) as ColorPapel[]).map(c => (
                <button key={c} type="button" role="radio" aria-checked={c === puesto} aria-label={NOMBRE_COLOR[c]} onClick={() => alElegir(c)} className="papelito" style={{ '--giro': `${giroDe(`${c}muestra`, 7)}deg`, '--papel-color': PAPELES_COLOR[c] } as CSSProperties}>
                    <span aria-hidden />{c === puesto && <Redondel />}
                </button>
            ))}
        </div>
    );
}

/** Las fotos de lo que se cuelga: pequeñas, pegadas debajo del papel, y un sitio para la siguiente */
export function Fotos({ fotos, cual, max = 3, alElegir, alCambiar }: { fotos: Foto[]; cual: number; max?: number; alElegir: (i: number) => void; alCambiar: (f: Foto[]) => void }) {
    const quita = (i: number) => { alCambiar(fotos.filter((_, n) => n !== i)); alElegir(0); };
    return (
        <div className="copias">
            {fotos.map((f, i) => (
                <div key={f.url} className="colgado !block" style={cuelgaDe(f.url, 3.2) as CSSProperties}>
                    <span aria-hidden className="colgado-sombra" />
                    <button type="button" aria-pressed={i === cual} aria-label={`Ver la foto ${i + 1}`} onClick={() => alElegir(i)} className="papel-foto w-full"><span className="foto"><img src={f.url} alt="" /></span></button>
                    <button type="button" aria-label={`Quitar la foto ${i + 1}`} onClick={() => quita(i)} className="quita-foto"><span aria-hidden><svg viewBox="0 0 12 12"><path d="M2.5 2.5l7 7M9.500 2.500l-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></span></button>
                </div>
            ))}
            {fotos.length > 0 && fotos.length < max && <PonerFoto alElegir={fs => alCambiar([...fotos, ...fs].slice(0, max))} varias className="otra-foto"><span className="font-mano text-[19px] leading-[0.95]">Otra foto</span></PonerFoto>}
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

// ─── Los detalles, en las mismas filas en que se leerán ──────────────────────
/** Lo que se rellena, fila a fila: igual que saldrá en su ficha */
export const Filitas = ({ children }: { children: ReactNode }) => <div className="max-w-[680px] border-t border-hairline-strong">{children}</div>;
export const Filita = ({ que, children, sinCampo }: { que: string; children: ReactNode; sinCampo?: boolean }) => {
    const nombre = 'text-[16px] leading-snug text-muted-foreground md:text-[17px]', clase = 'grid min-h-[56px] grid-cols-[112px_minmax(0,1fr)] gap-x-4 border-b border-hairline-strong md:grid-cols-[168px_minmax(0,1fr)]';
    // Lo que puede ocupar varias líneas lleva su nombre arriba, a la altura de la primera
    return sinCampo ? <div role="group" aria-label={que} className={clase}><span className={`${nombre} pt-[17px]`}>{que}</span>{children}</div>
        : <label className={`${clase} items-center focus-within:border-foreground`}><span className={nombre}>{que}</span>{children}</label>;
};
export const CAMPO_FILA = 'h-[54px] w-full min-w-0 bg-transparent text-[17px] text-foreground placeholder:text-muted-foreground/65 focus:outline-none';
export const Entre = <T extends string>({ puesta, opciones, alElegir }: { puesta?: T; opciones: { valor: T; pastilla: string }[]; alElegir: (v?: T) => void }) => (
    <div className="flex flex-wrap gap-1.5 py-2">
        {opciones.map(o => (
            <button key={o.valor} type="button" aria-pressed={puesta === o.valor} onClick={() => alElegir(puesta === o.valor ? undefined : o.valor)}
                className={cn('pulsable h-10 rounded-full px-4 text-[15px] font-semibold', puesta === o.valor ? 'bg-foreground text-background' : 'bg-fill text-foreground')}>{o.pastilla}</button>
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
