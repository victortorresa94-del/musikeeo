import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { hayAntes } from '../../lib/historial';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { usePorVer } from '../../hooks/useAvisos';
import { TITULO } from '../ui/estilos';
import { INICIO } from './destinos';
import { Icono } from './iconos';

/** El sobre: los mensajes sin leer y los avisos nuevos */
export function IrAMensajes({ className }: { className?: string }) {
    const { mensajes, avisos, n, a } = usePorVer();
    return (
        <Link to={a} aria-label={['Mensajes', mensajes && `${mensajes} sin leer`, avisos && (avisos === 1 ? '1 aviso nuevo' : `${avisos} avisos nuevos`)].filter(Boolean).join(', ')} className={cn('pulsable relative flex h-11 w-11 items-center justify-center rounded-full', className)}>
            <Icono n="mensajes" className="h-[27px] w-[27px]" />
            {n > 0 && <span aria-hidden className="absolute right-0.5 top-0.5 min-w-[19px] h-[19px] px-1 rounded-full bg-destructive text-destructive-foreground text-[11px] font-bold leading-[19px] text-center">{n > 9 ? '9+' : n}</span>}
        </Link>
    );
}

/** «Entrar», para quien mira sin cuenta. Al volver, a la página donde estaba */
export function Entrar({ className }: { className?: string }) {
    const { pathname, search } = useLocation();
    return <Link to="/login" state={{ from: pathname + search }} className={cn('pulsable flex h-10 items-center rounded-full bg-foreground px-4 text-[15px] font-semibold text-background', className)}>Entrar</Link>;
}

/** Lo de arriba a la derecha en el móvil: los mensajes o «Entrar». En el ordenador está en el menú */
export function Atajos({ children }: { children?: ReactNode }) {
    const { user, loading } = useAuth();
    return <div className="-mr-1.5 flex shrink-0 items-center md:hidden">{children}{!loading && (user ? <IrAMensajes /> : <Entrar className="mr-1.5" />)}</div>;
}

/** Volver a donde estabas. Si se entró por un enlace no hay detrás: entonces, a `a` */
export function Atras({ a = INICIO, className }: { a?: string; className?: string }) {
    const navigate = useNavigate();
    return (
        <button type="button" aria-label="Volver" onClick={() => { if (hayAntes()) navigate(-1); else navigate(a, { replace: true }); }}
            className={cn('pulsable flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fill text-foreground', className)}><ArrowLeft className="h-[22px] w-[22px]" strokeWidth={2.4} /></button>
    );
}

/** La cabecera de una pantalla: su nombre en grande y, en el móvil, los atajos. Las que cuelgan de
 *  otra (una categoría, tus bolos) llevan la flecha de volver */
export function Cabecera({ titulo, bajada, acciones, atras, alLado, className }: {
    titulo: ReactNode; bajada?: ReactNode; acciones?: ReactNode;
    /** A dónde vuelve si se entró por un enlace */
    atras?: string;
    /** Lo de la derecha, en vez de los atajos: «Guardado» */
    alLado?: ReactNode; className?: string;
}) {
    return (
        <header className={cn('flex min-h-[44px] items-center justify-between gap-4 pt-3 md:pt-9', className)}>
            {atras && <Atras a={atras} className="md:hidden" />}
            <div className={cn('min-w-0', atras && 'max-md:flex-1')}>
                <h1 className={cn(TITULO, atras && 'max-md:text-[24px]')}>{titulo}</h1>
                {bajada && <p className="mt-1 text-[16px] text-muted-foreground md:text-[17px]">{bajada}</p>}
            </div>
            {alLado ?? <Atajos>{acciones}</Atajos>}
        </header>
    );
}
