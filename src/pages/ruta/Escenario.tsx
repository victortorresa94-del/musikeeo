import { useEffect, useMemo, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useCancionero } from '../../hooks/useCancionero';
import { useRuta } from '../../hooks/useRuta';
import { candidatos, fraseFalta, fraseListos, mensajePara, papelDe, vocesDelSet, type Candidato } from '../../lib/escenario';
import { diaDe } from '../../lib/ruta';
import { sobreFecha } from '../../lib/trato';
import { explorarService, type ProviderConFoto } from '../../services/explorarService';
import type { Artist } from '../../types';
import type { Papel, Puesto } from '../../types/cancionero';
import { CompartirBolo } from '../../components/cancionero/CompartirGrupo';
import { HojaPapeles } from '../../components/escenario/HojaPapeles';
import { HojaPreguntar } from '../../components/escenario/HojaPreguntar';
import { ElegirFormacion, EstaisTodos, PanelPuesto } from '../../components/escenario/PanelPuesto';
import { Tarima } from '../../components/escenario/Tarima';
import { TiraEscenarios } from '../../components/escenario/TiraEscenarios';
import { Ir } from '../../components/ruta/piezas';
import { ENLACE } from '../../components/ui/estilos';
import '../../muro.css';
import '../../escenario.css';

/** El escenario de una fecha: encima, quien ya está; donde falta alguien, un foco. Lo tocas y salen
 *  los que tocan eso (dic-2026, sueño «El escenario»). */
export default function Escenario() {
    const { id = '' } = useParams();
    const [params, setParams] = useSearchParams();
    const { ruta, hoy, listo, uid } = useRuta();
    const { escenarios, canciones, repertorios, ponerEscenario } = useCancionero();
    const [gente, setGente] = useState<{ artistas: Artist[]; tecnicos: ProviderConFoto[] } | null>(null);
    const [sube, setSube] = useState(false);
    const [compartir, setCompartir] = useState(false);
    const [preguntar, setPreguntar] = useState<Candidato[] | null>(null);
    // Lo que has colgado llega de la red: a esas fechas se les da un momento antes de decir que no están
    const [paciencia, setPaciencia] = useState(id.startsWith('evento_'));
    useEffect(() => { const t = window.setTimeout(() => setPaciencia(false), 6000); return () => window.clearTimeout(t); }, []);

    useEffect(() => {
        let vivo = true;
        Promise.all([explorarService.artistas().catch(() => []), explorarService.tecnicos().catch(() => [])]).then(([artistas, tecnicos]) => { if (vivo) setGente({ artistas, tecnicos }); });
        return () => { vivo = false; };
    }, []);

    const f = ruta.find(x => x.id === id);
    const puestos = useMemo(() => escenarios.find(e => e.id === id)?.puestos ?? [], [escenarios, id]);
    const pedido = params.get('puesto'), n = pedido === null ? -1 : Number(pedido);
    const primero = puestos.findIndex(p => p.estado === 'falta');
    const marcado = puestos[n] ? n : pedido === 'nadie' ? -1 : primero >= 0 ? primero : puestos.findIndex(p => p.estado === 'preguntado');
    const puesto = marcado >= 0 ? puestos[marcado] : undefined;
    const donde = f?.ciudad ?? '';

    const { deEste, porUid } = useMemo(() => {
        if (!puesto) return { deEste: [], porUid: new Map<string, Candidato>() };
        const todos = candidatos(puesto.papel, { artistas: gente?.artistas ?? [], tecnicos: gente?.tecnicos ?? [], donde, fuera: [uid] });
        const no = new Set([...(puesto.preguntados ?? []), ...puestos.map(p => p.uid)]);
        return { deEste: todos.filter(c => !no.has(c.uid)).slice(0, 12), porUid: new Map(todos.map(c => [c.uid, c])) };
    }, [puesto, puestos, gente, donde, uid]);
    const conocidos = useMemo(() => {
        const cuenta = new Map<string, number>();
        for (const e of escenarios) for (const p of e.puestos) if (p.nombre && p.papel === puesto?.papel) cuenta.set(p.nombre, (cuenta.get(p.nombre) ?? 0) + 1);
        return [...cuenta].sort((a, b) => b[1] - a[1]).map(([x]) => x).filter(x => !puestos.some(p => p.nombre === x));
    }, [escenarios, puestos, puesto?.papel]);
    const voces = useMemo(() => {
        const sets = f?.set ? [f.set] : (f?.bolo?.sets ?? []).flatMap(s => repertorios.find(r => r.id === s.repertorioId) ?? []);
        const ids = new Set(sets.flatMap(s => s.canciones));
        return vocesDelSet(canciones.filter(c => ids.has(c.id)));
    }, [f, repertorios, canciones]);

    if (!f) return listo && !paciencia ? <Navigate to="/ruta" replace /> : <div className="min-h-[80vh]" />;
    if (f.clase === 'libre' || f.clase === 'apuntado') return <Navigate to={`/ruta?d=${f.id}`} replace />;

    const guardar = (p: Puesto[]) => ponerEscenario(f.id, p);
    const irA = (i: number | 'nadie' | null) => setParams(p => { const x = new URLSearchParams(p); if (i === null) x.delete('puesto'); else x.set('puesto', String(i)); return x; }, { replace: true, preventScrollReset: true });
    const cambiar = (p: Puesto) => {
        guardar(puestos.map((q, i) => i === marcado ? p : q));
        if (p.estado === 'listo' && puesto?.estado !== 'listo') { toast.success(p.nombre ? `${p.nombre} está en tu escenario` : `${papelDe(p.papel).nombre}, en su sitio`); irA(p.nombre ? null : marcado); }
    };
    const quitar = () => {
        const antes = puestos;
        guardar(puestos.filter((_, i) => i !== marcado));
        irA(null);
        toast(`${papelDe(puestos[marcado].papel).nombre}: quitado`, { action: { label: 'Deshacer', onClick: () => guardar(antes) } });
    };
    const subir = (papel: Papel) => { guardar([...puestos, { papel, estado: 'falta' }]); irA(puestos.length); setSube(false); };
    const mensaje = puesto ? mensajePara(puesto.papel, { cuando: diaDe(f, hoy).replace(/^(?!Hoy|Mañana|Ayer)/, 'el '), hora: f.hora, donde: f.ciudad || f.lugar, titulo: f.titulo }) : '';
    const preguntado = (uids: string[]) => {
        setPreguntar(null);
        if (!puesto) return;
        guardar(puestos.map((q, i) => i === marcado ? { papel: q.papel, estado: 'preguntado', preguntados: [...new Set([...(q.preguntados ?? []), ...uids])] } : q));
        irA(marcado);
        toast.success(`Enviado${uids.length === 1 ? '' : uids.length === 2 ? ' a los dos' : ' a los tres'}. Te contestan en Mensajes`);
    };

    const dia = diaDe(f, hoy), sitio = f.ciudad ? `${dia} en ${f.ciudad}` : `${dia}, ${f.titulo}`;
    const otras = (clase: string) => (
        <p className={`flex flex-wrap items-center gap-x-6 ${clase}`}>
            <button type="button" onClick={() => setSube(true)} className={`${ENLACE} gap-1.5`}><Plus aria-hidden className="h-[18px] w-[18px]" strokeWidth={2.6} />Añadir a alguien</button>
            <Ir a={`/ruta?d=${f.id}`}>Ver la fecha entera</Ir>
        </p>
    );
    return (
        <div className="lado pt-3 md:pt-8 pb-10 md:pb-16">
            <div className="grid gap-x-14 xl:gap-x-20 lg:grid-cols-[minmax(0,1.48fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                    <p className="text-[16px] font-semibold text-muted-foreground md:hidden">{sitio}{f.hora ? `, a las ${f.hora}` : ''}</p>
                    <h1 className="text-[clamp(32px,9vw,38px)] md:text-[clamp(38px,3.7vw,58px)] font-extrabold leading-[1.02] tracking-[-0.04em] text-foreground text-balance">
                        <span className="max-md:hidden">{sitio}.<br /></span>{fraseFalta(puestos)}<span className="max-md:hidden">{puestos.length ? '.' : ''}</span>
                    </h1>
                    {fraseListos(puestos) && fraseFalta(puestos) !== 'Estáis todos' && <p className="mt-2 text-[17px] md:text-[19px] text-muted-foreground max-md:hidden">{fraseListos(puestos)}</p>}
                    <Tarima puestos={puestos} marcado={marcado} alTocar={i => irA(i === marcado ? 'nadie' : i)} className="max-md:-mx-3 mt-1 md:mt-0" />
                    {otras('relative z-10 -mt-1 max-lg:hidden')}
                </div>

                <div className="min-w-0 max-md:mt-2 max-lg:mt-7 lg:flex lg:flex-col lg:justify-end lg:pt-4">
                    {!puestos.length ? <ElegirFormacion voces={voces} alMontar={p => { guardar(p); irA('nadie'); }} />
                        : puesto ? (
                            <PanelPuesto key={`${marcado}${puesto.estado}`} puesto={puesto} donde={donde} gente={deEste} cargando={!gente} porUid={porUid} conocidos={conocidos} mensaje={mensaje}
                                alCambiar={cambiar} alQuitar={quitar} alPreguntar={setPreguntar} alMuro={`/publicar?para=grupo&papel=${puesto.papel}&dia=${f.dia}${f.ciudad ? `&donde=${encodeURIComponent(f.ciudad)}` : ''}`} />
                        ) : (
                            <EstaisTodos puestos={puestos} alTocar={irA}>
                                {f.bolo && <p className="mt-4"><button type="button" onClick={() => setCompartir(true)} className={ENLACE}>Pasárselo a la banda</button></p>}
                            </EstaisTodos>
                        )}
                </div>
            </div>

            {otras('mt-3 justify-center lg:hidden')}
            <TiraEscenarios ruta={ruta} actual={f.id} hoy={hoy} escenarios={escenarios} />

            <HojaPapeles abierta={sube} onCerrar={() => setSube(false)} alElegir={subir} />
            <HojaPreguntar gente={preguntar} texto={mensaje} sobre={puesto ? sobreFecha({ titulo: `${papelDe(puesto.papel).nombre}${f.titulo && f.titulo !== 'Bolo' ? `, ${f.titulo}` : ''}`, fecha: f.dia, hora: f.hora, sitio: f.ciudad || f.lugar }) : undefined} onCerrar={() => setPreguntar(null)} alPreguntar={preguntado} />
            {f.bolo && <CompartirBolo abierta={compartir} onCerrar={() => setCompartir(false)} bolo={f.bolo} />}
        </div>
    );
}
