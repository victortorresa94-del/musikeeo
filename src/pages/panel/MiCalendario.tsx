import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMiFicha, type Guardado } from '../../hooks/useMiFicha';
import { useRuta } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { comoSeLee, losDe, marcar, marcasDe, mesesDesde, sinTachar, type Marca, type Mes } from '../../lib/miCalendario';
import { CARA_DE, type Cara } from '../../lib/miFicha';
import { enTexto } from '../../lib/dias';
import { mayuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { Cabecera } from '../../components/layout/Cabecera';
import { Vacio } from '../../components/tarjetas/Controles';
import { BarraFija } from '../../components/ui/Escribir';
import { AMARILLO, ENLACE, FOCO, NEGRO } from '../../components/ui/estilos';

const DICE: Record<Guardado, string> = { quieto: 'Se guarda solo', guardando: 'Guardando…', guardado: 'Guardado', esperando: 'Esperando conexión', mal: 'Sin guardar.' };
const SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos'];
const LETRA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const COMO: Record<Marca, string> = { no: 'bg-fill-strong text-muted-foreground line-through decoration-2', si: 'bg-primary text-primary-foreground' };

/** Qué días puedes tocar. Las salas ya tienen el suyo: sus fechas están en sus bolos */
export default function MiCalendario() {
    const { userProfile } = useAuth(), cara = CARA_DE[userProfile?.primaryMode ?? 'musician'];
    return cara === 'sala' ? <Navigate to="/ruta" replace /> : <Calendario key={cara} cara={cara} />;
}

function Calendario({ cara }: { cara: Cara }) {
    const { uid, papeles, estado, cambia, guarda, otraVez } = useMiFicha(cara), { ruta, hoy } = useRuta();
    const [marca, setMarca] = useState<Marca>('no'), [cuantos, setCuantos] = useState(6);
    useTitulo('Tu calendario');
    const ficha = papeles?.artista ?? papeles?.proveedor, av = ficha?.availability;
    const marcas = useMemo(() => marcasDe(av), [av]), meses = useMemo(() => mesesDesde(hoy, cuantos), [hoy, cuantos]);
    // Los bolos que ya tienes. Los que aún están por contestar no cuentan
    const tuyos = useMemo(() => new Map(ruta.filter(f => f.clase !== 'libre' && !f.pasada && (f.clase !== 'apuntado' || f.estado === 'accepted')).map(f => [f.dia, f.titulo])), [ruta]);
    const libres = papeles ? sinTachar([...tuyos.keys()], marcas) : [];
    const pon = (fechas: string[], m: Marca | null) => cambia({ availability: marcar(av, fechas, m, hoy) });

    // Con el ratón se pintan varios seguidos; con el dedo, de uno en uno (arrastrar es bajar la página)
    const pinta = useRef<{ con: Marca | null; ya: Set<string> } | null>(null);
    const diaDe = (e: PointerEvent) => (e.target as HTMLElement).closest<HTMLElement>('[data-fecha]')?.dataset.fecha;
    const baja = (e: PointerEvent) => {
        const f = diaDe(e);
        if (e.pointerType !== 'mouse' || e.button !== 0 || !f) return;
        const con = marcas.get(f) === marca ? null : marca;
        pinta.current = { con, ya: new Set([f]) };
        pon([f], con);
        window.addEventListener('pointerup', () => { pinta.current = null; }, { once: true });
    };
    const pasa = (e: PointerEvent) => {
        const p = pinta.current, f = p && diaDe(e);
        if (!p || !f || p.ya.has(f)) return;
        p.ya.add(f); pon([...p.ya], p.con);
    };
    const toca = (f: string) => pon([f], marcas.get(f) === marca ? null : marca);
    /** Los sábados de enero, de un toque. Si ya estaban todos así, se borran */
    const tocaTodos = (m: Mes, semana: number) => { const fs = losDe(m, semana); if (fs.length) pon(fs, fs.every(f => marcas.get(f) === marca) ? null : marca); };

    const publica = papeles?.artista ? papeles.artista.isPublic : papeles?.proveedor?.isPublic !== false;
    const elegir = (
        <div role="radiogroup" aria-label="Qué quieres marcar" className="flex w-full rounded-full bg-fill p-1">
            {([['no', 'No puedo'], ['si', 'Quiero tocar']] as const).map(([m, dice]) => (
                <button key={m} type="button" role="radio" aria-checked={marca === m} onClick={() => setMarca(m)} className={cn('flex h-11 flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-5 text-[16px] font-semibold', FOCO, marca === m ? 'bg-foreground text-background' : 'text-foreground')}>
                    <span aria-hidden className={cn('flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold', m === 'si' ? 'bg-primary text-primary-foreground' : 'bg-fill-strong text-current line-through', marca === m && m === 'no' && 'bg-background/25')}>7</span>{dice}
                </button>
            ))}
        </div>
    );

    return (
        <div className="lado pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:pb-24">
            <Cabecera titulo="Tu calendario" atras="/profile" bajada={<span className="max-md:hidden">Elige y toca los días. Quien quiera pedirte un bolo lo ve en tu ficha antes de preguntar.</span>}
                alLado={papeles ? <p role="status" className={cn('shrink-0 text-[15px]', estado === 'mal' ? 'font-semibold text-destructive' : 'text-muted-foreground')}>{DICE[estado]}{estado === 'mal' && <button type="button" onClick={guarda} className="ml-1.5 min-h-[44px] underline underline-offset-4">Otra vez</button>}</p> : <></>} />
            <p className="mt-4 text-[16px] leading-snug text-muted-foreground md:hidden">Elige abajo y toca los días. Quien quiera pedirte un bolo lo ve en tu ficha.</p>

            {papeles === null ? <Vacio objeto="/images/3d/calendario.webp" titulo="No se ha podido abrir" onClick={otraVez} boton="Probar otra vez">Hace falta conexión para cambiar tu calendario.</Vacio> : (
                <>
                    <div className="mt-6 hidden w-[360px] md:block">{elegir}</div>
                    {libres.length > 0 && (
                        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[20px] bg-pastel-cielo px-5 py-4 md:max-w-[760px]">
                            <p className="min-w-[220px] flex-1 text-[16px] leading-snug text-foreground"><b className="font-semibold">{libres.length === 1 ? <>Tienes «{tuyos.get(libres[0])}» y ese día sales libre.</> : <>Tienes {libres.length} bolos en días que salen libres.</>}</b> Se verá que no puedes, nunca qué bolo es.</p>
                            <button type="button" onClick={() => pon(libres, 'no')} className={cn(NEGRO, 'h-11 px-5 text-[16px]')}>{libres.length === 1 ? 'Marcar que no puedo' : 'Marcarlos'}</button>
                        </div>
                    )}
                    <div className="mt-8 grid gap-x-12 gap-y-10 md:mt-10 md:grid-cols-2 md:gap-y-12 xl:grid-cols-3" aria-busy={papeles === undefined} onPointerDown={baja} onPointerOver={pasa}>
                        {meses.map(m => <UnMes key={m.clave} m={m} hoy={enTexto(hoy)} marcas={marcas} tuyos={tuyos} listo={!!papeles} alTocar={toca} alTocarTodos={s => tocaTodos(m, s)} />)}
                    </div>
                    <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 md:mt-14">
                        {ficha && !publica && <Link to={cara === 'musico' ? '/panel/perfil' : '/panel/perfil-tecnico'} className={AMARILLO}>Publicar mi ficha</Link>}
                        {ficha && publica && <Link to={papeles?.artista ? `/artist/${papeles.artista.slug}` : `/profile/${uid}?vista=publica`} onClick={guarda} className={ENLACE}>Ver mi ficha como la ve la gente</Link>}
                        {cuantos < 12 && <button type="button" onClick={() => setCuantos(12)} className={ENLACE}>Ver el año entero</button>}
                        {ficha && !publica && <p className="basis-full text-[16px] text-muted-foreground">Tu ficha está sin publicar: hasta entonces, esto solo lo ves tú.</p>}
                    </div>
                </>
            )}
            {papeles && <BarraFija>{elegir}</BarraFija>}
        </div>
    );
}

/** Un mes. Debajo, los bolos que ya tienes */
function UnMes({ m, hoy, marcas, tuyos, listo, alTocar, alTocarTodos }: { m: Mes; hoy: string; marcas: ReadonlyMap<string, Marca>; tuyos: ReadonlyMap<string, string>; listo: boolean; alTocar: (f: string) => void; alTocarTodos: (semana: number) => void }) {
    const apuntado = m.dias.filter(d => !d.pasado && tuyos.has(d.fecha));
    return (
        <section aria-label={`${m.nombre} de ${m.anio}`} className="min-w-0 select-none">
            <h2 className="text-[21px] font-extrabold leading-tight tracking-[-0.028em] text-foreground">{mayuscula(m.nombre)}{m.nombre === 'enero' && <span className="font-medium text-muted-foreground"> {m.anio}</span>}</h2>
            <div className="mt-2 grid grid-cols-7 gap-y-1">
                {LETRA.map((l, i) => <button key={i} type="button" disabled={!listo || !losDe(m, i).length} onClick={() => alTocarTodos(i)} aria-label={`Todos los ${SEMANA[i]} de ${m.nombre}`} className={cn('h-9 rounded-full text-[14px] font-semibold text-muted-foreground enabled:hover:bg-fill enabled:hover:text-foreground', FOCO)}>{l}</button>)}
                {m.dias.map((d, i) => {
                    const es = marcas.get(d.fecha), bolo = d.pasado ? undefined : tuyos.get(d.fecha);
                    return (
                        <button key={d.fecha} type="button" data-fecha={d.pasado || !listo ? undefined : d.fecha} disabled={d.pasado || !listo} aria-pressed={!!es} aria-label={comoSeLee(d.fecha, es, tuyos.get(d.fecha))} aria-current={d.fecha === hoy ? 'date' : undefined}
                            // El ratón ya lo ha pintado al apretar: aquí llegan el dedo y el teclado
                            onClick={e => { if ((e.nativeEvent as globalThis.PointerEvent).pointerType !== 'mouse') alTocar(d.fecha); }}
                            className={cn('group flex h-12 items-center justify-center rounded-full focus-visible:outline-none', !i && COLUMNA[m.empieza])}>
                            <span className={cn('relative flex h-11 w-11 items-center justify-center rounded-full text-[17px] font-semibold transition-colors group-focus-visible:ring-2 group-focus-visible:ring-foreground group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background',
                                d.pasado ? 'font-medium text-muted-foreground/45' : es ? COMO[es] : 'text-foreground group-enabled:group-hover:bg-fill', d.fecha === hoy && !es && 'ring-1 ring-foreground/40')}>
                                {d.n}{bolo && <span aria-hidden className="absolute bottom-[5px] h-[5px] w-[5px] rounded-full bg-foreground" />}
                            </span>
                        </button>
                    );
                })}
            </div>
            {apuntado.length > 0 && <ul className="mt-3 space-y-1.5">{apuntado.map(d => <li key={d.fecha} className="flex gap-3 text-[15px] leading-snug text-muted-foreground"><b className="w-6 shrink-0 text-right font-bold text-foreground">{d.n}</b><span className="min-w-0">{tuyos.get(d.fecha)}</span></li>)}</ul>}
        </section>
    );
}
const COLUMNA = ['col-start-1', 'col-start-2', 'col-start-3', 'col-start-4', 'col-start-5', 'col-start-6', 'col-start-7'];
