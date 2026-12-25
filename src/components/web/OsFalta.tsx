import { useEffect, useRef, useState } from 'react';
import '../../escenario.css';
import type { Puesto } from '../../types/cancionero';
import { enlacePublicar } from '../../lib/web/busco';
import { menosMovimiento } from '../../lib/web/calma';
import { Tarima } from '../escenario/Tarima';
import { Tarjeta } from './Piezas';

/** Los tres que pueden. La letra del uid decide su figura, la misma en la foto y en el escenario */
const PUEDEN = [
    { uid: 't', nombre: 'Nora', zona: 'a 6 km', precio: '90 €', figura: 'bajista', fondo: 'mantequilla', medida: [504, 860] as [number, number], dice: '¡Voy!', tarda: 1500 },
    { uid: 'p', nombre: 'Pau', zona: 'a 11 km', precio: '100 €', figura: 'bajista-2', fondo: 'cielo', medida: [513, 860] as [number, number], dice: 'Ya toco', tarda: 900 },
    { uid: 'l', nombre: 'Leo', zona: 'a 14 km', precio: '80 €', figura: 'bajista-3', fondo: 'rosa', medida: [499, 860] as [number, number], dice: 'Estoy fuera', tarda: 2100 },
];
const BANDA: Puesto[] = [{ papel: 'voz', uid: 'r', estado: 'listo' }, { papel: 'guitarra', uid: 'w', estado: 'listo' }, { papel: 'bateria', uid: 'r', estado: 'listo' }];

/** «Os falta bajo»: el hueco con el foco encendido, los tres que tocan eso cerca, y un toque para
 *  preguntarles a la vez. Es lo que hace la app en Mis bolos, en corto */
export function OsFalta() {
    const [paso, setPaso] = useState<0 | 1 | 2>(0), [dichos, setDichos] = useState<string[]>([]);
    const relojes = useRef<number[]>([]);
    const para = () => { relojes.current.forEach(clearTimeout); relojes.current = []; };
    useEffect(() => para, []);
    const pregunta = () => {
        para();
        const ya = menosMovimiento();
        setPaso(1); setDichos(ya ? PUEDEN.map(x => x.uid) : []);
        if (ya) return setPaso(2);
        relojes.current = [
            ...PUEDEN.map(x => window.setTimeout(() => setDichos(d => [...d, x.uid]), x.tarda)),
            window.setTimeout(() => setPaso(2), 2300),
        ];
    };
    const otraVez = () => { para(); setPaso(0); setDichos([]); };
    const nora = PUEDEN[0], puestos: Puesto[] = [...BANDA, paso === 2 ? { papel: 'bajo', uid: 't', nombre: nora.nombre, estado: 'listo' } : { papel: 'bajo', estado: paso ? 'preguntado' : 'falta' }];

    return (
        <section aria-labelledby="t-falta" className="os-falta en-oscuro bg-noche text-papel">
            <div className="ancho of-caja">
                <div className="of-texto" data-entra>
                    <h2 id="t-falta" className="titular titular-2">Os falta bajo.<br />Aún hay tiempo.</h2>
                    <p className="bajada mt-5 max-w-[24em] text-noche-suave">Abres la fecha, pulsas lo que falta y salen los que tocan eso cerca. Les preguntas a los tres de una vez.</p>
                </div>
                <div className={`of-tarima ${paso === 2 ? 'of-completa' : ''}`}><Tarima puestos={puestos} /></div>
                <div className="of-gente">
                    <ul className="of-fotos">
                        {PUEDEN.map((x, i) => {
                            const dicho = dichos.includes(x.uid), va = i === 0;
                            return (
                                <li key={x.uid} className={`of-foto ${dicho && !va ? 'of-no' : ''} ${paso === 2 && va ? 'of-sube' : ''}`}>
                                    <Tarjeta figura={x.figura} medida={x.medida} nombre={x.nombre} linea={x.zona} precio={x.precio} fondo={x.fondo} />
                                    {paso > 0 && <span className={`of-dice ${dicho ? `of-dicho ${va ? 'of-si' : ''}` : ''}`}>{dicho ? x.dice : <i className="of-puntos" aria-label="Preguntado"><b /><b /><b /></i>}</span>}
                                </li>
                            );
                        })}
                    </ul>
                    <div className="of-pie">
                        {paso === 2
                            ? <a href={enlacePublicar({ falta: 'bajista', grupo: true })} className="boton boton-amarillo">Pedir el mío</a>
                            : <button type="button" onClick={pregunta} disabled={paso === 1} className="boton boton-amarillo disabled:opacity-60">{paso ? 'Preguntando…' : 'Preguntar a los tres'}</button>}
                        {paso === 2 ? <button type="button" onClick={otraVez} className="py-2 font-semibold underline decoration-2 underline-offset-[5px]">Otra vez</button> : <span className="text-[15px] text-noche-suave">Gente de ejemplo</span>}
                    </div>
                    <p aria-live="polite" className="sr-only">{paso === 2 ? 'Nora dice que va y sube al escenario.' : ''}</p>
                </div>
            </div>
        </section>
    );
}
