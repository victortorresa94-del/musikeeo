import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import type { ServicePackage } from '../../types';
import { cifraDe, PLATOS, platoNuevo, type Cara } from '../../lib/miFicha';
import type { Rol } from '../../lib/miPase';
import { conPuntos } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { precioBolo } from '../bolos/tablon';
import { Hoja } from '../cancionero/Hoja';
import { FONDOS_CARTA, objetoDePlato } from '../ficha/carta';
import { Campo, Eleccion } from '../ui/campos';
import { AMARILLO, ENTRADA } from '../ui/estilos';

const HORAS = [0.5, 0.75, 1, 1.5, 2, 3, 4, 5, 8];
const hora = (h: number) => h < 1 ? `${h * 60} minutos` : h === 1 ? '1 hora' : `${String(h).replace('.', ',')} horas`;
const FILA = 'flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-fill-strong active:bg-fill-strong focus-visible:bg-fill-strong focus-visible:outline-none md:px-5';

/** Tu carta: lo que ofreces y a cuánto. Cada cosa se toca y se cambia en su hoja */
export function MiCarta({ carta, cara, rol, varios, alCambiar }: { carta: ServicePackage[]; cara: Cara; rol: Rol; varios: boolean; alCambiar: (c: ServicePackage[]) => void }) {
    const [abierto, setAbierto] = useState<string | null>(null), p = carta.find(x => x.id === abierto);
    const pon = (id: string, x: Partial<ServicePackage>) => alCambiar(carta.map(y => y.id === id ? { ...y, ...x } : y));
    const anade = (nombre = '') => { const n = platoNuevo(nombre); alCambiar([...carta, n]); setAbierto(n.id); };
    // Lo que se deja sin nombre no se queda en la carta
    const cierra = () => { setAbierto(null); if (carta.some(x => !x.name.trim())) alCambiar(carta.filter(x => x.name.trim())); };
    const ideas = carta.length ? [] : PLATOS[rol].slice(0, 3);
    return (
        <section id="precio" aria-label="Tu carta">
            <h2 className="text-[20px] font-bold leading-tight tracking-[-0.02em] text-foreground">{varios ? 'Vuestra carta' : 'Tu carta'}</h2>
            <p className="mt-1 text-[16px] leading-snug text-muted-foreground">{varios ? 'Lo que cobráis por cada cosa. Quien os quiera pedir, elige de aquí.' : 'Lo que cobras por cada cosa. Quien te quiera pedir, elige de aquí.'}</p>
            <ul className="mt-3 divide-y divide-hairline overflow-hidden rounded-[20px] bg-fill">
                {carta.map((x, i) => (
                    <li key={x.id}>
                        <button type="button" onClick={() => setAbierto(x.id)} aria-label={`Cambiar ${x.name || 'este precio'}`} className={FILA}>
                            <span className={cn('relative h-14 w-14 shrink-0 rounded-[15px]', FONDOS_CARTA[i % FONDOS_CARTA.length])}><img src={objetoDePlato(x.name)} alt="" loading="lazy" decoding="async" className="absolute inset-0 m-auto h-[82%] w-[82%] object-contain" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-[17px] font-semibold leading-snug text-foreground">{x.name || 'Sin nombre'}</span>
                                <span className="block truncate text-[15px] leading-snug text-muted-foreground">{[x.price ? precioBolo(x.price) : 'A hablar', x.duration > 0 && hora(x.duration), x.description?.replace(/[.\s]+$/, '')].filter(Boolean).join(' · ')}</span>
                            </span>
                            <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
                        </button>
                    </li>
                ))}
                <li><button type="button" onClick={() => anade()} className={cn(FILA, 'min-h-[60px] text-[17px] font-semibold text-foreground')}><Plus aria-hidden className="h-[22px] w-[22px]" strokeWidth={2.4} />Añadir un precio</button></li>
            </ul>
            {ideas.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{ideas.map(x => <Eleccion key={x} puesta={false} onClick={() => anade(x)}>{x}</Eleccion>)}</div>}
            <Hoja abierta={!!p} onCerrar={cierra} titulo="Un precio de tu carta">
                {p && <Escribir key={p.id} p={p} cara={cara} alPoner={x => pon(p.id, x)} alAcabar={cierra} alQuitar={() => { setAbierto(null); alCambiar(carta.filter(x => x.id !== p.id)); }} />}
            </Hoja>
        </section>
    );
}

function Escribir({ p, cara, alPoner, alAcabar, alQuitar }: { p: ServicePackage; cara: Cara; alPoner: (x: Partial<ServicePackage>) => void; alAcabar: () => void; alQuitar: () => void }) {
    const nombre = useRef<HTMLInputElement>(null), precio = useRef<HTMLInputElement>(null);
    // Con el nombre ya puesto, lo que falta es la cifra
    useEffect(() => { (nombre.current?.value ? precio : nombre).current?.focus({ preventScroll: true }); }, []);
    return (
        <form className="space-y-5 px-5 pb-6 pt-2" onSubmit={e => { e.preventDefault(); alAcabar(); }}>
            <Campo que="¿Qué es?"><input ref={nombre} value={p.name} maxLength={48} placeholder={cara === 'musico' ? 'Boda' : 'Técnico de sala'} onChange={e => alPoner({ name: e.target.value })} enterKeyHint="next" className={ENTRADA} /></Campo>
            <Campo que="Precio" al={<span className="px-3 text-[17px] font-semibold text-muted-foreground">€</span>} nota="Si depende, déjalo en blanco: saldrá «A hablar».">
                <input ref={precio} inputMode="numeric" autoComplete="off" value={p.price ? conPuntos(p.price) : ''} placeholder="300" onChange={e => alPoner({ price: cifraDe(e.target.value) })} enterKeyHint="done" className={cn(ENTRADA, 'pr-12')} />
            </Campo>
            <Campo que="Qué incluye"><input value={p.description ?? ''} maxLength={140} placeholder={cara === 'musico' ? 'Dos pases, con nuestro sonido' : 'Montaje, prueba y bolo'} onChange={e => alPoner({ description: e.target.value })} className={ENTRADA} /></Campo>
            <Campo que="Cuánto dura" al={<ChevronDown aria-hidden className="pointer-events-none mr-2.5 h-5 w-5 text-muted-foreground" />}>
                <select value={HORAS.includes(p.duration) ? p.duration : 0} onChange={e => alPoner({ duration: Number(e.target.value) })} className={cn(ENTRADA, 'appearance-none pr-12')}>
                    <option value={0}>Sin decirlo</option>
                    {HORAS.map(h => <option key={h} value={h}>{hora(h)}</option>)}
                </select>
            </Campo>
            <div className="pt-1">
                <button type="submit" className={cn(AMARILLO, 'w-full')}>Listo</button>
                <button type="button" onClick={alQuitar} className="mt-1 min-h-[48px] w-full text-[16px] font-semibold text-destructive">Quitarlo de la carta</button>
            </div>
        </form>
    );
}
