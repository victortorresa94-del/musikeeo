import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PieLegal } from '../../components/layout/PieLegal';
import { CabeceraMercado } from '../../components/mercado/CabeceraMercado';
import { Oferta } from '../../components/mercado/Oferta';
import { BarraLista } from '../../components/tarjetas/BarraLista';
import { CampoBuscar, Pastilla, Vacio } from '../../components/tarjetas/Controles';
import { Listado } from '../../components/tarjetas/Listado';
import { TarjetaPieza } from '../../components/tarjetas/TarjetaPieza';
import { GRIS } from '../../components/ui/estilos';
import { useLista } from '../../hooks/useLista';
import { useOferta } from '../../hooks/useOferta';
import { useHoy } from '../../hooks/useHoy';
import { useTitulo } from '../../hooks/useTitulo';
import { CLASES } from '../../lib/afinar';
import { ciudadesDe, esNota } from '../../lib/oferta';
import { cn } from '../../lib/utils';

/** Los bolos abiertos, por fechas: qué, dónde y cuánto pagan */
export default function Bolos() {
    const { uid, cargando, datos, senal } = useOferta(), hoy = useHoy();
    const suyos = useMemo(() => ({ ...datos, bolos: datos.bolos.filter(e => !esNota(e)) }), [datos]);
    const l = useLista('bolo', suyos, hoy), ciudades = useMemo(() => ciudadesDe(datos), [datos]), { secciones, resumen } = l.lista;
    useTitulo(l.f.donde ? `Bolos en ${l.f.donde}` : 'Bolos');
    const hay = suyos.bolos.length > 0;
    return (
        <div className="lado pb-8 md:pb-10">
            <CabeceraMercado en="bolos">
                {/* En el móvil están en «Tú» */}
                {uid && <Link to="/mis-bolos" className={cn(GRIS, 'h-12 px-6 text-[16px] max-md:hidden')}>Mis bolos</Link>}
            </CabeceraMercado>
            {(cargando || hay) && (
                <>
                    <CampoBuscar valor={l.f.q} pista="Bodas, jazz, terrazas…" alBuscar={q => l.pide({ q })} className="mt-3.5 md:mt-6 md:max-w-[560px]" />
                    <div className="mt-2 md:mt-4">
                        <BarraLista l={l} hoy={hoy} ciudades={ciudades}>
                            {CLASES.filter(c => l.fac.clases.includes(c.id)).map(c => <Pastilla key={c.id} puesta={l.af.clase === c.id} onClick={() => l.filtra({ clase: l.af.clase === c.id ? null : c.id })}>{c.nombre}</Pastilla>)}
                        </BarraLista>
                    </div>
                    <p role="status" className="pb-3.5 pt-1.5 text-[15px] text-muted-foreground md:pb-5 md:text-[16px]">{cargando ? 'Buscando…' : resumen}</p>
                </>
            )}
            {!cargando && !secciones.length
                ? <><Vacio objeto="/images/3d/bolos.webp" titulo={hay ? 'No hay ninguno así' : 'Ahora mismo no hay bolos abiertos'} boton="Publicar un bolo" a="/publicar">{hay ? 'Prueba con otra fecha u otra ciudad.' : '¿Organizas algo? Publícalo gratis y te escriben los músicos.'}</Vacio>
                    {/* Quien viene a buscar bolo se lleva algo que hacer: que le llamen */}
                    {!hay && <Oferta titulo="¿Tocas o montas equipo?" bajada={uid ? 'Pon tu carta y tus días libres, y te llaman a ti.' : 'Hazte tu ficha gratis y te llaman a ti.'} boton={uid ? 'Ver mi ficha' : 'Crear mi ficha'} a={uid ? '/profile' : '/register'} objeto="/images/figuras/guitarrista.webp" fondo="bg-pastel-mantequilla" className="mt-4" />}
                </>
                : (
                    <>
                        <Listado filas ancha secciones={secciones} cargando={cargando} pinta={(p, o) => <TarjetaPieza p={p} uid={uid} senal={senal} {...o} />} />
                        {!cargando && <Oferta titulo="¿Organizas algo?" bajada="Publica la fecha y te escriben los músicos. Es gratis." boton="Publicar un bolo" a="/publicar" objeto="/images/3d/escenario.webp" fondo="bg-pastel-mantequilla" className="mt-12 md:mt-16" />}
                    </>
                )}
            {!cargando && <PieLegal className="mt-12 md:mt-16" />}
        </div>
    );
}
