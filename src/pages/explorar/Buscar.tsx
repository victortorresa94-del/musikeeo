import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Cabecera } from '../../components/layout/Cabecera';
import { INICIO } from '../../components/layout/destinos';
import { PieLegal } from '../../components/layout/PieLegal';
import { Visor } from '../../components/feed/Visor';
import { BarraLista } from '../../components/tarjetas/BarraLista';
import { CampoBuscar, Vacio } from '../../components/tarjetas/Controles';
import { Listado } from '../../components/tarjetas/Listado';
import { TarjetaPieza } from '../../components/tarjetas/TarjetaPieza';
import { useLista } from '../../hooks/useLista';
import { useOferta } from '../../hooks/useOferta';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { ciudadesDe } from '../../lib/oferta';

/** Todo lo que hay con lo que se ha escrito: gente, bolos, equipo, locales y vídeos, cada cosa con las suyas */
export default function Buscar() {
    const [params] = useSearchParams();
    return params.get('q') || params.get('donde') || params.get('cuando') ? <Resultados /> : <Navigate to={INICIO} replace />;
}

function Resultados() {
    const { uid, cargando, datos, senal, descuelga } = useOferta(), hoy = useHoy();
    const l = useLista(undefined, datos, hoy, { sinCiudad: true }), ciudades = useMemo(() => ciudadesDe(datos), [datos]), { secciones, resumen } = l.lista;
    useTitulo(l.f.q ? `«${l.f.q}»` : 'Buscar');
    return (
        <div className="lado pb-8 md:pb-10">
            <Cabecera titulo="Buscar" atras={INICIO} />
            <CampoBuscar valor={l.f.q} pista="Músicos, bolos, equipo…" alBuscar={q => l.pide({ q })} className="mt-3.5 md:mt-6 md:max-w-[560px]" />
            <div className="mt-2 md:mt-4"><BarraLista l={l} hoy={hoy} ciudades={ciudades} /></div>
            <p role="status" className="pb-3.5 pt-1.5 text-[15px] text-muted-foreground md:pb-5 md:text-[16px]">{cargando ? 'Buscando…' : resumen}</p>
            {!cargando && !secciones.length
                ? <Vacio objeto="/images/cancionero/buscar.webp" titulo={l.f.q ? `Nada con «${l.f.q}»` : 'Ahí aún no hay nada'} boton="Preguntárselo a Rodrigo" a={`/rodrigo${l.f.q ? `?q=${encodeURIComponent(l.f.q)}` : ''}`}>Cuéntaselo con tus palabras y te busca lo que más se parezca.</Vacio>
                : <Listado secciones={secciones} cargando={cargando} pinta={(p, o) => <TarjetaPieza p={p} uid={uid} senal={senal} prioridad={o.prioridad} />} />}
            {!cargando && <PieLegal className="mt-12 md:mt-16" />}
            <Visor posts={datos.posts} artistas={datos.artistas} senal={senal} alQuitar={descuelga} />
        </div>
    );
}
