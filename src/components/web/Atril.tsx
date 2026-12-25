import { useEffect, useMemo, useRef, useState } from 'react';
import { enEstrofas, enPalabras, nombreMarca, type Linea, type OpcionesNombre } from '../../lib/acordes';
import { menosMovimiento } from '../../lib/web/calma';
import { CANCION, enTono } from '../../lib/web/musicos';
import { Mas, Pausa, Seguir } from './Iconos';

const ESTROFAS = enEstrofas(CANCION.lineas);

/** Un acorde que se da la vuelta al cambiar de tono */
const Acorde = ({ n }: { n: string }) => <b key={n} className="at-acorde">{n}</b>;

function Renglon({ l, o, solo }: { l: Linea; o: OpcionesNombre; solo: boolean }) {
    if (l.tipo === 'seccion') return <p className="at-parte">{l.texto}</p>;
    if (l.tipo === 'acordes') return <p className="at-fila">{l.marcas.map((m, k) => <Acorde key={k} n={nombreMarca(m, o)} />)}</p>;
    if (l.tipo === 'mixta') {
        if (solo) return <p className="at-fila">{l.trozos.flatMap((t, k) => (t.marca ? [<Acorde key={k} n={nombreMarca(t.marca, o)} />] : []))}</p>;
        return (
            <p className="at-verso">
                {enPalabras(l.trozos).map((palabra, k) => (
                    <span key={k} className="at-palabra">{palabra.map((t, j) => t.marca
                        ? <span key={j} className="at-silaba"><Acorde n={nombreMarca(t.marca, o)} />{t.texto || ' '}</span>
                        : <span key={j} className="at-suelta">{t.texto}</span>)}</span>
                ))}
            </p>
        );
    }
    return l.tipo === 'letra' && !solo ? <p className="at-verso">{l.texto}</p> : null;
}

const Rayitas = ({ sin }: { sin: boolean }) => (
    <svg aria-hidden viewBox="0 0 26 20" className={`at-rayitas ${sin ? 'at-sin' : ''}`}>{[5, 9, 13, 17].map((h, i) => <rect key={h} x={1 + i * 6.300} y={19 - h} width="4.200" height={h} rx="1.200" style={{ transitionDelay: `${(3 - i) * 70}ms` }} />)}</svg>
);

/** El cancionero de verdad (src/lib/acordes.ts), en un atril: se cambia de tono, se queda en acordes,
 *  baja solo y se le quita la cobertura, que es como se toca en un sótano */
export function Atril() {
    const [semis, setSemis] = useState(0), [solo, setSolo] = useState(false), [sin, setSin] = useState(false), [baja, setBaja] = useState(false);
    const hoja = useRef<HTMLDivElement>(null);
    const { nombre, opciones } = useMemo(() => enTono(semis), [semis]);
    const letra = useMemo(() => ESTROFAS.map((e, i) => (
        <div key={i} className={`at-estrofa ${e[0].tipo === 'seccion' && /estribillo/i.test(e[0].texto) ? 'at-estribillo' : ''}`}>{e.map((l, j) => <Renglon key={j} l={l} o={opciones} solo={solo} />)}</div>
    )), [opciones, solo]);

    // «Auto»: la hoja baja sola y, al llegar abajo, vuelve arriba
    useEffect(() => {
        const el = hoja.current;
        if (!baja || !el) return;
        let marco = 0, antes = performance.now(), y = el.scrollTop, espera = 0;
        const paso = (t: number) => {
            const tope = el.scrollHeight - el.clientHeight, dt = Math.min(60, t - antes);
            antes = t;
            if (y >= tope - 0.5) { espera += dt; if (espera > 1400) { y = 0; espera = 0; el.scrollTo({ top: 0, behavior: menosMovimiento() ? 'auto' : 'smooth' }); antes = t + 700; } } else { y += dt * 0.022; el.scrollTop = y; }
            marco = requestAnimationFrame(paso);
        };
        marco = requestAnimationFrame(paso);
        return () => cancelAnimationFrame(marco);
    }, [baja]);

    const mueve = (d: number) => setSemis(s => (s + d + 18) % 12 - 6);
    return (
        <section aria-labelledby="t-atril" className={`atril ${sin ? 'at-sotano en-oscuro' : ''}`}>
            <div aria-hidden className="at-luz" />
            <div className="ancho at-caja">
                <div className="at-texto" data-entra>
                    <h2 id="t-atril" className="titular titular-2">Tus canciones,<br />en tu tono.</h2>
                    <p className="bajada mt-5 max-w-[24em]">Pegas la letra con acordes de donde la tengas y queda limpia. La subes, la bajas, y en el bolo va sola. Pruébalo con esta.</p>
                    <div className="at-mandos">
                        <div className="at-mando" role="group" aria-label="Tono">
                            <button type="button" onClick={() => mueve(-1)} aria-label="Bajar medio tono"><svg aria-hidden viewBox="0 0 24 24"><path d="M5 12h14" /></svg></button>
                            <output aria-live="polite"><small>Tono</small><b key={nombre} className="at-acorde">{nombre}</b></output>
                            <button type="button" onClick={() => mueve(1)} aria-label="Subir medio tono"><Mas /></button>
                        </div>
                        <button type="button" aria-pressed={solo} onClick={() => setSolo(!solo)} className="at-boton">Solo acordes</button>
                        <button type="button" aria-pressed={baja} onClick={() => setBaja(!baja)} className="at-boton">{baja ? <Pausa /> : <Seguir />}Auto</button>
                        <button type="button" aria-pressed={sin} onClick={() => setSin(!sin)} className="at-boton at-cobertura"><Rayitas sin={sin} />{sin ? 'Sin cobertura' : 'Quitar la cobertura'}</button>
                    </div>
                    <p aria-live="polite" className="at-nota">{sin ? <><b>Y sigue ahí.</b> Tus canciones se guardan en el móvil: en un sótano, en la sierra o en la furgo.</> : <>Va sin cuenta. <a href="/cancionero" className="enlace">Abrir el cancionero</a></>}</p>
                </div>
                <div className="at-mueble">
                    <div className="at-hoja">
                        <p className="at-titulo"><span>Salitre</span><small>{nombre} · 104 bpm</small></p>
                        <div ref={hoja} className="at-letra" tabIndex={0} role="region" aria-label="Letra y acordes de «Salitre», una canción de ejemplo" onPointerDown={() => setBaja(false)}>{letra}</div>
                    </div>
                    <span aria-hidden className="at-repisa" /><span aria-hidden className="at-pie" />
                </div>
            </div>
        </section>
    );
}
