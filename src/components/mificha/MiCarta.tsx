import { useEffect, useRef, useState } from 'react';
import type { ServicePackage } from '../../types';
import { cifraDe, PLATOS, platoNuevo, type Cara } from '../../lib/miFicha';
import type { Rol } from '../../lib/miPase';
import { conPuntos } from '../../lib/texto';
import { precioBolo } from '../bolos/tablon';

const HORAS = [0.5, 0.75, 1, 1.5, 2, 3, 4, 5, 8];
const hora = (h: number) => h < 1 ? `${h * 60} minutos` : h === 1 ? '1 hora' : `${String(h).replace('.', ',')} horas`;

/** Tu carta de precios: se toca un plato y se escribe encima, en el mismo papel */
export function MiCarta({ carta, cara, rol, varios, alCambiar }: { carta: ServicePackage[]; cara: Cara; rol: Rol; varios: boolean; alCambiar: (c: ServicePackage[]) => void }) {
    const [abierto, setAbierto] = useState<string | null>(null);
    const pon = (id: string, x: Partial<ServicePackage>) => alCambiar(carta.map(p => p.id === id ? { ...p, ...x } : p));
    const anade = (nombre = '') => { const p = platoNuevo(nombre); alCambiar([...carta, p]); setAbierto(p.id); };
    // Lo que se deja sin nombre no se queda en la carta
    const cierra = () => { setAbierto(null); if (carta.some(p => !p.name.trim())) alCambiar(carta.filter(p => p.name.trim())); };
    const ideas = PLATOS[rol].filter(x => !carta.some(p => p.name.toLowerCase() === x.toLowerCase())).slice(0, carta.length ? 0 : 3);
    return (
        <section id="precio" aria-label="Tu carta de precios" className="carta es-mia">
            <img src="/images/muro/celo-crema.webp" width={300} height={99} alt="" loading="lazy" decoding="async" className="carta-celo" />
            <h2>Carta</h2>
            {!carta.length && <p className="plato-nota !mt-1">{varios ? 'Lo que cobráis por cada cosa. Lo verán antes de preguntaros.' : 'Lo que cobras por cada cosa. Lo verán antes de preguntarte.'}</p>}
            <ul>
                {carta.map(p => <li key={p.id}>{abierto === p.id
                    ? <Escribir p={p} cara={cara} alPoner={x => pon(p.id, x)} alAcabar={cierra} alQuitar={() => { setAbierto(null); alCambiar(carta.filter(x => x.id !== p.id)); }} />
                    : <button type="button" onClick={() => setAbierto(p.id)} aria-label={`Cambiar ${p.name || 'este precio'}`} className="plato">
                        <span className="plato-linea"><b>{p.name || 'Sin nombre'}</b><i aria-hidden /><span className="plato-precio">{p.price ? precioBolo(p.price) : 'a hablar'}</span></span>
                        {(p.description || p.duration > 0) && <span className="plato-nota">{[p.description?.replace(/[.\s]+$/, ''), p.duration > 0 && !/\d\s*(h|min)|minuto|hora/i.test(p.description ?? '') ? hora(p.duration) : ''].filter(Boolean).join('. ')}</span>}
                    </button>}</li>)}
            </ul>
            <div className="carta-ideas">
                {ideas.map(x => <button key={x} type="button" onClick={() => anade(x)}>{x}</button>)}
                <button type="button" onClick={() => anade()} className="es-mas">{carta.length ? 'Añadir otro precio' : 'Otra cosa'}</button>
            </div>
        </section>
    );
}

function Escribir({ p, cara, alPoner, alAcabar, alQuitar }: { p: ServicePackage; cara: Cara; alPoner: (x: Partial<ServicePackage>) => void; alAcabar: () => void; alQuitar: () => void }) {
    const nombre = useRef<HTMLInputElement>(null), precio = useRef<HTMLInputElement>(null);
    // Con el nombre ya puesto, lo que falta es la cifra
    useEffect(() => { (nombre.current?.value ? precio : nombre).current?.focus({ preventScroll: true }); }, []);
    return (
        <form className="plato-escribe" onSubmit={e => { e.preventDefault(); alAcabar(); }}>
            <div className="plato-linea">
                <input ref={nombre} aria-label="Qué es" value={p.name} maxLength={48} placeholder={cara === 'musico' ? 'Boda' : 'Técnico de sala'} onChange={e => alPoner({ name: e.target.value })} enterKeyHint="next" className="plato-nombre" />
                <span className="plato-cifra"><input ref={precio} aria-label="Cuánto cuesta, en euros" inputMode="numeric" value={p.price ? conPuntos(p.price) : ''} placeholder="300" onChange={e => alPoner({ price: cifraDe(e.target.value) })} enterKeyHint="done" /><span aria-hidden>€</span></span>
            </div>
            <input aria-label="Qué incluye" value={p.description ?? ''} maxLength={140} placeholder={cara === 'musico' ? 'Dos pases, con nuestro sonido' : 'Montaje, prueba y bolo'} onChange={e => alPoner({ description: e.target.value })} className="plato-incluye" />
            <div className="plato-pie">
                <label><span className="sr-only">Cuánto dura</span>
                    <select value={HORAS.includes(p.duration) ? p.duration : 0} onChange={e => alPoner({ duration: Number(e.target.value) })}>
                        <option value={0}>Sin decir cuánto dura</option>
                        {HORAS.map(h => <option key={h} value={h}>{hora(h)}</option>)}
                    </select></label>
                <button type="button" onClick={alQuitar} className="es-quitar">Quitar</button>
                <button type="submit" className="es-listo">Listo</button>
            </div>
        </form>
    );
}
