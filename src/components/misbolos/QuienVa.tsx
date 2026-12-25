import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronRight, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useCancionero } from '../../hooks/useCancionero';
import { candidatos, colocar, FORMACIONES, mensajePara, montar, papelDe, vocesDelSet, type Candidato } from '../../lib/escenario';
import { esEjemplo } from '../../lib/ejemplo';
import { diaDe, type Fecha } from '../../lib/misBolos';
import { enCorto } from '../../lib/texto';
import { sobreFecha } from '../../lib/trato';
import { cn } from '../../lib/utils';
import { explorarService, type ProviderConFoto } from '../../services/explorarService';
import type { Artist } from '../../types';
import type { Papel, Puesto, Repertorio } from '../../types/cancionero';
import { HojaPapeles } from '../escenario/HojaPapeles';
import { HojaPreguntar } from '../escenario/HojaPreguntar';
import { Parte } from '../ficha/Marco';
import { Eleccion } from '../ui/campos';
import { HojaPuesto } from './HojaPuesto';

const FONDOS = ['bg-pastel-mantequilla', 'bg-pastel-cielo', 'bg-pastel-melocoton', 'bg-pastel-menta', 'bg-pastel-lavanda', 'bg-pastel-rosa'];

/** Quién va a ese bolo: cada uno con su cara y, donde falta alguien, a quién preguntar. El día del
 *  bolo se marca quién ha llegado */
export function QuienVa({ f, hoy, uid, sets, esHoy }: { f: Fecha; hoy: Date; uid: string | null; sets: Repertorio[]; esHoy: boolean }) {
    const { escenarios, canciones, ponerEscenario } = useCancionero(), [params, setParams] = useSearchParams();
    const puestos = useMemo(() => escenarios.find(e => e.id === f.id)?.puestos ?? [], [escenarios, f.id]);
    const [gente, setGente] = useState<{ artistas: Artist[]; tecnicos: ProviderConFoto[] } | null>(null);
    const [sube, setSube] = useState(false), [preguntar, setPreguntar] = useState<Candidato | null>(null);
    useEffect(() => {
        let vivo = true;
        void Promise.all([explorarService.artistas().catch(() => []), explorarService.tecnicos().catch(() => [])]).then(([artistas, tecnicos]) => { if (vivo) setGente({ artistas: artistas.filter(a => !esEjemplo(a)), tecnicos: tecnicos.filter(t => !esEjemplo(t)) }); });
        return () => { vivo = false; };
    }, []);

    // El puesto abierto va en la dirección: a él llegan los avisos, y «atrás» lo cierra
    const n = params.has('puesto') ? Number(params.get('puesto')) : -1, puesto = puestos[n] as Puesto | undefined;
    const abre = (i: number | null) => setParams(p => { if (i === null) p.delete('puesto'); else p.set('puesto', String(i)); return p; }, { replace: true, preventScrollReset: true });
    const guardar = (p: Puesto[]) => ponerEscenario(f.id, p), cambiar = (i: number, p: Puesto) => guardar(puestos.map((q, k) => k === i ? p : q));

    const voces = useMemo(() => { const ids = new Set(sets.flatMap(s => s.canciones)); return vocesDelSet(canciones.filter(c => ids.has(c.id))); }, [sets, canciones]);
    const { deEste, porUid } = useMemo(() => {
        if (!puesto) return { deEste: [], porUid: new Map<string, Candidato>() };
        const todos = candidatos(puesto.papel, { artistas: gente?.artistas ?? [], tecnicos: gente?.tecnicos ?? [], donde: f.ciudad, fuera: [uid] }), no = new Set([...(puesto.preguntados ?? []), ...puestos.map(p => p.uid)]);
        return { deEste: todos.filter(c => !no.has(c.uid)).slice(0, 12), porUid: new Map(todos.map(c => [c.uid, c])) };
    }, [puesto, puestos, gente, f.ciudad, uid]);
    // Los nombres que ya han salido en otros bolos para ese papel, para no volver a escribirlos
    const conocidos = useMemo(() => {
        const cuenta = new Map<string, number>();
        for (const e of escenarios) for (const p of e.puestos) if (p.nombre && p.papel === puesto?.papel) cuenta.set(p.nombre, (cuenta.get(p.nombre) ?? 0) + 1);
        return [...cuenta].sort((a, b) => b[1] - a[1]).map(([x]) => x).filter(x => !puestos.some(p => p.nombre === x)).slice(0, 6);
    }, [escenarios, puestos, puesto?.papel]);

    const quitar = () => {
        const antes = puestos;
        guardar(puestos.filter((_, i) => i !== n));
        abre(null);
        toast(`${papelDe(puestos[n].papel).nombre}: quitado`, { action: { label: 'Deshacer', onClick: () => guardar(antes) } });
    };
    const mas = (papel: Papel) => { guardar([...puestos, { papel, estado: 'falta' }]); setSube(false); abre(puestos.length); };
    const mensaje = puesto ? mensajePara(puesto.papel, { cuando: diaDe(f, hoy).replace(/^(?!Hoy|Mañana|Ayer)/, 'el '), hora: f.hora, donde: f.ciudad || f.lugar, titulo: f.titulo }) : '';
    const preguntado = (uids: string[]) => {
        setPreguntar(null);
        if (!puesto) return;
        cambiar(n, { papel: puesto.papel, estado: 'preguntado', preguntados: [...new Set([...(puesto.preguntados ?? []), ...uids])] });
        toast.success('Enviado. Te contesta en Mensajes');
    };

    const listos = puestos.filter(p => p.estado === 'listo'), aqui = listos.filter(p => p.aqui).length, caras = colocar(puestos);
    if (!puestos.length) return (
        <Parte titulo="Quién va">
            <p className="mt-2 text-[16px] leading-snug text-muted-foreground md:text-[17px]">Di qué sois y verás de un vistazo quién falta. Luego se cambia.</p>
            <div className="mt-4 flex flex-wrap gap-2">{FORMACIONES.map(x => <Eleccion key={x.id} puesta={false} onClick={() => guardar(montar(x.papeles, voces))}>{x.nombre}</Eleccion>)}</div>
        </Parte>
    );
    return (
        <Parte titulo="Quién va" dato={esHoy ? `${aqui} de ${puestos.length} han llegado` : `${listos.length} de ${puestos.length}`}>
            <ul className="mt-2 divide-y divide-hairline">
                {puestos.map((p, i) => {
                    const papel = papelDe(p.papel), foto = p.uid && gente?.artistas.find(a => a.userId === p.uid)?.profilePhoto, falta = p.estado === 'falta', cuantos = p.preguntados?.length ?? 0;
                    return (
                        <li key={i} className="flex items-center gap-3 py-2.5">
                            <button type="button" onClick={() => abre(i)} className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3.5 text-left">
                                <span className={cn('relative h-14 w-14 shrink-0 overflow-hidden rounded-full', falta ? 'bg-fill' : FONDOS[i % FONDOS.length])}>
                                    <img src={foto || `/images/figuras/m/${caras[i].figura}.webp`} alt="" loading="lazy" decoding="async" className={foto ? 'h-full w-full object-cover' : cn('absolute left-1/2 top-[9%] h-[150%] w-auto max-w-none -translate-x-1/2', falta && 'opacity-35 grayscale')} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[17px] font-semibold leading-snug text-foreground">{p.nombre || papel.nombre}</span>
                                    <span className="block truncate text-[15px] leading-snug text-muted-foreground">{falta ? 'Falta' : p.estado === 'preguntado' ? cuantos > 1 ? `Has preguntado a ${cuantos}` : 'Esperando respuesta' : p.nombre ? papel.nombre : 'Poner nombre'}</span>
                                </span>
                                {!falta && !esHoy && <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />}
                            </button>
                            {falta ? <button type="button" onClick={() => abre(i)} aria-label={`Buscar: ${papel.nombre}`} className="pulsable h-11 shrink-0 rounded-full bg-foreground px-5 text-[16px] font-semibold text-background">Buscar</button>
                                : esHoy && p.estado === 'listo' && (
                                    <button type="button" role="switch" aria-checked={!!p.aqui} aria-label={`${p.nombre || papel.nombre}: ha llegado`} onClick={() => { navigator.vibrate?.(8); cambiar(i, { ...p, aqui: !p.aqui }); }}
                                        className={cn('pulsable flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[16px] font-semibold', p.aqui ? 'bg-pastel-menta text-foreground' : 'bg-fill-strong text-foreground')}>{p.aqui && <Check aria-hidden className="h-[18px] w-[18px]" strokeWidth={3} />}{p.aqui ? 'Aquí' : 'Ha llegado'}</button>
                                )}
                        </li>
                    );
                })}
                <li>
                    <button type="button" onClick={() => setSube(true)} className="flex min-h-[72px] w-full items-center gap-3.5 text-left text-[17px] font-semibold text-foreground">
                        <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-fill"><Plus className="h-6 w-6" strokeWidth={2.4} /></span>Añadir a alguien
                    </button>
                </li>
            </ul>
            <HojaPapeles abierta={sube} onCerrar={() => setSube(false)} alElegir={mas} />
            <HojaPuesto puesto={preguntar ? undefined : puesto} donde={f.ciudad} gente={deEste} cargando={!gente} porUid={porUid} conocidos={conocidos} mensaje={mensaje}
                publicar={`/publicar?para=grupo&papel=${puesto?.papel}&dia=${f.dia}${f.ciudad ? `&donde=${encodeURIComponent(f.ciudad)}` : ''}`}
                onCerrar={() => abre(null)} alCambiar={p => cambiar(n, p)} alQuitar={quitar} alPreguntar={setPreguntar} />
            <HojaPreguntar gente={preguntar && [preguntar]} titulo={preguntar ? `Preguntar a ${enCorto(preguntar.nombre, 18)}` : undefined} texto={mensaje} onCerrar={() => setPreguntar(null)} alPreguntar={preguntado}
                sobre={puesto && sobreFecha({ titulo: `${papelDe(puesto.papel).nombre}${f.titulo !== 'Bolo' ? `, ${f.titulo}` : ''}`, fecha: f.dia, hora: f.hora, sitio: f.ciudad || f.lugar })} />
        </Parte>
    );
}
