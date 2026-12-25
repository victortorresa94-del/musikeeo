import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { HojaPreguntar } from '../../components/escenario/HojaPreguntar';
import { Cabecera } from '../../components/layout/Cabecera';
import { INICIO } from '../../components/layout/destinos';
import { PieLegal } from '../../components/layout/PieLegal';
import { Oferta } from '../../components/mercado/Oferta';
import { BarraLista } from '../../components/tarjetas/BarraLista';
import { Circulos } from '../../components/tarjetas/Circulos';
import { CampoBuscar, Pastilla, Vacio } from '../../components/tarjetas/Controles';
import { Listado } from '../../components/tarjetas/Listado';
import { TarjetaPieza } from '../../components/tarjetas/TarjetaPieza';
import { DE_EXPLORAR, faltaDe, type Falta } from '../../config/faltas';
import { useLista } from '../../hooks/useLista';
import { useOferta } from '../../hooks/useOferta';
import { useHoy } from '../../hooks/useHoy';
import { useTitulo } from '../../hooks/useTitulo';
import { cuantosPuestos } from '../../lib/afinar';
import { aDonde, deDireccion, diasDe } from '../../lib/frase';
import { enChico } from '../../lib/ligera';
import { ciudadesDe, mensajeDe, type Persona } from '../../lib/oferta';
import { recuerdaPedido } from '../../lib/pedido';
import { enCorto, mayuscula, minuscula } from '../../lib/texto';
import { sobreFecha } from '../../lib/trato';

// Quien va por libre, por lo que toca
const TOCAN: [id: string, nombre: string, fondo: string][] = [
    ['cantante', 'Voz', 'bg-pastel-rosa'], ['guitarrista', 'Guitarra', 'bg-pastel-mantequilla'], ['bajista', 'Bajo', 'bg-pastel-cielo'], ['baterista', 'Batería', 'bg-pastel-menta'], ['teclista', 'Teclas', 'bg-pastel-lavanda'],
    ['percusionista', 'Percusión', 'bg-pastel-melocoton'], ['violinista', 'Violín', 'bg-pastel-cielo'], ['saxofonista', 'Saxo', 'bg-pastel-mantequilla'], ['trompetista', 'Trompeta', 'bg-pastel-rosa'],
];
const PISTA: Record<string, string> = { banda: 'Rumba, pop, boda…', dj: 'House, bodas, latino…', tecnico: 'Sonido, luces, backline…', sala: 'Nombre o barrio', estudio: 'Grabar, mezclar, producir…' };

/** Una categoría del inicio: las bandas, los músicos, el sonido, los locales o los estudios */
export default function Categoria() {
    const { que } = useParams(), { search } = useLocation(), falta = faltaDe(que);
    // Los bolos y el equipo tienen su pantalla; las direcciones de antes, la suya
    if (!falta) return <Navigate to={que && DE_EXPLORAR[que] ? aDonde(deDireccion(DE_EXPLORAR[que], new URLSearchParams(search))) : INICIO} replace />;
    if (falta.tipo === 'bolo' || falta.tipo === 'equipo') return <Navigate to={aDonde(deDireccion(falta.id, new URLSearchParams(search)))} replace />;
    return <Lista falta={falta} />;
}

function Lista({ falta }: { falta: Falta }) {
    const { uid, cargando, datos, senal } = useOferta(), hoy = useHoy(), navigate = useNavigate();
    const l = useLista(falta.id, datos, hoy), ciudades = useMemo(() => ciudadesDe(datos), [datos]), { f, af, fac } = l, { secciones, resumen, cuantos } = l.lista;
    const deGente = falta.tipo === 'gente', toca = TOCAN.some(([id]) => id === falta.id), porLibre = toca || falta.id === 'musico';
    // La ficha que se abra desde aquí ya sabe qué día se pide
    useEffect(() => { recuerdaPedido(f); }, [f]);
    useTitulo(`${falta.varios}${f.donde ? ` en ${f.donde}` : ''}`);

    // ─── Elegir a varios y preguntarles a la vez ────────────────────────────
    const para = `${falta.id}|${f.cuando}|${f.donde}`, [marcadas, setMarcadas] = useState<{ para: string; gente: Persona[] }>({ para: '', gente: [] });
    const van = useMemo(() => marcadas.para === para ? marcadas.gente : [], [marcadas, para]), [preguntando, setPreguntando] = useState(false);
    const elegir = useCallback((g: Persona) => setMarcadas(e => {
        const gente = e.para === para ? e.gente : [];
        return { para, gente: gente.some(x => x.uid === g.uid) ? gente.filter(x => x.uid !== g.uid) : [...gente, g] };
    }), [para]);
    const dias = diasDe(f.cuando, hoy);
    const pedir = deGente ? `/publicar?${new URLSearchParams({ ...(falta.id === 'banda' || falta.id === 'dj' ? {} : { para: 'grupo', falta: falta.id }), ...(dias.length === 1 ? { dia: dias[0] } : {}), ...(f.donde ? { donde: f.donde } : {}) })}` : '/publicar';

    return (
        <div className="lado pb-8 md:pb-10">
            <Cabecera titulo={falta.varios} atras={INICIO} />
            <CampoBuscar valor={f.q} pista={PISTA[falta.id] ?? 'Rumba, jazz, pop…'} alBuscar={q => l.pide({ q })} className="mt-3.5 md:mt-6 md:max-w-[560px]" />
            {porLibre && <Circulos etiqueta="Qué toca" className="mt-4 md:mt-6" cosas={TOCAN.map(([id, nombre, fondo]) => ({ id, nombre, fondo, imagen: enChico(faltaDe(id)!.objeto), a: aDonde({ falta: id === falta.id ? 'musico' : id, q: f.q, cuando: f.cuando }), puesto: id === falta.id }))} />}
            <div className="mt-2 md:mt-4">
                <BarraLista l={l} hoy={hoy} ciudades={ciudades} sinCuando={!deGente}>
                    {!porLibre && fac.estilos.slice(0, 6).map(e => <Pastilla key={e} puesta={af.estilos.includes(e)} onClick={() => l.filtra({ estilos: af.estilos.includes(e) ? af.estilos.filter(x => x !== e) : [...af.estilos, e] })}>{e}</Pastilla>)}
                    {fac.servicios.slice(0, 5).map(s => <Pastilla key={s} puesta={af.servicios.includes(s)} onClick={() => l.filtra({ servicios: af.servicios.includes(s) ? af.servicios.filter(x => x !== s) : [...af.servicios, s] })}>{s}</Pastilla>)}
                </BarraLista>
            </div>
            <p role="status" className="pb-3.5 pt-1.5 text-[15px] text-muted-foreground md:pb-5 md:text-[16px]">{cargando ? 'Buscando…' : resumen}</p>
            {!cargando && !secciones.length ? (
                <Vacio objeto={falta.objeto} titulo={cuantosPuestos(af) ? 'Con esos filtros no hay nadie' : `Aún no hay ${minuscula(falta.varios)}`} boton={deGente ? 'Publicar lo que buscas' : undefined} a={pedir}>{deGente ? 'Dilo en un anuncio y te escriben a ti.' : 'En cuanto se apunte el primero, lo ves aquí.'}</Vacio>
            ) : (
                <>
                    <Listado secciones={secciones} cargando={cargando} pinta={(p, o) => <TarjetaPieza p={p} uid={uid} senal={senal} prioridad={o.prioridad} alElegir={deGente && cuantos > 1 ? elegir : undefined} elegida={p.tipo === 'gente' && van.some(x => x.uid === p.g.uid)} />} />
                    {!cargando && deGente && <Oferta titulo="¿No sabes a quién llamar?" bajada="Di qué buscas y para cuándo, y te escriben a ti." boton="Publicar lo que buscas" a={pedir} objeto={falta.objeto} fondo="bg-pastel-mantequilla" className="mt-12 md:mt-16" />}
                </>
            )}
            {!cargando && <PieLegal className="mt-12 md:mt-16" />}

            {van.length > 0 && !preguntando && (
                <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--pie)+10px)] z-40 flex justify-center px-4 md:bottom-7">
                    <button type="button" onClick={() => setPreguntando(true)} className="pulsable pointer-events-auto flex h-[60px] items-center gap-3 rounded-full bg-primary pl-3 pr-7 text-[18px] font-semibold text-primary-foreground shadow-e3">
                        <span className="flex -space-x-3">{van.slice(0, 3).map(g => <img key={g.uid} src={g.foto || enChico(g.dibujo)} alt="" className="h-10 w-10 rounded-full bg-background object-cover object-top ring-2 ring-primary" />)}</span>
                        {van.length === 1 ? `Preguntar a ${enCorto(van[0].nombre, 18)}` : `Preguntar a los ${van.length}`}
                    </button>
                </div>
            )}
            <HojaPreguntar gente={preguntando ? van : null} texto={mensajeDe(f, hoy)} sobre={sobreFecha({ titulo: mayuscula(falta.nombre.replace(/^(un|una) /, '')), fecha: dias.length === 1 ? dias[0] : undefined, sitio: f.donde })}
                onCerrar={() => setPreguntando(false)} alPreguntar={() => { setPreguntando(false); setMarcadas({ para: '', gente: [] }); navigate('/messages'); }} />
        </div>
    );
}
