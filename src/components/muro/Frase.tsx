import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { faltaDe } from '../../config/faltas';
import { useDesplegable } from '../../hooks/useDesplegable';
import { useMedia } from '../../hooks/useMedia';
import { anchoFrase } from '../../lib/carteles';
import { decirCuando, type Frase } from '../../lib/frase';
import { rasgado } from '../../lib/rasgado';
import { cn } from '../../lib/utils';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { ElegirCuando, ElegirDonde, ElegirQue } from '../tarjetas/Elegir';

const FORMAS = [3, 17, 29].map(s => rasgado(s, { arriba: 6, abajo: 7, izquierda: 7, derecha: 8 }, { ancho: 30, alto: 7 }));

/** Un trozo de papel con lo que has pedido: se toca y se cambia */
export function Tira({ id, que, texto, forma, giro, vacia, ahora, encaja, ancho, alLado, children }: {
    /** El de su botón, para poder abrirla desde fuera */
    id?: string;
    que: string; texto: string; forma: number; giro: number; vacia?: boolean;
    /** La que toca rellenar: en papel amarillo */
    ahora?: boolean;
    /** Si el texto no cabe en un renglón, la letra se encoge */
    encaja?: boolean;
    /** El ancho del panel en el ordenador */
    ancho: string; alLado?: boolean; children: (cerrar: () => void) => ReactNode;
}) {
    const { abierto, cerrar, alternar, caja } = useDesplegable<HTMLSpanElement>();
    const grande = useMedia('(min-width: 768px)');
    const panel = useRef<HTMLDivElement>(null), suyo = useId(), boton = id ?? suyo;
    useEffect(() => {
        if (!abierto || !grande) return;
        const p = panel.current;
        (p?.querySelector<HTMLElement>('input[data-primero]') ?? p?.querySelector<HTMLElement>('[aria-selected=true]') ?? p?.querySelector<HTMLElement>('[role=option]'))?.focus({ preventScroll: true });
    }, [abierto, grande]);
    // Que se vea entero: si se sale por la derecha se corre, y si queda por debajo se baja hasta él
    useLayoutEffect(() => {
        const p = panel.current;
        if (!abierto || !grande || !p) return;
        const sobra = p.getBoundingClientRect().right - (document.documentElement.clientWidth - 20);
        if (sobra > 0) p.style.marginLeft = `${-sobra}px`;
        p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, [abierto, grande]);
    // Al elegir, el foco vuelve al papel que se ha tocado
    const elegido = () => { cerrar(); requestAnimationFrame(() => document.getElementById(boton)?.focus({ preventScroll: true })); };
    return (
        <span ref={caja} className={cn('relative', encaja && 'max-w-full', abierto ? 'z-30' : 'z-10')}>
            <button key={encaja ? undefined : texto} id={boton} type="button" aria-haspopup="dialog" aria-expanded={abierto} aria-label={`${que}: ${texto}. Cambiar`} onClick={alternar}
                className={cn('tira-muro', vacia && 'es-vacia', ahora && 'es-ahora', encaja && 'que-quepa')} style={{ '--giro': `${giro}deg`, ...(encaja ? { '--largo': ((anchoFrase(texto) + BORDE) * 1.03).toFixed(2) } : {}) } as CSSProperties}>
                <span aria-hidden className="trozo"><span style={{ clipPath: FORMAS[forma % FORMAS.length] }} /></span>
                {texto}
                <svg viewBox="0 0 20 20" aria-hidden><path d="M3 7l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            {abierto && grande && (
                <div ref={panel} role="dialog" aria-label={que} onKeyDown={flechas}
                    className={cn('absolute top-[calc(100%+12px)] z-30 scroll-mb-6 whitespace-normal rounded-[26px] border border-hairline bg-sheet p-4 font-sans text-[16px] font-medium leading-normal text-foreground shadow-e3 max-h-[min(640px,calc(100vh-230px))] overflow-y-auto overscroll-contain', alLado ? 'right-0' : 'left-0')} style={{ width: ancho }}>
                    {children(elegido)}
                </div>
            )}
            {!grande && <Hoja abierta={abierto} onCerrar={cerrar} titulo={que} derecha={<BotonHoja fuerte onClick={cerrar}>Listo</BotonHoja>}><div className="px-4 pb-6 pt-1">{children(cerrar)}</div></Hoja>}
        </span>
    );
}

/** Las flechas van de una opción a otra: a los lados, la siguiente; arriba y abajo, la de esa columna */
function flechas(e: KeyboardEvent<HTMLElement>) {
    const lado = { ArrowRight: 1, ArrowLeft: -1 }[e.key], alto = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    const esCampo = (e.target as HTMLElement).tagName === 'INPUT';
    if ((!lado && !alto) || (lado && esCampo)) return;
    const todas = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=option]')], aqui = todas.indexOf(document.activeElement as HTMLElement);
    if (!todas.length) return;
    e.preventDefault();
    if (aqui < 0) { todas[0].focus(); return; }
    if (lado) { todas[(aqui + lado + todas.length) % todas.length].focus(); return; }
    const r = todas[aqui].getBoundingClientRect();
    const cerca = todas.map(o => ({ o, q: o.getBoundingClientRect() })).filter(({ q }) => alto! > 0 ? q.top > r.top + 4 : q.top < r.top - 4)
        .sort((a, b) => (Math.abs(a.q.top - r.top) + Math.abs(a.q.left - r.left) * 2) - (Math.abs(b.q.top - r.top) + Math.abs(b.q.left - r.left) * 2))[0];
    cerca?.o.focus();
}

const HUECO = 0.21, BORDE = 0.6 + 0.15 + 0.3;       // los mismos números que .frase-linea y .tira-muro en muro.css

/** «Me falta [un bajista] para [el sábado] en [Girona]»: el título del muro es su buscador */
export function FraseMuro({ f, hoy, ciudades, onCambio }: { f: Frase; hoy: Date; ciudades: string[]; onCambio: (f: Frase) => void }) {
    const falta = faltaDe(f.falta), verbo = falta?.nombre === 'altavoces' ? 'Me faltan' : 'Me falta';
    const que = [falta?.nombre, f.q].filter(Boolean).join(' ') || 'algo', cuando = decirCuando(f.cuando, hoy) || 'cuando sea', donde = f.donde || 'donde sea';
    const tira = (t: string) => anchoFrase(t) + BORDE;
    const w1 = anchoFrase(verbo) + HUECO + tira(que);
    const w2 = (f.cuando ? anchoFrase('para') + HUECO : 0) + tira(cuando) + HUECO + (f.donde ? anchoFrase('en') + HUECO : 0) + tira(donde);
    // Un pelo de más: los papeles van torcidos
    const medidas = { '--w1': (w1 * 1.012).toFixed(2), '--w2': (w2 * 1.012).toFixed(2), '--w': ((w1 + HUECO + w2) * 1.012).toFixed(2) } as CSSProperties;
    return (
        <h1 className="frase-muro relative z-20" style={medidas}>
            <span className="frase-lineas">
                <span className="frase-linea">
                    <span>{verbo}</span>
                    <Tira que="Qué te falta" texto={que} forma={0} giro={-1.1} vacia={!f.falta && !f.q} ancho="min(700px, 86vw)">{cerrar => <ElegirQue f={f} hoy={hoy} ciudades={ciudades} onCambio={x => { onCambio(x); cerrar(); }} />}</Tira>
                </span>
                <span className="frase-linea">
                    {f.cuando && <span>para</span>}
                    <Tira que="Cuándo" texto={cuando} forma={1} giro={0.9} vacia={!f.cuando} ancho="min(440px, 86vw)">{cerrar => <ElegirCuando f={f} hoy={hoy} onCambio={x => { onCambio(x); cerrar(); }} />}</Tira>
                    {f.donde && <span>en</span>}
                    <Tira que="Dónde" texto={donde} forma={2} giro={-0.7} vacia={!f.donde} ancho="min(360px, 86vw)" alLado>{cerrar => <ElegirDonde f={f} ciudades={ciudades} onCambio={x => { onCambio(x); cerrar(); }} />}</Tira>
                </span>
            </span>
        </h1>
    );
}
