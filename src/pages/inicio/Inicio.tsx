import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LoSiguiente } from '../../components/inicio/LoSiguiente';
import { Portada } from '../../components/inicio/Portada';
import { PortadaAncha } from '../../components/inicio/PortadaAncha';
import { PieLegal } from '../../components/layout/PieLegal';
import { Visor } from '../../components/feed/Visor';
import { EnBlanco, TarjetaAnuncio, TarjetaBolo, TarjetaGente, TarjetaSala, TarjetaSeBusca } from '../../components/tarjetas/Tarjetas';
import { TarjetaVideo } from '../../components/tarjetas/TarjetaVideo';
import { Tira } from '../../components/tarjetas/Tira';
import { MOMENTOS, type Momento } from '../../config/categorias';
import { faltaDe } from '../../config/faltas';
import { useAbrirVisor } from '../../hooks/useAbrirVisor';
import { useCiudad } from '../../hooks/useCiudad';
import { useMisBolos } from '../../hooks/useMisBolos';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { useOferta } from '../../hooks/useOferta';
import { useReacciones } from '../../hooks/useReacciones';
import { useTitulo } from '../../hooks/useTitulo';
import { ciudadesDe, enSitio, esNota, gentePara } from '../../lib/oferta';
import { cn } from '../../lib/utils';
import { claveDeReel, reelsDe } from '../../services/reelsReales';

const MAX = 12;
/** Lo que más le sirve a cada uno, primero */
const PARA_TOCAR = ['bolos', 'seBusca', 'equipo', 'videos', 'musicos', 'salas', 'tecnicos'] as const;
const PARA_CONTRATAR = ['bandas', 'videos', 'djs', 'equipo', 'tecnicos', 'salas', 'bolos'] as const;
type Fila = typeof PARA_TOCAR[number] | typeof PARA_CONTRATAR[number];

/** El inicio (dic-2026): qué necesitas y, debajo, lo que te toca y lo que hay cerca. Como quien pide la cena */
export default function Inicio() {
    const { uid, cargando, datos, senal, descuelga } = useOferta(), { vienen, hoy, modo } = useMisBolos();
    const [ciudad, setCiudad] = useCiudad(), ciudades = useMemo(() => ciudadesDe(datos), [datos]);
    const { cuenta } = useReacciones(), postulaciones = useMisPostulaciones(), abre = useAbrirVisor();
    useTitulo('Inicio');

    // De cerca a lejos, y dentro de cada lista en el orden que te gusta
    const cerca = <T,>(xs: T[], lugar: (x: T) => string | undefined) => ciudad ? [...xs].sort((a, b) => Number(enSitio(lugar(b), ciudad)) - Number(enSitio(lugar(a), ciudad))) : xs;
    const gente = (falta: string) => gentePara(faltaDe(falta)!, datos, ciudad).slice(0, MAX).map((g, i) => <TarjetaGente key={g.clave} g={g} mia={g.uid === uid} prioridad={i < 2} alAbrir={() => senal(g.clave, 'perfil')} />);
    const aqui = ciudad ? ` cerca de ti` : '';
    const FILAS: Record<Fila, () => [titulo: string, a: string, cosas: ReactNode[], ancho?: 'ancha' | 'video']> = {
        bolos: () => [`Bolos${aqui || ' abiertos'}`, '/eventos', cerca(datos.bolos.filter(e => !esNota(e)), e => e.location).slice(0, MAX).map(e => <TarjetaBolo key={e.id} e={e} mio={e.organizerId === uid} estado={postulaciones.get(e.id)} alAbrir={() => senal(`bolo_${e.id}`, 'abrir')} />), 'ancha'],
        seBusca: () => ['Se busca', '/se-busca', cerca(datos.bolos.filter(esNota), e => e.location).slice(0, MAX).map(e => <TarjetaSeBusca key={e.id} e={e} mio={e.organizerId === uid} estado={postulaciones.get(e.id)} alAbrir={() => senal(`bolo_${e.id}`, 'abrir')} />)],
        equipo: () => ['En el mercado', '/market', cerca(datos.anuncios, l => l.userLocation).slice(0, MAX).map(l => <TarjetaAnuncio key={l.id} l={l} mio={l.userId === uid} alAbrir={() => senal(`anuncio_${l.id}`, 'abrir')} />)],
        videos: () => ['Míralos tocar', '/feed', reelsDe(datos.posts, datos.artistas).slice(0, MAX).map(r => <TarjetaVideo key={r.id} r={r} likes={cuenta(claveDeReel(r)).likes} alAbrir={() => { senal(claveDeReel(r), 'abrir'); abre('reel', r.id); }} />), 'video'],
        bandas: () => ['Bandas para tu fiesta', '/explorar/banda', gente('banda')],
        musicos: () => ['Músicos para tu grupo', '/explorar/musico', gente('musico')],
        djs: () => ['DJs', '/explorar/dj', gente('dj')],
        tecnicos: () => ['Sonido y luces', '/explorar/tecnico', gente('tecnico')],
        salas: () => ['Locales donde tocar', '/explorar/sala', cerca(datos.salas, s => s.location).slice(0, MAX).map(s => <TarjetaSala key={s.uid} s={s} />)],
    };
    const orden: readonly Fila[] = modo === 'musician' || modo === 'provider' ? PARA_TOCAR : PARA_CONTRATAR;

    return (
        <div className="pb-8 md:pb-10">
            <Portada modo={modo} ciudad={ciudad} ciudades={ciudades} onCiudad={setCiudad} />
            <PortadaAncha hoy={hoy} ciudad={ciudad} ciudades={ciudades} onCiudad={setCiudad} />
            <div className="lado space-y-9 pt-6 md:space-y-14 md:pt-12">
                <LoSiguiente vienen={vienen} hoy={hoy} modo={modo} uid={uid} />
                {cargando ? [0, 1].map(i => <Tira key={i} titulo={i ? 'En el mercado' : 'Cerca de ti'}>{Array.from({ length: 6 }, (_, k) => <EnBlanco key={k} />)}</Tira>)
                    : orden.map((id, i) => {
                        const [titulo, a, cosas, ancho] = FILAS[id]();
                        return [cosas.length > (id === 'djs' ? 2 : 0) && <Tira key={id} titulo={titulo} a={a} ancho={ancho}>{cosas}</Tira>, i === 0 && <Momentos key="momentos" />];
                    })}
                {!cargando && <PieLegal className="pt-4" />}
            </div>
            <Visor posts={datos.posts} artistas={datos.artistas} senal={senal} alQuitar={descuelga} />
        </div>
    );
}

/** Lo que puede pasarte un día cualquiera, en su baldosa: la figura se sale por arriba */
const Momentos = () => (
    <nav aria-label="Por momento" className="-mx-4 grid snap-x snap-mandatory scroll-px-4 auto-cols-[76%] grid-flow-col gap-3.5 overflow-x-auto px-4 pb-1 hide-scrollbar sm:auto-cols-[44%] md:mx-0 md:auto-cols-[calc((100%-40px)/3)] md:scroll-px-0 md:gap-5 md:px-0 xl:auto-cols-[calc((100%-80px)/5)]">
        {MOMENTOS.map(m => <Baldosa key={m.slug} m={m} />)}
    </nav>
);
const Baldosa = ({ m }: { m: Momento }) => (
    <Link to={m.destino} className={cn('pulsable relative flex min-h-[128px] snap-start items-center overflow-hidden rounded-[22px] py-3 md:min-h-[150px]', m.fondo)}>
        <span className="relative z-[1] block w-[60%] pl-4 md:pl-5">
            <span className="block text-[18px] font-extrabold leading-[1.12] tracking-[-0.025em] text-foreground text-balance">{m.titulo}</span>
            <span className="mt-1.5 block text-[14px] leading-tight text-foreground/70">{m.bajada}</span>
        </span>
        <img src={m.imagen} alt="" loading="lazy" decoding="async" draggable={false} className="absolute -right-1 bottom-0 h-[92%] w-[44%] object-contain object-right-bottom" />
    </Link>
);
