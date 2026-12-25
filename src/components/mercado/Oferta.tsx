import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { NEGRO, SECCION } from '../ui/estilos';

/** Al final de una lista: y tú, ¿qué tienes? */
export const Oferta = ({ titulo = '¿Tienes equipo parado?', bajada = 'Véndelo o alquílalo a quien lo necesita. Publicarlo es gratis.', boton = 'Publicar un anuncio', a = '/market/create', objeto = '/images/3d/flightcase.webp', fondo = 'bg-pastel-lavanda', className }: { titulo?: string; bajada?: string; boton?: string; a?: string; objeto?: string; fondo?: string; className?: string }) => (
    <section aria-label={titulo} className={cn('relative overflow-hidden rounded-[24px] p-5 pr-[38%] md:min-h-[184px] md:flex md:items-center md:gap-10 md:px-9 md:py-6 md:pr-[260px]', fondo, className)}>
        <div className="min-w-0 md:flex-1"><h2 className={SECCION}>{titulo}</h2><p className="mt-1.5 text-[16px] leading-snug text-foreground/75 md:text-[17px]">{bajada}</p></div>
        <Link to={a} className={cn(NEGRO, 'mt-4 h-12 px-6 text-[16px] md:mt-0')}>{boton}</Link>
        <img src={objeto} alt="" loading="lazy" decoding="async" draggable={false} className="pointer-events-none absolute -right-3 bottom-0 top-0 my-auto h-[150px] w-[38%] object-contain md:right-7 md:h-[164px] md:w-[210px]" />
    </section>
);
