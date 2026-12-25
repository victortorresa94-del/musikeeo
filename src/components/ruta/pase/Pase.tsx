import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useCancionero } from '../../../hooks/useCancionero';
import { useAOscuras } from '../../../hooks/useTheme';
import { enlacesMapa } from '../../../lib/compartirBolo';
import { FORMACIONES, montar, vocesDelSet } from '../../../lib/escenario';
import { momentoDe, pasoDe, setDeAhora } from '../../../lib/pase';
import { horarioDe, type Fecha } from '../../../lib/ruta';
import type { Puesto } from '../../../types/cancionero';
import { CompartirBolo } from '../../cancionero/CompartirGrupo';
import { useBolo } from '../../detalle-bolo/useBolo';
import { ParedDeFondo } from '../../muro/ParedDeFondo';
import { RelojLed } from '../../web/RelojLed';
import { PorHacer } from '../FechaPropia';
import { AMARILLO, ENLACE, GRIS } from '../../ui/estilos';
import { Credencial } from './Credencial';
import { Mesa } from './Mesa';
import { SetPegado } from './SetPegado';
import '../../../pase.css';

const DE = { musician: 'Artista', organizer: 'Organiza', provider: 'Técnico' } as const;

/** El día del bolo se apaga la luz y sales al backstage: tu pase, cuánto falta, por dónde vais, quién
 *  ha llegado y el set (dic-2026, sueño «El backstage») */
export function Pase({ f, children }: { f: Fecha; children?: React.ReactNode }) {
    useAOscuras();
    const { user, userProfile } = useAuth(), { repertorios, canciones, escenarios, ponerEscenario } = useCancionero();
    const [ahora, setAhora] = useState(() => new Date()), [compartir, setCompartir] = useState(false);
    useEffect(() => { const t = window.setInterval(() => setAhora(new Date()), 10_000); return () => window.clearInterval(t); }, []);

    const sets = useMemo(() => f.set ? [{ r: f.set, hora: f.hora }] : (f.bolo?.sets ?? []).flatMap(s => { const r = repertorios.find(x => x.id === s.repertorioId); return r ? [{ r, hora: s.hora ?? '' }] : []; }), [f, repertorios]);
    const puestos = escenarios.find(e => e.id === f.id)?.puestos ?? [];
    const horario = horarioDe(f), paso = pasoDe(horario, f, ahora), { frase, fase } = momentoDe(f, horario, ahora, f.clase !== 'apuntado');
    const toca = sets[setDeAhora(sets, f, ahora)], direccion = f.bolo?.direccion || f.lugar;
    const llega = horario.find(h => /llega/i.test(h.que) && h.hora)?.hora, llegada = llega === f.hora ? undefined : llega;
    const guardar = (p: Puesto[]) => ponerEscenario(f.id, p);
    const nombre = userProfile?.displayName?.split(' ')[0] || user?.displayName?.split(' ')[0] || '';
    const hojas = sets.length > 0 && <div className="grid gap-9">{sets.slice(0, 2).map(s => <SetPegado key={s.r.id} r={s.r} hora={sets.length > 1 ? s.hora : undefined} canciones={canciones} />)}</div>;

    return (
        <div className="lado pase-escena">
            <ParedDeFondo escena="noche" />
            <div className="pase-arriba">
                <Credencial f={f} puestos={puestos} papel={DE[userProfile?.primaryMode ?? 'musician']} nombre={nombre} llegada={llegada} />
                <div className="min-w-0 md:pt-14">
                    <span className="reloj-caja"><RelojLed hora={`${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`} /></span>
                    <h1 className="text-[clamp(36px,10.4vw,44px)] md:mt-7 md:text-[clamp(44px,4.4vw,64px)] font-extrabold leading-[1] tracking-[-0.04em] text-foreground text-balance">{frase}</h1>
                    <p className="mt-3 max-w-[30em] text-[18px] md:text-[21px] leading-snug text-foreground/80 text-balance">{f.titulo}{f.lugar && <span className="pase-lugar">. {f.lugar}</span>}</p>
                    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                        {toca?.r.canciones.length ? <Link to={`/cancionero/repertorio/${toca.r.id}/tocar`} className={AMARILLO}>{fase === 'hecho' ? 'Abrir el set' : 'Tocar'}</Link>
                            : f.clase !== 'apuntado' && <Link to={f.bolo ? `/cancionero/bolo/${f.bolo.id}` : '/cancionero?ver=repertorios'} className={AMARILLO}>Elegir el set</Link>}
                        {direccion && <a href={enlacesMapa(direccion).google} target="_blank" rel="noopener noreferrer" className={toca || f.clase !== 'apuntado' ? GRIS : AMARILLO}>Cómo llegar</a>}
                        {f.bolo && <button type="button" onClick={() => setCompartir(true)} className={ENLACE}>Pasárselo a la banda</button>}
                        {f.clase === 'apuntado' && <DeOtro f={f} />}
                    </div>
                    {horario.length > 0 && (
                        <ol className="mt-9 md:mt-11 grid gap-1.5">
                            {horario.map((h, i) => (
                                <li key={i} aria-current={i === paso.ahora ? 'step' : undefined} className={`flex items-baseline gap-4 leading-tight ${i === paso.ahora ? 'text-[25px] md:text-[32px] font-bold tracking-[-0.03em] text-foreground py-1' : `text-[18px] md:text-[21px] ${paso.pasadas[i] ? 'text-foreground/45' : 'text-foreground/80'}`}`}>
                                    <span className="w-[3.1em] shrink-0 tabular-nums">{h.hora}</span>
                                    <span className="min-w-0">{h.que}{h.hasta ? `, hasta las ${h.hasta}` : ''}</span>
                                </li>
                            ))}
                        </ol>
                    )}
                </div>
                {hojas && <div className="max-xl:hidden pt-12">{hojas}</div>}
            </div>

            {f.clase !== 'apuntado' && (puestos.length > 0
                ? <Mesa id={f.id} puestos={puestos} alCambiar={guardar} />
                : <section className="mt-14 md:mt-20">
                    <h2 className="text-[22px] md:text-[28px] font-bold leading-tight tracking-[-0.025em] text-foreground">¿Quién toca?</h2>
                    <p className="mt-2 text-[17px] text-foreground/80">Di quiénes sois y aquí irás viendo quién ha llegado.</p>
                    <p className="mt-1.5 flex flex-wrap gap-x-6">{FORMACIONES.map(x => <button key={x.id} type="button" className={ENLACE} onClick={() => { const ids = new Set(sets.flatMap(s => s.r.canciones)); guardar(montar(x.papeles, vocesDelSet(canciones.filter(c => ids.has(c.id))))); }}>{x.nombre}</button>)}</p>
                </section>)}

            <div className="mt-14 grid gap-x-16 gap-y-12 md:mt-20 md:grid-cols-2 xl:max-w-[680px] xl:grid-cols-1">
                {hojas && <div className="xl:hidden">{hojas}</div>}
                {f.clase !== 'apuntado' && <PorHacer f={f} />}
            </div>
            {children}
            {f.bolo && <CompartirBolo abierta={compartir} onCerrar={() => setCompartir(false)} bolo={f.bolo} />}
        </div>
    );
}

/** El bolo es de otra persona: escribirle o pasarlo a los tuyos, con su set y su gente */
function DeOtro({ f }: { f: Fecha }) {
    const navigate = useNavigate(), { crearBolo } = useCancionero(), e = f.evento!, { organizador, escribirA } = useBolo(e.id, e);
    const suyo = (organizador?.displayName || e.organizerName || '').split(' ')[0];
    return (
        <>
            <button type="button" onClick={() => void escribirA(e.organizerId)} className={ENLACE}>{suyo ? `Escribir a ${suyo}` : 'Escribir a quien organiza'}</button>
            <button type="button" className={ENLACE} onClick={() => { const b = crearBolo({ titulo: e.title, fecha: f.dia, lugar: f.lugar || undefined, horario: horarioDe(f) }); navigate(`/ruta?d=bolo_${b.id}`, { replace: true }); }}>Poner mi set</button>
        </>
    );
}
