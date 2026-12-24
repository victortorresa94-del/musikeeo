import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { FALTAS, GRUPOS_FALTA } from '../../config/faltas';
import { leerFrase, type Frase } from '../../lib/frase';
import { dia, enTexto } from '../../lib/portada';
import { proximosFindes } from '../../lib/tablonBolos';
import { cn } from '../../lib/utils';
import { norm } from '../bolos/tablon';
import { Icono } from '../layout/iconos';

// Lo que sale al tocar cada papel de la frase del muro: qué, cuándo y dónde. En el ordenador cuelga
// del papel; en el móvil es una hoja (Frase.tsx)

interface Elegir { f: Frase; onCambio: (f: Frase) => void }
const TITULO = 'px-2 pb-1 text-[15px] font-semibold text-muted-foreground';

function Campo({ placeholder, valor, alEnviar, primero }: { placeholder: string; valor?: string; alEnviar: (t: string) => void; primero?: boolean }) {
    const [t, setT] = useState(valor ?? '');
    const enviar = (e: FormEvent) => { e.preventDefault(); if (t.trim()) alEnviar(t.trim()); };
    return (
        <form onSubmit={enviar} className="relative" role="search">
            <input value={t} onChange={e => setT(e.target.value)} placeholder={placeholder} aria-label={placeholder} data-primero={primero || undefined} enterKeyHint="search" autoCapitalize="none"
                className="h-[52px] w-full rounded-full bg-fill pl-5 pr-14 text-[17px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/15" />
            <button type="submit" aria-label="Buscar" disabled={!t.trim()} className="pulsable absolute right-1.5 top-1.5 flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background transition-opacity disabled:opacity-0"><Icono n="buscar" className="h-[19px] w-[19px]" /></button>
        </form>
    );
}

const Opcion = ({ puesta, onClick, children, className }: { puesta: boolean; onClick: () => void; children: React.ReactNode; className?: string }) => (
    <button type="button" role="option" aria-selected={puesta} onClick={onClick}
        className={cn('flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-2 text-left text-[16px] font-semibold text-foreground hover:bg-fill focus-visible:bg-fill focus-visible:outline-none active:bg-fill', puesta && 'bg-fill', className)}>
        {children}{puesta && <Check className="ml-auto h-[18px] w-[18px] shrink-0" strokeWidth={2.8} />}
    </button>
);

export function ElegirQue({ f, hoy, ciudades, onCambio }: Elegir & { hoy: Date; ciudades: string[] }) {
    const pone = (falta: string) => onCambio({ ...f, falta, q: '' });
    // Lo escrito manda sobre lo que dice, y lo que no dice se queda como estaba
    const lee = (t: string) => { const x = leerFrase(t, hoy, ciudades); onCambio({ falta: x.falta, q: x.q, cuando: x.cuando || f.cuando, donde: x.donde || f.donde }); };
    return (
        <>
            <Campo primero placeholder="bajista el sábado en Girona" valor={f.q} alEnviar={lee} />
            <div role="listbox" aria-label="Qué te falta" className="mt-4 grid gap-x-4 gap-y-4 md:grid-cols-[2fr_1fr]">
                {[GRUPOS_FALTA.slice(0, 2), GRUPOS_FALTA.slice(2)].map((grupos, i) => (
                    <div key={i} className="space-y-4">
                        {grupos.map(g => (
                            <section key={g} aria-label={g}>
                                <p className={TITULO}>{g}</p>
                                <div className={cn('grid grid-cols-2 gap-x-1', i === 1 && 'md:grid-cols-1')}>
                                    {FALTAS.filter(x => x.grupo === g).map(x => (
                                        <Opcion key={x.id} puesta={x.id === f.falta} onClick={() => pone(x.id === f.falta ? '' : x.id)}>
                                            <img src={x.objeto.replace('/figuras/', '/figuras/m/')} alt="" loading="lazy" decoding="async" className={cn('h-10 w-10 shrink-0 object-contain', x.objeto.includes('/categorias/') && 'rounded-xl object-cover')} />
                                            <span className="min-w-0 leading-tight">{mayuscula(x.nombre.replace(/^(un|una) /, ''))}</span>
                                        </Opcion>
                                    ))}
                                </div>
                            </section>
                        ))}
                        {i === 1 && (f.falta || f.q) && <button type="button" onClick={() => pone('')} className="min-h-[44px] px-2 text-[16px] font-semibold text-foreground underline decoration-foreground/25 decoration-2 underline-offset-[5px]">Ver todo el muro</button>}
                    </div>
                ))}
            </div>
        </>
    );
}
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function ElegirCuando({ f, hoy, onCambio }: Elegir & { hoy: Date }) {
    const pone = (cuando: string) => onCambio({ ...f, cuando });
    const manana = new Date(hoy); manana.setDate(manana.getDate() + 1);
    const findes = proximosFindes(hoy, 8).slice(0, 10), meses = Array.from({ length: 6 }, (_, i) => new Date(hoy.getFullYear(), hoy.getMonth() + i, 1));
    const suelto = /^\d{4}-\d{2}-\d{2}$/.test(f.cuando) && !findes.some(x => x.clave === f.cuando) && f.cuando !== enTexto(hoy) && f.cuando !== enTexto(manana);
    const chip = (valor: string, nombre: string) => (
        <button key={valor} type="button" role="option" aria-selected={f.cuando === valor} onClick={() => pone(valor)}
            className={cn('pulsable h-11 rounded-full px-[18px] text-[16px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground', f.cuando === valor ? 'bg-foreground text-background' : 'bg-fill text-foreground')}>{nombre}</button>
    );
    return (
        <div role="listbox" aria-label="Cuándo">
            <div className="flex flex-wrap gap-2">{[['', 'Cuando sea'], [enTexto(hoy), 'Hoy'], [enTexto(manana), 'Mañana'], ['finde', 'Este finde']].map(([v, n]) => chip(v, n))}</div>
            <p className={cn(TITULO, 'mt-5')}>Sábados y noches señaladas</p>
            {/* Hojas de calendario, como las de la pared de un bar */}
            <div className="mt-1 grid grid-cols-5 gap-2.5">
                {findes.map(x => (
                    <button key={x.clave} type="button" role="option" aria-selected={f.cuando === x.clave} onClick={() => pone(x.clave)}
                        aria-label={x.senalado ?? dia(x.clave).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
                        className={cn('pulsable overflow-hidden rounded-[13px] border text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground', f.cuando === x.clave ? 'border-foreground bg-foreground text-background' : 'border-hairline-strong bg-background text-foreground')}>
                        <span className={cn('block py-0.5 text-[13px] font-semibold', f.cuando === x.clave ? 'bg-primary text-primary-foreground' : 'bg-fill-strong')}>{x.mes}</span>
                        <span className="block pt-1 text-[25px] font-bold leading-none tracking-[-0.03em]">{x.dia}</span>
                        <span className="block truncate px-0.5 pb-1.5 pt-0.5 text-[12px] font-medium opacity-75">{x.senalado?.replace('Noche de ', '') ?? 'sáb'}</span>
                    </button>
                ))}
            </div>
            <p className={cn(TITULO, 'mt-5')}>O un mes entero</p>
            <div className="mt-1 flex flex-wrap gap-2">{meses.map(m => chip(enTexto(m).slice(0, 7), mayuscula(m.toLocaleDateString('es-ES', { month: 'long' }))))}</div>
            <label className="mt-5 flex items-center justify-between gap-4 rounded-full bg-fill py-1.5 pl-5 pr-3 text-[16px] font-semibold text-foreground">
                Otro día
                <input type="date" min={enTexto(hoy)} value={suelto ? f.cuando : ''} onChange={e => { if (e.target.value) pone(e.target.value); }} className="h-10 bg-transparent text-[16px] text-foreground focus:outline-none" />
            </label>
        </div>
    );
}

export function ElegirDonde({ f, ciudades, onCambio }: Elegir & { ciudades: string[] }) {
    const pone = (donde: string) => onCambio({ ...f, donde });
    const salen = f.donde && !ciudades.some(c => norm(c) === norm(f.donde)) ? [f.donde, ...ciudades] : ciudades;
    return (
        <>
            <Campo primero placeholder="Tu ciudad o tu pueblo" alEnviar={t => pone(ciudades.find(c => norm(c) === norm(t)) ?? mayuscula(t))} />
            <div role="listbox" aria-label="Dónde" className="mt-3">
                <Opcion puesta={!f.donde} onClick={() => pone('')}>Donde sea</Opcion>
                {salen.slice(0, 9).map(c => <Opcion key={c} puesta={norm(c) === norm(f.donde)} onClick={() => pone(c)}>{c}</Opcion>)}
            </div>
        </>
    );
}
