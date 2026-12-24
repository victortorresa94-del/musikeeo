import { useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMiFicha, type Guardado } from '../../hooks/useMiFicha';
import { useRuta } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { cuelgaDe } from '../../lib/carteles';
import { comoSeLee, losDe, marcar, marcasDe, mesesDesde, sinTachar, type Marca, type Mes } from '../../lib/miCalendario';
import { CARA_DE, type Cara } from '../../lib/miFicha';
import { enTexto } from '../../lib/portada';
import { cn } from '../../lib/utils';
import { Redondo, Titular, Trazo } from '../../components/muro/Descolgado';
import { ParedDeFondo } from '../../components/muro/ParedDeFondo';
import { AMARILLO, ENLACE, GRIS } from '../../components/ruta/piezas';
import '../../mificha.css';

const DICE: Record<Guardado, string> = { quieto: 'Se guarda solo', guardando: 'Guardando…', guardado: 'Guardado', esperando: 'Se guardará cuando haya cobertura', mal: 'No se ha guardado.' };
const SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos'];
const LETRA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** Tu calendario de pared. Las salas ya tienen el suyo: sus fechas están en la ruta */
export default function MiCalendario() {
    const { userProfile } = useAuth(), cara = CARA_DE[userProfile?.primaryMode ?? 'musician'];
    return cara === 'sala' ? <Navigate to="/ruta" replace /> : <Calendario key={cara} cara={cara} />;
}

function Calendario({ cara }: { cara: Cara }) {
    const { uid, papeles, estado, cambia, guarda, otraVez } = useMiFicha(cara), { ruta, hoy } = useRuta(), navigate = useNavigate();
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

    const volver = () => { if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) navigate(-1); else navigate('/profile'); };
    const publica = papeles?.artista ? papeles.artista.isPublic : papeles?.proveedor?.isPublic !== false;
    const rotuladores = (
        <div role="radiogroup" aria-label="Con qué rotulador" className="rotuladores">
            {([['no', 'No puedo'], ['si', 'Quiero tocar']] as const).map(([m, dice]) => (
                <button key={m} type="button" role="radio" aria-checked={marca === m} onClick={() => setMarca(m)} className={`rotulador es-${m}`}><span aria-hidden className="punta" /><span className="cuerpo">{dice}</span></button>
            ))}
        </div>
    );

    return (
        <div className="lado pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:pb-24">
            <ParedDeFondo />
            <div className="sticky top-[calc(env(safe-area-inset-top)+10px)] z-20 flex h-11 items-center md:hidden"><Redondo onClick={volver} etiqueta="Volver"><Trazo n="atras" /></Redondo></div>
            <button type="button" onClick={volver} className="mt-3 hidden h-11 items-center gap-2 text-[16px] font-semibold text-foreground/75 hover:text-foreground md:inline-flex"><Trazo n="atras" className="h-5 w-5" /> Volver</button>
            <header className="calendario-alto">
                <div className="min-w-0">
                    <p className="flex flex-wrap items-baseline gap-x-5"><span className="font-mano text-[29px] leading-none text-foreground md:text-[36px]">Tu calendario</span>
                        {papeles && <span role="status" className={cn('text-[15px] text-muted-foreground md:text-[16px]', estado === 'mal' && 'font-semibold text-destructive')}>{DICE[estado]}{estado === 'mal' && <button type="button" onClick={guarda} className="ml-2 min-h-[44px] underline underline-offset-4">Probar otra vez</button>}</span>}</p>
                    <div className="mt-3"><Titular>¿Qué días puedes tocar?</Titular></div>
                    <p className="mt-4 max-w-[36em] text-[18px] leading-[1.45] text-foreground/80 text-balance md:text-[20px]">Elige rotulador y toca los días. Quien quiera pedirte un bolo lo ve en tu ficha antes de preguntar.</p>
                </div>
                <div className="max-md:hidden">{rotuladores}</div>
            </header>

            {papeles === null ? (
                <div className="mt-10"><p className="text-[19px] text-foreground">No se ha podido abrir tu calendario. Hace falta conexión.</p><button type="button" onClick={otraVez} className={`${GRIS} mt-5`}>Probar otra vez</button></div>
            ) : (
                <>
                    {libres.length > 0 && (
                        <div className="recado">
                            <p>{libres.length === 1 ? <>Tienes «{tuyos.get(libres[0])}» y ese día aquí sale libre.</> : <>Tienes {libres.length} bolos en tu ruta que aquí salen libres.</>}</p>
                            <button type="button" onClick={() => pon(libres, 'no')}>{libres.length === 1 ? 'Tacharlo' : 'Tacharlos'}</button>
                            <small>Se ve que no puedes, nunca qué bolo es.</small>
                        </div>
                    )}
                    <div className="meses" aria-busy={papeles === undefined} onPointerDown={baja} onPointerOver={pasa}>
                        {meses.map(m => <Hoja key={m.clave} m={m} hoy={enTexto(hoy)} marcas={marcas} tuyos={tuyos} listo={!!papeles} alTocar={toca} alTocarTodos={s => tocaTodos(m, s)} />)}
                    </div>
                    <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 md:mt-14">
                        {ficha && !publica && <Link to={cara === 'musico' ? '/panel/perfil' : '/panel/perfil-tecnico'} className={AMARILLO}>Colgar mi ficha</Link>}
                        {ficha && publica && <Link to={papeles?.artista ? `/artist/${papeles.artista.slug}` : `/profile/${uid}?vista=publica`} onClick={guarda} className={ENLACE}>Ver mi ficha como la ve la gente</Link>}
                        {cuantos < 12 && <button type="button" onClick={() => setCuantos(12)} className={ENLACE}>Ver el año entero</button>}
                        {ficha && !publica && <p className="basis-full text-[17px] text-foreground/75">Tu ficha está sin colgar: hasta que la cuelgues, esto solo lo ves tú.</p>}
                    </div>
                </>
            )}
            {papeles && createPortal(
                <div className="fixed inset-x-0 bottom-0 z-[45] md:hidden">
                    <span aria-hidden className="cristal absolute inset-0 border-t border-hairline" />
                    <div className="relative px-4 pb-[calc(0.7rem+env(safe-area-inset-bottom))] pt-2.5">{rotuladores}</div>
                </div>, document.body)}
        </div>
    );
}

/** Un mes en su hoja. Debajo, lo que tienes apuntado, a mano */
function Hoja({ m, hoy, marcas, tuyos, listo, alTocar, alTocarTodos }: { m: Mes; hoy: string; marcas: ReadonlyMap<string, Marca>; tuyos: ReadonlyMap<string, string>; listo: boolean; alTocar: (f: string) => void; alTocarTodos: (semana: number) => void }) {
    const apuntado = m.dias.filter(d => !d.pasado && tuyos.has(d.fecha));
    return (
        <section aria-label={`${m.nombre} de ${m.anio}`} className="mes" style={cuelgaDe(m.clave, 0.7) as CSSProperties}>
            <h2>{m.nombre}{m.nombre === 'enero' && <small>{m.anio}</small>}</h2>
            <div className="mes-dias">
                {LETRA.map((l, i) => <button key={i} type="button" disabled={!listo || !losDe(m, i).length} onClick={() => alTocarTodos(i)} aria-label={`Todos los ${SEMANA[i]} de ${m.nombre}`} className="mes-letra">{l}</button>)}
                {m.dias.map((d, i) => {
                    const es = marcas.get(d.fecha), bolo = tuyos.get(d.fecha);
                    return (
                        <button key={d.fecha} type="button" data-fecha={d.pasado || !listo ? undefined : d.fecha} disabled={d.pasado || !listo} aria-pressed={!!es} aria-label={comoSeLee(d.fecha, es, bolo)} aria-current={d.fecha === hoy ? 'date' : undefined}
                            // El ratón ya lo ha pintado al apretar: aquí llegan el dedo y el teclado
                            onClick={e => { if ((e.nativeEvent as globalThis.PointerEvent).pointerType !== 'mouse') alTocar(d.fecha); }}
                            style={i ? undefined : { gridColumnStart: m.empieza + 1 }} className={cn('mes-dia', es && `es-${es}`, bolo && !d.pasado && 'es-bolo')}><span>{d.n}</span></button>
                    );
                })}
            </div>
            {apuntado.length > 0 && <ul className="mes-notas">{apuntado.map(d => <li key={d.fecha}><b>{d.n}</b> {tuyos.get(d.fecha)}</li>)}</ul>}
        </section>
    );
}
