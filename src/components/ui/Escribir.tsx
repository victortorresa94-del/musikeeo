import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/utils';
import { Cabecera } from '../layout/Cabecera';

/** La acción de la pantalla, fija abajo. En el ordenador va en su sitio */
export const BarraFija = ({ children, hasta = 'md', className }: { children: ReactNode; /** Desde qué ancho ya no hace falta */ hasta?: 'md' | 'lg'; className?: string }) => createPortal(
    <section aria-label="Lo siguiente" className={cn('fixed inset-x-0 bottom-0 z-[45]', hasta === 'lg' ? 'lg:hidden' : 'md:hidden')}>
        <span aria-hidden className="cristal absolute inset-0 border-t border-hairline" />
        <div className={cn('relative mx-auto flex max-w-[760px] items-center justify-between gap-4 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3', className)}>{children}</div>
    </section>, document.body);

/** La página de algo que se rellena (publicar, tu ficha): en el ordenador, al lado, cómo se verá y la
 *  acción; en el móvil, la acción fija abajo */
export const Escribir = ({ titulo, bajada, atras, alLado, lado, barra, ocupado, children }: {
    titulo: string; bajada?: ReactNode;
    /** A dónde vuelve si se entró por un enlace */
    atras: string;
    /** A la derecha del título: «Guardado» */
    alLado?: ReactNode; lado?: ReactNode; barra?: ReactNode; ocupado?: boolean; children: ReactNode;
}) => (
    <article aria-busy={ocupado} className={cn('lado md:pb-20', barra ? 'pb-[calc(8rem+env(safe-area-inset-bottom))]' : 'pb-14')}>
        <div className="mx-auto grid max-w-[1060px] gap-x-[88px] lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0">
                <Cabecera titulo={titulo} bajada={bajada && <span className="max-md:hidden">{bajada}</span>} atras={atras} alLado={alLado ?? <></>} />
                {/* En el móvil, debajo y a lo ancho: al lado de «Se guarda sola» se partía en dos */}
                {bajada && <p className="mt-3 text-[16px] leading-snug text-muted-foreground md:hidden">{bajada}</p>}
                {children}
            </div>
            {lado && <aside className="hidden lg:block"><div className="sticky top-[calc(var(--menu)+36px)]">{lado}</div></aside>}
        </div>
        {barra && <BarraFija>{barra}</BarraFija>}
    </article>
);
