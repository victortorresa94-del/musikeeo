import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useCancionero } from '../../hooks/useCancionero';
import { useEnMarcha } from '../../hooks/useMensajes';
import { usePendientes } from '../../hooks/usePendientes';
import { diasHasta } from '../../lib/dias';
import { diaDe, paginaDe, type Fecha } from '../../lib/misBolos';
import { segun } from '../../lib/texto';
import { teToca } from '../../lib/trato';
import { cn } from '../../lib/utils';
import { ENLACE } from '../ui/estilos';
import { Pedido } from './Pedido';

// Lo primero que te toca: cómo va lo que has pedido, el bolo que viene, quién espera tu respuesta o,
// si aún no hay nada, por dónde se empieza. Y al lado, tus canciones.

interface Aviso { imagen: string; titulo: string; linea?: string; a: string; boton: string; aLaFicha?: string }

const corto = (s: string) => s.split(',')[0].trim();
function deFecha(f: Fecha, hoy: Date): Aviso {
    const n = diasHasta(hoy, f.dia), dia = diaDe(f, hoy), sitio = corto(f.lugar) || f.ciudad, imagen = `/images/mundo/${f.tipo}-noche-m.webp`, ficha = paginaDe(f);
    if (f.clase === 'apuntado' && f.estado !== 'accepted') return { imagen, titulo: f.titulo, linea: `${dia}. Aún no te han contestado`, a: ficha, boton: 'Verlo', aLaFicha: ficha };
    if (f.clase === 'publicado') return { imagen, titulo: f.titulo, linea: [dia, f.hora].filter(Boolean).join(', '), a: ficha, boton: 'Ver cómo va', aLaFicha: ficha };
    const set = f.set?.id ?? f.bolo?.sets?.[0]?.repertorioId, tocas = `${dia} tocas${sitio ? ` en ${sitio}` : ''}`;
    return { imagen, titulo: tocas, linea: [f.hora, sitio && !f.titulo.includes(sitio) || !sitio ? f.titulo : ''].filter(Boolean).join(' · '), a: set ? `/cancionero/repertorio/${set}${n <= 0 ? '/tocar' : ''}` : ficha, boton: set ? 'Abrir el set' : 'Ver el bolo', aLaFicha: ficha };
}

export function LoSiguiente({ vienen, hoy, modo, uid }: { /** Tus bolos por venir, el próximo el primero */ vienen: Fecha[]; hoy: Date; modo?: string; uid: string | null }) {
    const { canciones, repertorios } = useCancionero(), { lista, cuantos } = usePendientes(), { lista: pedidos, mas } = useEnMarcha(hoy, vienen), proxima = vienen.at(0), quien = lista[0]?.applicant?.displayName || 'Alguien';
    const aviso: Aviso | null = cuantos ? { imagen: '/images/figuras/rumbero.webp', titulo: cuantos === 1 ? `${quien} se ${segun(quien, 'ha', 'han')} apuntado` : `${cuantos} se han apuntado`, linea: 'Esperan que les digas algo', a: '/profile', boton: 'Contestar' }
        : proxima ? deFecha(proxima, hoy) : pedidos.length ? null
            : !uid ? { imagen: '/images/figuras/guitarrista.webp', titulo: '¿Tocas o montas equipo?', linea: 'Hazte tu ficha gratis y que te llamen', a: '/register', boton: 'Crear mi ficha' }
                : modo === 'organizer' ? { imagen: '/images/mundo/boda-noche-m.webp', titulo: '¿Organizas algo?', linea: 'Cuéntalo y te escriben los músicos', a: '/publicar', boton: 'Publicar un bolo' }
                    : { imagen: '/images/3d/calendario.webp', titulo: '¿Cuándo tocas?', linea: 'Apunta tu próximo bolo y tenlo a mano', a: '/mis-bolos?nueva=1', boton: 'Apuntarlo' };
    const n = canciones.length, sets = repertorios.length;
    // Hoy tocas o alguien espera que le digas algo: lo primero. Si no, va detrás de los pedidos en los que te toca a ti
    const antes = !!cuantos || !!proxima && diasHasta(hoy, proxima.dia) < 1 || !pedidos.some(teToca), tira = pedidos.length > 1;
    // Tres tarjetas: en una tableta, la primera a lo ancho; en una pantalla grande, las tres en fila
    const tres = pedidos.length + (aviso ? 2 : 1) === 3, ancha = tres ? 'md:col-span-2 xl:col-span-1' : undefined;
    const suyo = aviso && <Tarjeta {...aviso} oscura className={antes ? ancha : undefined} />;
    return (
        <div>
            <div className={cn('grid gap-3.5 md:grid-cols-2 md:gap-5 [&>*]:min-w-0', tres && 'xl:grid-cols-3')}>
                {antes && suyo}
                {/* En el móvil, si hay más de uno, se pasan con el dedo y asoma el siguiente */}
                {pedidos.length > 0 && (
                    <div className={cn('md:contents', tira && 'hide-scrollbar max-md:-mx-4 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:scroll-px-4 max-md:gap-3 max-md:overflow-x-auto max-md:px-4')}>
                        {pedidos.map((p, i) => <Pedido key={p.chat} p={p} className={cn(tira && 'max-md:w-[88%] max-md:shrink-0 max-md:snap-start', !i && !(antes && aviso) && ancha)} />)}
                    </div>
                )}
                {!antes && suyo}
                {n > 0 || modo === 'musician'
                    ? <Tarjeta imagen="/images/cancionero/micro.webp" titulo="Tus canciones" linea={n ? [n === 1 ? 'Una canción' : `${n} canciones`, sets && (sets === 1 ? 'un repertorio' : `${sets} repertorios`)].filter(Boolean).join(' y ') : 'Letras y acordes, también sin cobertura'} a="/cancionero" boton={n ? 'Abrirlas' : 'Empezar'} className={cn(!n && 'max-md:hidden')} />
                    : <Tarjeta imagen="/images/3d/etiqueta.webp" titulo="¿Tienes equipo parado?" linea="Véndelo o alquílalo a quien lo necesita" a="/market/create" boton="Publicarlo" className="max-md:hidden" />}
            </div>
            {mas > 0 && <Link to="/messages" className={cn(ENLACE, 'mt-1')}>{mas === 1 ? 'Tienes otro pedido en marcha' : `Tienes ${mas} pedidos más en marcha`}</Link>}
        </div>
    );
}

function Tarjeta({ imagen, titulo, linea, a, boton, aLaFicha, oscura, className }: Aviso & { oscura?: boolean; className?: string }) {
    const foto: ReactNode = <img src={imagen} alt="" decoding="async" draggable={false} className="absolute inset-0 m-auto h-[88%] w-[88%] object-contain" />, caja = cn('relative block h-[112px] w-[112px] shrink-0 overflow-hidden rounded-[16px] lg:h-[132px] lg:w-[132px]', oscura ? 'bg-white/[0.07]' : 'bg-white/45 dark:bg-white/[0.07]');
    return (
        <section aria-label={titulo} className={cn('flex items-center gap-4 rounded-[22px] p-3.5 lg:gap-6 lg:p-4', oscura ? 'bg-[#17171B] text-white dark:bg-fill-strong' : 'bg-pastel-lavanda text-foreground', className)}>
            {aLaFicha ? <Link to={aLaFicha} aria-label="Ver el bolo" className={caja}>{foto}</Link> : <span className={caja}>{foto}</span>}
            <div className="min-w-0 flex-1">
                <h2 className="line-clamp-2 text-[19px] font-bold leading-[1.15] tracking-[-0.025em] md:text-[21px] lg:text-[24px]">{titulo}</h2>
                {linea && <p className={cn('mt-1 line-clamp-2 text-[15px] leading-snug md:text-[16px]', oscura ? 'text-white/75' : 'text-foreground/70')}>{linea}</p>}
                <Link to={a} className={cn('pulsable mt-2.5 inline-flex h-10 items-center gap-1 rounded-full pl-4 pr-3 text-[15px] font-semibold md:mt-3.5 md:h-11 md:pl-5 md:text-[16px]', oscura ? 'bg-primary text-primary-foreground' : 'bg-foreground text-background')}>{boton}<ChevronRight className="h-[18px] w-[18px]" strokeWidth={2.5} /></Link>
            </div>
        </section>
    );
}
