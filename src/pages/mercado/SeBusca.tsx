import { useMemo } from 'react';
import { PieLegal } from '../../components/layout/PieLegal';
import { CabeceraMercado } from '../../components/mercado/CabeceraMercado';
import { Oferta } from '../../components/mercado/Oferta';
import { BarraLista } from '../../components/tarjetas/BarraLista';
import { CampoBuscar, Vacio } from '../../components/tarjetas/Controles';
import { Listado } from '../../components/tarjetas/Listado';
import { TarjetaPieza } from '../../components/tarjetas/TarjetaPieza';
import { useLista } from '../../hooks/useLista';
import { useOferta } from '../../hooks/useOferta';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { ciudadesDe, esNota } from '../../lib/oferta';

/** Los anuncios de gente: «se busca bajista», «necesitamos técnico para la gira» */
export default function SeBusca() {
    const { uid, cargando, datos, senal } = useOferta(), hoy = useHoy();
    const suyos = useMemo(() => ({ ...datos, bolos: datos.bolos.filter(esNota) }), [datos]);
    const l = useLista('bolo', suyos, hoy), ciudades = useMemo(() => ciudadesDe(datos), [datos]), hay = suyos.bolos.length, { secciones, cuantos } = l.lista;
    useTitulo('Se busca');
    return (
        <div className="lado pb-8 md:pb-10">
            <CabeceraMercado en="se-busca" />
            {(cargando || hay > 0) && (
                <>
                    <CampoBuscar valor={l.f.q} pista="Bajista, técnico, cantante…" alBuscar={q => l.pide({ q })} className="mt-3.5 md:mt-6 md:max-w-[560px]" />
                    <div className="mt-2 md:mt-4"><BarraLista l={{ ...l, fac: { ...l.fac, clases: [], precios: [] } }} hoy={hoy} ciudades={ciudades} /></div>
                    <p role="status" className="pb-3.5 pt-1.5 text-[15px] text-muted-foreground md:pb-5 md:text-[16px]">{cargando ? 'Buscando…' : cuantos ? `${cuantos} ${cuantos === 1 ? 'anuncio' : 'anuncios'}${l.f.donde && cuantos < hay ? ` en ${l.f.donde}` : ''}` : 'Con eso no hay ninguno. Mira estos otros.'}</p>
                </>
            )}
            {!cargando && !secciones.length
                ? <Vacio objeto="/images/figuras/guitarrista.webp" titulo="Nadie busca a nadie ahora mismo" boton="Publicar a quién buscas" a="/publicar?para=grupo">¿Te falta un bajista, una voz o quien lleve el sonido? Dilo aquí y te escriben.</Vacio>
                : (
                    <>
                        <Listado filas secciones={secciones} cargando={cargando} pinta={(p, o) => <TarjetaPieza p={p} uid={uid} senal={senal} {...o} />} />
                        {!cargando && <Oferta titulo="¿A ti también te falta alguien?" bajada="Di a quién buscas y para cuándo, y te escriben a ti." boton="Publicar a quién buscas" a="/publicar?para=grupo" objeto="/images/figuras/guitarrista.webp" fondo="bg-pastel-menta" className="mt-12 md:mt-16" />}
                    </>
                )}
            {!cargando && <PieLegal className="mt-12 md:mt-16" />}
        </div>
    );
}
