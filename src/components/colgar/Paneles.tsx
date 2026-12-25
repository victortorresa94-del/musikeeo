import { useState, type FormEvent, type ReactNode } from 'react';
import type { Falta } from '../../config/faltas';
import { decirDia, decirMotivo, leerPide, MOTIVOS, type Borrador } from '../../lib/colgar';
import { enTexto } from '../../lib/dias';
import { proximosFindes } from '../../lib/tablonBolos';
import { conPuntos, mayuscula } from '../../lib/texto';
import { norm } from '../bolos/tablon';
import { Campo, Chip, Grupo, HojasDeFinde, Opcion, RejaFaltas } from '../tarjetas/Elegir';

// Lo que se elige en cada paso de Publicar. Todos hacen lo mismo: cambian el borrador y, si con eso el
// paso queda contestado, lo cierran (y se abre el siguiente que falte).

/** Cambia el borrador; con `listo`, el paso queda contestado */
export type Pone<B> = (cambio: Partial<B>, listo?: boolean) => void;

const Listo = ({ onClick, children = 'Listo' }: { onClick: () => void; children?: ReactNode }) => (
    <button type="button" onClick={onClick} className="pulsable mt-5 h-[50px] w-full rounded-full bg-foreground text-[17px] font-semibold text-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">{children}</button>
);

// En un bolo se busca a alguien; para un grupo, también un sitio donde grabar o algo prestado
const SALE: Record<'bolo' | 'grupo', (f: Falta) => boolean> = {
    bolo: f => f.tipo === 'gente' && f.id !== 'estudio' && f.id !== 'musico',
    grupo: f => !['banda', 'bolo', 'cuerdas', 'alquiler', 'equipo'].includes(f.id),
};
export function QueBuscas({ clase, b, hoy, ciudades, pone }: { clase: 'bolo' | 'grupo'; b: Borrador; hoy: Date; ciudades: string[]; pone: Pone<Borrador> }) {
    return (
        <>
            <Campo primero listo valor={b.pide} placeholder={clase === 'bolo' ? 'Un mariachi, un coro…' : 'Un bajista, una correa…'} alEnviar={t => pone({ ...leerPide(t, hoy, ciudades, clase), titulo: '' }, true)} />
            <RejaFaltas puesta={b.falta} vale={SALE[clase]} alElegir={f => pone({ falta: f.id, pide: f.nombre, titulo: '' }, true)} />
        </>
    );
}

export function ParaQue({ clase, b, hoy, pone }: { clase: 'bolo' | 'grupo'; b: Borrador; hoy: Date; pone: Pone<Borrador> }) {
    // «Esta noche» ya dice cuándo
    const elige = (m: string) => pone({ motivo: m, titulo: '', ...(m === 'esta noche' ? { dia: enTexto(hoy), sinDia: false } : {}) }, true);
    return (
        <>
            <Campo primero listo valor={MOTIVOS[clase].includes(b.motivo) ? '' : b.motivo} placeholder={clase === 'bolo' ? 'Una inauguración, un rodaje…' : 'Mi grupo de rumba, una maqueta…'} alEnviar={t => elige(decirMotivo(t))} />
            <div role="listbox" aria-label="Para qué" className="mt-3 grid grid-cols-2 gap-x-1">
                {MOTIVOS[clase].map(m => <Opcion key={m} puesta={b.motivo === m} onClick={() => elige(m)} className="min-h-[50px]">{mayuscula(m)}</Opcion>)}
            </div>
        </>
    );
}

const HORAS = ['12:00', '13:00', '18:00', '20:00', '21:00', '22:00', '23:00'];
/** Primero el día y, en su sitio, la hora: así el panel cabe siempre en la pantalla */
export function QueDia({ clase, b, hoy, pone }: { clase: 'bolo' | 'grupo'; b: Borrador; hoy: Date; pone: Pone<Borrador> }) {
    const [enHora, setEnHora] = useState(!!b.dia), manana = new Date(hoy); manana.setDate(manana.getDate() + 1);
    const elDia = (dia: string) => { pone({ dia, sinDia: false }); setEnHora(true); };
    const selector = 'h-10 min-w-0 bg-transparent text-right text-[16px] text-foreground focus:outline-none', fila = 'mt-3 flex items-center justify-between gap-4 rounded-full bg-fill py-1.5 pl-5 pr-4 text-[16px] font-semibold text-foreground';
    if (enHora && b.dia) {
        const otra = !!b.hora && !HORAS.includes(b.hora);
        return (
            <>
                <div className="flex items-baseline justify-between gap-4 px-1">
                    <p className="min-w-0 text-[19px] font-bold leading-tight tracking-tight text-foreground">{mayuscula(decirDia({ ...b, hora: '' }, hoy))}</p>
                    <button type="button" onClick={() => setEnHora(false)} className="min-h-[44px] shrink-0 text-[16px] font-semibold text-foreground underline decoration-foreground/25 decoration-2 underline-offset-[5px]">Otro día</button>
                </div>
                <div role="listbox" aria-label="A qué hora" className="mt-2">
                    <Grupo>¿A qué hora empieza?</Grupo>
                    <div className="mt-1 flex flex-wrap gap-2">
                        {HORAS.map(h => <Chip key={h} puesta={b.hora === h} onClick={() => pone({ hora: h }, true)}>{h}</Chip>)}
                        <Chip puesta={false} onClick={() => pone({ hora: '' }, true)}>Aún no lo sé</Chip>
                    </div>
                </div>
                <label className={fila}>Otra hora<input type="time" value={otra ? b.hora : ''} onChange={e => { if (e.target.value) pone({ hora: e.target.value }); }} className={selector} /></label>
                {otra && <Listo onClick={() => pone({}, true)} />}
            </>
        );
    }
    const suelto = !!b.dia && b.dia !== enTexto(hoy) && b.dia !== enTexto(manana) && !proximosFindes(hoy, 8).slice(0, 10).some(x => x.clave === b.dia);
    return (
        <div role="listbox" aria-label="Qué día">
            <div className="flex flex-wrap gap-2">
                <Chip puesta={b.sinDia && !b.dia} onClick={() => pone({ dia: '', hora: '', sinDia: true }, true)}>{clase === 'grupo' ? 'Cuando sea' : 'Aún no hay fecha'}</Chip>
                <Chip puesta={b.dia === enTexto(hoy)} onClick={() => elDia(enTexto(hoy))}>Hoy</Chip>
                <Chip puesta={b.dia === enTexto(manana)} onClick={() => elDia(enTexto(manana))}>Mañana</Chip>
            </div>
            <Grupo className="mt-5">Sábados y noches señaladas</Grupo>
            <HojasDeFinde hoy={hoy} puesto={b.dia} alElegir={elDia} />
            <label className={fila}>Otro día<input type="date" min={enTexto(hoy)} defaultValue={suelto ? b.dia : ''} onChange={e => { if (e.target.value >= enTexto(hoy)) elDia(e.target.value); }} className={selector} /></label>
        </div>
    );
}

export function DondeEs({ donde, ciudades, pone }: { donde: string; ciudades: string[]; pone: Pone<{ donde: string }> }) {
    const elige = (t: string) => pone({ donde: ciudades.find(c => norm(c) === norm(t)) ?? mayuscula(t) }, true);
    return (
        <>
            <Campo primero listo valor={ciudades.includes(donde) ? '' : donde} placeholder="Barrio, pueblo o ciudad" alEnviar={elige} />
            <div role="listbox" aria-label="Dónde" className="mt-3 grid grid-cols-2 gap-x-1">
                {ciudades.slice(0, 8).map(c => <Opcion key={c} puesta={norm(c) === norm(donde)} onClick={() => elige(c)}>{c}</Opcion>)}
            </div>
        </>
    );
}

/** Una cifra grande que se escribe; `null`, aún nada; 0, se habla */
export function Cuanto({ precio, pone, children }: { precio: number | null; pone: Pone<{ precio: number }>; children?: ReactNode }) {
    const enviar = (e: FormEvent) => { e.preventDefault(); if (precio) pone({}, true); };
    return (
        <form onSubmit={enviar}>
            <label className="flex items-baseline justify-center gap-[0.12em] rounded-[22px] bg-fill px-4 py-5 text-[54px] font-extrabold leading-none tracking-[-0.04em] text-foreground focus-within:ring-2 focus-within:ring-inset focus-within:ring-foreground">
                <span className="sr-only">Cuánto, en euros</span>
                <input data-primero inputMode="numeric" autoComplete="off" placeholder="0" enterKeyHint="done" value={precio ? conPuntos(precio) : ''} onChange={e => pone({ precio: Math.min(999999, Number(e.target.value.replace(/\D/g, '')) || 0) })}
                    style={{ width: `${Math.max(1, precio ? conPuntos(precio).length : 1)}ch` }} className="max-w-full bg-transparent text-right !text-[54px] font-extrabold leading-none tracking-[-0.04em] text-foreground placeholder:text-foreground/25 focus:outline-none" />
                <span aria-hidden className={precio ? '' : 'opacity-25'}>€</span>
            </label>
            <div className="mt-4 flex flex-wrap gap-2">{children}</div>
            <button type="submit" disabled={!precio} className="pulsable mt-5 h-[50px] w-full rounded-full bg-foreground text-[17px] font-semibold text-background transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:opacity-25">Listo</button>
        </form>
    );
}
export const CuantoPagas = ({ b, pone }: { b: Borrador; pone: Pone<Borrador> }) => (
    <Cuanto precio={b.precio} pone={pone}>
        <Chip puesta={b.precio === 0} onClick={() => pone({ precio: 0, negociable: false }, true)}>Lo hablamos</Chip>
        {!!b.precio && <Chip puesta={b.negociable} onClick={() => pone({ negociable: !b.negociable })}>Se puede negociar</Chip>}
    </Cuanto>
);
