import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PieLegal } from '../../components/layout/PieLegal';
import { CabeceraMercado } from '../../components/mercado/CabeceraMercado';
import { FAMILIAS } from '../../components/mercado/familias';
import { Oferta } from '../../components/mercado/Oferta';
import { BarraLista } from '../../components/tarjetas/BarraLista';
import { Circulos } from '../../components/tarjetas/Circulos';
import { CampoBuscar, Pastilla, Vacio } from '../../components/tarjetas/Controles';
import { Listado } from '../../components/tarjetas/Listado';
import { TarjetaPieza } from '../../components/tarjetas/TarjetaPieza';
import { conFiltros, faltaDe, FALTAS } from '../../config/faltas';
import { useLista } from '../../hooks/useLista';
import { useOferta } from '../../hooks/useOferta';
import { useHoy } from '../../hooks/useHoy';
import { useTitulo } from '../../hooks/useTitulo';
import { ciudadesDe } from '../../lib/oferta';

// Los enlaces de antes (/market?category=pa_sonido) decían la categoría del anuncio
const deAntes = (categoria: string | null) => FALTAS.find(f => f.id !== 'equipo' && f.mercado?.some(c => c === categoria));

/** El mercado: equipo que se vende, y el que se alquila o se presta */
export default function Mercado() {
    const { uid, cargando, datos, senal } = useOferta(), hoy = useHoy(), [params] = useSearchParams();
    const alquilar = params.get('modo') === 'alquiler', cat = faltaDe(params.get('cat')) ?? deAntes(params.get('category')), familia = cat?.tipo === 'equipo' && cat.mercado ? cat : undefined;
    // Lo de esta pestaña y esta familia; los demás filtros van encima
    const suyos = useMemo(() => ({ ...datos, anuncios: datos.anuncios.filter(l => (l.type !== 'venta') === alquilar && (!familia || familia.mercado!.includes(l.category))) }), [datos, alquilar, familia]);
    const l = useLista('equipo', suyos, hoy), ciudades = useMemo(() => ciudadesDe(datos), [datos]);
    useTitulo(`${familia?.varios ?? 'Equipo'} ${alquilar ? 'de alquiler' : 'de segunda mano'}`);

    const dir = (id: string) => conFiltros('/market', new URLSearchParams({ ...(alquilar ? { modo: 'alquiler' } : {}), ...(id ? { cat: id } : {}), ...(l.f.q ? { q: l.f.q } : {}) }));
    const { secciones, resumen } = l.lista;
    return (
        <div className="lado pb-8 md:pb-10">
            <CabeceraMercado en={alquilar ? 'alquilar' : 'comprar'} />
            <CampoBuscar valor={l.f.q} pista="Guitarras, altavoces, micros…" alBuscar={q => l.pide({ q })} className="mt-3.5 md:mt-6 md:max-w-[560px]" />
            <Circulos etiqueta="Qué buscas" className="mt-4 md:mt-6" cosas={FAMILIAS.map(x => ({ ...x, a: dir(x.id === familia?.id ? '' : x.id), puesto: x.id === familia?.id }))} />
            <div className="mt-1.5 md:mt-4">
                <BarraLista l={l} hoy={hoy} ciudades={ciudades} sinCuando>
                    {l.fac.ordenes.includes('barato') && <Pastilla puesta={l.af.orden === 'barato'} onClick={() => l.filtra({ orden: l.af.orden === 'barato' ? 'encaja' : 'barato' })}>Más barato</Pastilla>}
                    {l.fac.urge && <Pastilla puesta={l.af.urge} onClick={() => l.filtra({ urge: !l.af.urge })}>Urge</Pastilla>}
                </BarraLista>
            </div>
            <p role="status" className="pb-3.5 pt-1.5 text-[15px] text-muted-foreground md:pb-5 md:text-[16px]">{cargando ? 'Buscando…' : resumen}</p>
            {!cargando && !secciones.length ? (
                <Vacio objeto="/images/3d/etiqueta.webp" titulo={alquilar ? 'Nadie alquila eso todavía' : 'Nadie vende eso todavía'} boton="Publicar lo que tienes" a="/market/create">Si tienes algo parado, aquí lo encuentra quien lo necesita.</Vacio>
            ) : (
                <>
                    <Listado secciones={secciones} cargando={cargando} pinta={(p, o) => <TarjetaPieza p={p} uid={uid} senal={senal} prioridad={o.prioridad} />} />
                    {!cargando && <Oferta className="mt-12 md:mt-16" />}
                </>
            )}
            {!cargando && <PieLegal className="mt-12 md:mt-16" />}
        </div>
    );
}
