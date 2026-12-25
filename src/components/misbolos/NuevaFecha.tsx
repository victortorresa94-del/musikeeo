import { useMemo, useState, type FormEvent } from 'react';
import { useCancionero } from '../../hooks/useCancionero';
import { FORMACIONES } from '../../lib/escenario';
import type { TipoParada } from '../../lib/mundo/paradas';
import { dia, enTexto } from '../../lib/dias';
import { proximosFindes } from '../../lib/tablonBolos';
import { mayuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { Bloque, Campo, Eleccion } from '../ui/campos';
import { AMARILLO, ENTRADA } from '../ui/estilos';
import { FONDO } from './fecha';

const SITIOS: { id: TipoParada; nombre: string; titulo: string; sala: string }[] = [
    { id: 'bar', nombre: 'Bar o sala', titulo: 'Bolo', sala: 'El nombre del sitio' },
    { id: 'boda', nombre: 'Boda', titulo: 'Boda', sala: 'Masía, finca, pueblo…' },
    { id: 'plaza', nombre: 'Fiesta', titulo: 'Fiesta', sala: 'Plaza Mayor, Girona' },
    { id: 'local', nombre: 'Ensayo', titulo: 'Ensayo', sala: 'El local' },
    { id: 'estudio', nombre: 'Grabación', titulo: 'Grabación', sala: 'El estudio' },
];

/** Apuntar un bolo tuyo: qué es, qué día, a qué hora y dónde. Se queda en el móvil, también sin cuenta */
export function NuevaFecha({ abierta, dia: deEntrada, onCerrar, alCrear }: { abierta: boolean; dia?: string; onCerrar: () => void; alCrear: (id: string) => void }) {
    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} titulo="Apuntar un bolo" izquierda={<BotonHoja onClick={onCerrar}>Cancelar</BotonHoja>}>
            {abierta && <Formulario key={deEntrada} deEntrada={deEntrada} alCrear={alCrear} />}
        </Hoja>
    );
}

function Formulario({ deEntrada, alCrear }: { deEntrada?: string; alCrear: (id: string) => void }) {
    const { repertorios, crearBolo, ponerEscenario } = useCancionero();
    const [hoy] = useState(() => new Date()), findes = useMemo(() => proximosFindes(hoy, 4), [hoy]);
    const [tipo, setTipo] = useState<TipoParada>('bar'), [cuando, setCuando] = useState(deEntrada || findes[0]?.clave || enTexto(hoy)), [hora, setHora] = useState('');
    const [lugar, setLugar] = useState(''), [titulo, setTitulo] = useState(''), [set, setSet] = useState(''), [con, setCon] = useState('');
    const sitio = SITIOS.find(s => s.id === tipo)!, suTitulo = `${sitio.titulo}${lugar.trim() ? ` en ${lugar.split(',')[0].trim()}` : ''}`;
    const conSet = repertorios.filter(r => r.canciones.length).sort((a, b) => Number(b.fecha === cuando) - Number(a.fecha === cuando) || (b.fecha || '').localeCompare(a.fecha || '')).slice(0, 30);

    const guardar = (e: FormEvent) => {
        e.preventDefault();
        if (!cuando) return;
        const b = crearBolo({
            titulo: titulo.trim() || suTitulo, fecha: cuando, lugar: lugar.trim() || undefined,
            horario: hora && !set ? [{ hora, que: tipo === 'local' ? 'Ensayo' : tipo === 'estudio' ? 'Grabación' : 'Concierto' }] : [],
            sets: set ? [{ repertorioId: set, ...(hora ? { hora } : {}) }] : [],
        });
        const papeles = FORMACIONES.find(f => f.id === con)?.papeles;
        if (papeles) ponerEscenario(`bolo_${b.id}`, papeles.map(papel => ({ papel, estado: 'listo' })));
        alCrear(b.id);
    };
    return (
        <form onSubmit={guardar} className="space-y-6 px-5 pb-6 pt-2">
            <fieldset>
                <legend className="sr-only">Qué es</legend>
                <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 hide-scrollbar">
                    {SITIOS.map(s => (
                        <label key={s.id} className="w-[104px] shrink-0 cursor-pointer text-center">
                            <input type="radio" name="sitio" value={s.id} checked={tipo === s.id} onChange={() => setTipo(s.id)} className="peer sr-only" />
                            <span className={cn('flex h-[84px] items-center justify-center rounded-[18px] peer-checked:ring-2 peer-checked:ring-inset peer-checked:ring-foreground peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground', FONDO[s.id])}><img src={`/images/mundo/${s.id}-m.webp`} alt="" decoding="async" className="h-[74%] w-[86%] object-contain" /></span>
                            <span className="mt-1.5 block text-[15px] font-semibold text-foreground">{s.nombre}</span>
                        </label>
                    ))}
                </div>
            </fieldset>
            <div>
                <div className="grid grid-cols-[minmax(0,1fr)_128px] gap-3">
                    <Campo que="Día"><input type="date" required value={cuando} min={enTexto(hoy)} onChange={e => setCuando(e.target.value)} className={ENTRADA} /></Campo>
                    <Campo que="Hora"><input type="time" value={hora} onChange={e => setHora(e.target.value)} className={ENTRADA} /></Campo>
                </div>
                <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 hide-scrollbar">
                    {findes.map(f => <Eleccion key={f.clave} puesta={cuando === f.clave} onClick={() => setCuando(f.clave)} className="shrink-0">{f.senalado ?? mayuscula(`${dia(f.clave).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')} ${f.dia} ${f.mes}`)}</Eleccion>)}
                </div>
            </div>
            <Campo que="Dónde"><input value={lugar} onChange={e => setLugar(e.target.value)} maxLength={120} placeholder={sitio.sala} autoComplete="off" className={ENTRADA} /></Campo>
            <Campo que="Cómo lo llamas"><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder={suTitulo} autoComplete="off" className={ENTRADA} /></Campo>
            {conSet.length > 0 && (
                <Campo que="Qué tocáis">
                    <select value={set} onChange={e => setSet(e.target.value)} className={ENTRADA}>
                        <option value="">Todavía no lo sé</option>
                        {conSet.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                    </select>
                </Campo>
            )}
            <Bloque que="Quién va" nota="(luego se cambia)">
                <div className="flex flex-wrap gap-2">{FORMACIONES.map(f => <Eleccion key={f.id} puesta={con === f.id} onClick={() => setCon(c => c === f.id ? '' : f.id)}>{f.nombre}</Eleccion>)}</div>
            </Bloque>
            <button type="submit" className={cn(AMARILLO, 'w-full')}>Apuntarlo</button>
        </form>
    );
}
