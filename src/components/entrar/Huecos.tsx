import { useState, type CSSProperties } from 'react';
import { rodeada } from '../../lib/miFicha';
import { rasgado } from '../../lib/rasgado';
import { cn } from '../../lib/utils';
import { Redondel } from '../muro/Redondel';
import '../../entrar.css';

// Las piezas de una frase que se rellena: la del pase al hacerse la cuenta y la de tu ficha.

const FORMAS = [5, 23].map(s => rasgado(s, { arriba: 5, abajo: 6, izquierda: 7, derecha: 8 }, { ancho: 30, alto: 7 }));
/** Un hueco en el que se escribe directamente: una tira de papel */
export function TiraCampo({ que, corta, valor, ejemplo, forma, giro, ahora, max, primero, autoComplete, alEscribir }: { que: string; corta?: boolean; valor: string; ejemplo: string; forma: number; giro: number; ahora?: boolean; max: number; primero?: boolean; autoComplete: string; alEscribir: (t: string) => void }) {
    return (
        <span className={cn('tira-campo', corta && 'es-corta', ahora && 'es-ahora')} style={{ '--giro': `${giro}deg` } as CSSProperties}>
            <span aria-hidden className="trozo"><span style={{ clipPath: FORMAS[forma] }} /></span>
            <input aria-label={que} value={valor} onChange={e => alEscribir(e.target.value.slice(0, max))} placeholder={ejemplo} autoFocus={primero} autoComplete={autoComplete} autoCorrect="off" spellCheck={false} enterKeyHint="next" />
        </span>
    );
}

/** Las palabras: se rodean a rotulador, y se puede escribir una que no esté */
export function Palabras({ opciones, puestas, otra, ejemplo, alTocar }: { opciones: { dice: string; guarda: string }[]; puestas: string[]; otra?: string; ejemplo?: string; alTocar: (guarda: string) => void }) {
    const [escribe, setEscribe] = useState<string | null>(null);
    const pon = () => { const t = (escribe ?? '').trim(); setEscribe(null); if (t && !rodeada(puestas, t)) alTocar(t); };
    return (
        <>
            {opciones.map(p => {
                const on = rodeada(puestas, p.guarda);
                return <button key={p.guarda} type="button" aria-pressed={on} onClick={() => alTocar(p.guarda)} className="palabra">{p.dice}{on && <Redondel />}</button>;
            })}
            {otra && (escribe === null
                ? <button type="button" onClick={() => setEscribe('')} className="palabra es-otra">{otra}</button>
                : <input autoFocus aria-label="Qué otra cosa" value={escribe} onChange={e => setEscribe(e.target.value.slice(0, 28))} onBlur={pon} enterKeyHint="done" placeholder={ejemplo} className="palabra-campo"
                    onKeyDown={e => { if (e.key === 'Escape') setEscribe(null); if (e.key === 'Enter') { e.preventDefault(); pon(); } }} />)}
        </>
    );
}
