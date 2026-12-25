import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Cabecera } from '../../components/layout/Cabecera';
import { PieLegal } from '../../components/layout/PieLegal';
import { Destacado } from '../../components/misbolos/Destacado';
import { FilaFecha } from '../../components/misbolos/FilaFecha';
import { NuevaFecha } from '../../components/misbolos/NuevaFecha';
import { Contestados } from '../../components/perfil/Contestados';
import { Segmentos, Vacio } from '../../components/tarjetas/Controles';
import { FilaBolo, FilaSeBusca, TarjetaBolo, TarjetaSeBusca } from '../../components/tarjetas/Tarjetas';
import { Tira } from '../../components/tarjetas/Tira';
import { GRIS, NEGRO, SECCION } from '../../components/ui/estilos';
import { useCancionero } from '../../hooks/useCancionero';
import { useAhora } from '../../hooks/useHoy';
import { useOrdenador } from '../../hooks/useMedia';
import { useMisBolos } from '../../hooks/useMisBolos';
import { usePendientes } from '../../hooks/usePendientes';
import { useTitulo } from '../../hooks/useTitulo';
import { dia } from '../../lib/dias';
import { boloDeHoy } from '../../lib/elDia';
import type { Fecha } from '../../lib/misBolos';
import { esNota } from '../../lib/oferta';
import { contestados } from '../../lib/perfil';
import { mayuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';

const mesDe = (f: Fecha) => { const d = dia(f.dia), otro = d.getFullYear() !== new Date().getFullYear(); return mayuscula(d.toLocaleDateString('es-ES', { month: 'long' })) + (otro ? ` de ${d.getFullYear()}` : ''); };

/** Mis bolos: el que viene en grande, los demás por meses y los que han pasado. Y para los días que
 *  tienes libres, los bolos que buscan a alguien como tú */
export default function MisBolos() {
    const { vienen, pasadas, paraTi, hoy, listo, modo } = useMisBolos(), ahora = useAhora(), grande = useOrdenador();
    const { escenarios, repertorios } = useCancionero(), { lista: esperan } = usePendientes(), [params, setParams] = useSearchParams(), navigate = useNavigate();
    useTitulo('Mis bolos');

    const organiza = modo === 'organizer', enPasados = params.get('ver') === 'pasados' && pasadas.length > 0;
    const abrir = () => { if (organiza) navigate('/publicar'); else setParams(p => { p.set('nueva', '1'); return p; }, { replace: true }); };
    const cerrar = () => setParams(p => { p.delete('nueva'); p.delete('dia'); return p; }, { replace: true });
    const puestosDe = (f: Fecha) => escenarios.find(e => e.id === f.id)?.puestos ?? [], apuntadosA = (f: Fecha) => f.evento ? esperan.filter(a => a.eventId === f.evento!.id).length : 0;

    // De madrugada, el bolo de anoche sigue siendo el de hoy
    const esHoy = boloDeHoy([...pasadas.slice(0, 2), ...vienen], ahora), primero = esHoy ?? vienen[0], lista = enPasados ? pasadas : vienen.filter(f => f !== primero);
    const meses = lista.reduce<{ mes: string; fechas: Fecha[] }[]>((ms, f) => { const mes = mesDe(f), u = ms[ms.length - 1]; if (u?.mes === mes) u.fechas.push(f); else ms.push({ mes, fechas: [f] }); return ms; }, []);
    const boton = (clase: string) => <button type="button" onClick={abrir} className={clase}><Plus aria-hidden className="h-5 w-5" strokeWidth={2.6} />{organiza ? 'Publicar un bolo' : 'Apuntar un bolo'}</button>;
    // En el ordenador, al lado: los bolos para tus días libres o, si organizas, quién espera que le contestes.
    // Sin nada que poner ahí, las fechas ocupan el ancho en dos columnas
    const toca = useMemo(() => contestados(vienen.flatMap(f => f.clase === 'publicado' && f.evento ? [f.evento] : []), esperan), [vienen, esperan]);
    const conLado = grande && !enPasados && (paraTi.length > 0 || toca.length > 0);

    return (
        <div className="lado pb-10 md:pb-20">
            <Cabecera titulo="Mis bolos" atras="/profile" alLado={<>{boton(cn(NEGRO, 'hidden h-12 px-5 text-[16px] md:inline-flex'))}<button type="button" onClick={abrir} aria-label={organiza ? 'Publicar un bolo' : 'Apuntar un bolo'} className="pulsable flex h-11 w-11 items-center justify-center rounded-full bg-foreground text-background md:hidden"><Plus className="h-6 w-6" strokeWidth={2.4} /></button></>} />
            {pasadas.length > 0 && <Segmentos etiqueta="Qué bolos" className="mt-4 md:mt-6 md:w-fit" opciones={[{ a: '/mis-bolos', nombre: vienen.length ? `Próximos · ${vienen.length}` : 'Próximos', puesta: !enPasados }, { a: '/mis-bolos?ver=pasados', nombre: `Pasados · ${pasadas.length}`, puesta: enPasados }]} />}
            <div className={cn(conLado && 'lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14 xl:gap-20')}>
                <div className="min-w-0">
                    {!enPasados && (primero ? <div className="mt-5 md:mt-7"><Destacado f={primero} hoy={hoy} ahora={ahora} es={primero === esHoy} puestos={puestosDe(primero)} apuntados={apuntadosA(primero)} repertorios={repertorios} /></div>
                        : listo && <Vacio objeto="/images/3d/calendario.webp" titulo={organiza ? 'Aún no has publicado ningún bolo' : 'Aún no tienes ningún bolo'} onClick={abrir} boton={organiza ? 'Publicar un bolo' : 'Apuntar un bolo'}>{organiza ? 'Cuenta qué necesitas y para cuándo, y te escriben a ti.' : 'Apunta el próximo y lo llevas todo junto: la hora, el sitio, lo que tocáis y quién va.'}</Vacio>)}
                    {meses.map(m => (
                        <section key={m.mes} aria-label={m.mes} className="mt-8 md:mt-11">
                            <h2 className={SECCION}>{m.mes}</h2>
                            <ul className={cn('mt-2 md:mt-3', !conLado && 'lg:grid lg:grid-cols-2 lg:gap-x-12')}>{m.fechas.map(f => <li key={f.id}><FilaFecha f={f} puestos={puestosDe(f)} apuntados={apuntadosA(f)} /></li>)}</ul>
                        </section>
                    ))}
                </div>
                {conLado && (
                    <aside aria-label={toca.length ? 'Te toca contestar' : 'Para tus días libres'} className="mt-7 space-y-11">
                        {toca.length > 0 && <Contestados lista={toca} />}
                        {paraTi.length > 0 && (
                            <div>
                                <h2 className={SECCION}>Para tus días libres</h2>
                                <div className="mt-5 space-y-5">{paraTi.slice(0, 5).map(e => esNota(e) ? <FilaSeBusca key={e.id} e={e} /> : <FilaBolo key={e.id} e={e} />)}</div>
                                <button type="button" onClick={() => navigate('/eventos')} className={cn(GRIS, 'mt-6 w-full')}>Ver todos los bolos</button>
                            </div>
                        )}
                    </aside>
                )}
            </div>
            {!conLado && !enPasados && paraTi.length > 0 && <Tira className="mt-10 md:mt-14" titulo="Para tus días libres" a="/eventos" ancho="ancha">{paraTi.slice(0, 10).map(e => esNota(e) ? <TarjetaSeBusca key={e.id} e={e} /> : <TarjetaBolo key={e.id} e={e} />)}</Tira>}
            <PieLegal className="mt-12" />
            <NuevaFecha abierta={params.get('nueva') === '1'} dia={params.get('dia') ?? undefined} onCerrar={cerrar} alCrear={id => navigate(`/mis-bolos/bolo_${id}`, { replace: true })} />
        </div>
    );
}
