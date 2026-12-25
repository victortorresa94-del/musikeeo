import { useMemo, useState, type FormEvent } from 'react';
import { useCancionero } from '../../hooks/useCancionero';
import { FORMACIONES } from '../../lib/escenario';
import { ANCHO_PARADA, type TipoParada } from '../../lib/mundo/paradas';
import { dia, enTexto } from '../../lib/dias';
import { proximosFindes } from '../../lib/tablonBolos';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { AMARILLO } from '../ui/estilos';

const SITIOS: { id: TipoParada; nombre: string; titulo: string; sala: string }[] = [
    { id: 'boda', nombre: 'Boda', titulo: 'Boda', sala: 'Masía, finca, pueblo…' },
    { id: 'bar', nombre: 'Bar o sala', titulo: 'Bolo', sala: 'El nombre del sitio' },
    { id: 'plaza', nombre: 'Fiesta o plaza', titulo: 'Fiesta', sala: 'Plaza Mayor, Girona' },
    { id: 'local', nombre: 'Ensayo', titulo: 'Ensayo', sala: 'El local' },
    { id: 'estudio', nombre: 'Grabación', titulo: 'Grabación', sala: 'El estudio' },
];

/** Apuntar una fecha en la ruta: qué es, qué día, dónde y a qué hora. Se queda en el móvil, sin cuenta */
export function NuevaFecha({ abierta, dia: deEntrada, onCerrar, alCrear }: { abierta: boolean; dia?: string; onCerrar: () => void; alCrear: (id: string) => void }) {
    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} titulo="Una fecha nueva" izquierda={<BotonHoja onClick={onCerrar}>Cancelar</BotonHoja>}>
            {abierta && <Formulario key={deEntrada} deEntrada={deEntrada} alCrear={alCrear} />}
        </Hoja>
    );
}

function Formulario({ deEntrada, alCrear }: { deEntrada?: string; alCrear: (id: string) => void }) {
    const { repertorios, crearBolo, ponerEscenario } = useCancionero();
    const [hoy] = useState(() => new Date());
    const findes = useMemo(() => proximosFindes(hoy, 5), [hoy]);
    const [tipo, setTipo] = useState<TipoParada>('bar');
    const [cuando, setCuando] = useState(deEntrada || findes[0]?.clave || enTexto(hoy));
    const [hora, setHora] = useState('');
    const [lugar, setLugar] = useState('');
    const [titulo, setTitulo] = useState('');
    const [set, setSet] = useState('');
    const [con, setCon] = useState('');
    const sitio = SITIOS.find(s => s.id === tipo)!;
    const suTitulo = `${sitio.titulo}${lugar.trim() ? ` en ${lugar.split(',')[0].trim()}` : ''}`;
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
    const campo = 'mt-1.5 block w-full min-w-0 h-12 rounded-[14px] bg-fill px-3.5 text-[17px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/70';
    const rotulo = 'block text-[15px] font-semibold text-foreground';
    return (
        <form onSubmit={guardar} className="px-5 pb-6 pt-1 space-y-5">
            <fieldset>
                <legend className="sr-only">Qué es</legend>
                <div className="-mx-5 flex gap-1 overflow-x-auto scrollbar-hide px-4">
                    {SITIOS.map(s => (
                        <label key={s.id} className="shrink-0 w-[116px] cursor-pointer rounded-[18px] p-2 pb-2.5 text-center has-[:checked]:bg-fill-strong has-[:focus-visible]:ring-2 ring-foreground/70">
                            <input type="radio" name="sitio" value={s.id} checked={tipo === s.id} onChange={() => setTipo(s.id)} className="sr-only" />
                            <span className="flex h-[74px] items-end justify-center"><img src={`/images/mundo/${s.id}-m.webp`} width={ANCHO_PARADA[s.id].m[0]} height={ANCHO_PARADA[s.id].m[1]} alt="" decoding="async" className="max-h-full w-auto object-contain" /></span>
                            <span className="mt-1.5 block text-[15px] font-semibold text-foreground">{s.nombre}</span>
                        </label>
                    ))}
                </div>
            </fieldset>
            <div>
                <div className="flex gap-3">
                    <label className="min-w-0 flex-1"><span className={rotulo}>Día</span><input type="date" required value={cuando} min={enTexto(hoy)} onChange={e => setCuando(e.target.value)} className={campo} /></label>
                    <label className="w-[132px] shrink-0"><span className={rotulo}>Hora</span><input type="time" value={hora} onChange={e => setHora(e.target.value)} className={campo} /></label>
                </div>
                <div className="mt-2 flex gap-5 overflow-x-auto scrollbar-hide">
                    {findes.map(f => (
                        <button key={f.clave} type="button" onClick={() => setCuando(f.clave)} aria-pressed={cuando === f.clave}
                            className={`shrink-0 min-h-[40px] text-[15px] ${cuando === f.clave ? 'font-bold text-foreground' : 'text-muted-foreground'}`}>
                            {f.senalado ?? `${dia(f.clave).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')} ${f.dia} ${f.mes}`}
                        </button>
                    ))}
                </div>
            </div>
            <label className="block"><span className={rotulo}>Dónde</span><input value={lugar} onChange={e => setLugar(e.target.value)} maxLength={120} placeholder={sitio.sala} autoComplete="off" className={campo} /></label>
            <label className="block"><span className={rotulo}>Cómo lo llamas</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder={suTitulo} autoComplete="off" className={campo} /></label>
            {conSet.length > 0 && (
                <label className="block"><span className={rotulo}>Qué tocáis</span>
                    <select value={set} onChange={e => setSet(e.target.value)} className={campo}>
                        <option value="">Todavía no lo sé</option>
                        {conSet.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                    </select>
                </label>
            )}
            <label className="block"><span className={rotulo}>Quién toca</span>
                <select value={con} onChange={e => setCon(e.target.value)} className={campo}>
                    <option value="">Lo pongo luego</option>
                    {FORMACIONES.map(f => <option key={f.id} value={f.id}>{f.nombre}</option>)}
                </select>
            </label>
            <button type="submit" className={`${AMARILLO} w-full`}>Ponerla en la ruta</button>
        </form>
    );
}
