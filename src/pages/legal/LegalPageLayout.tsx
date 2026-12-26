import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Marca } from '../../components/layout/Marca';
import { FOCO } from '../../components/ui/estilos';
import { useTitulo } from '../../hooks/useTitulo';
import { hayAntes } from '../../lib/historial';
import { cn } from '../../lib/utils';

interface Props {
    title: string;
    /** AAAA-MM-DD */
    updatedAt: string;
    children: ReactNode;
}

const PAGINAS = [
    { a: '/aviso-legal', nombre: 'Aviso legal' }, { a: '/privacidad', nombre: 'Privacidad' }, { a: '/cookies', nombre: 'Cookies' },
    { a: '/terminos', nombre: 'Condiciones' }, { a: '/avisos-derechos', nombre: 'Avisos de derechos' },
];
const decirFecha = (f: string) => new Date(`${f}T12:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

/** La letra pequeña, con letra grande: el texto en una columna que se lee y las otras páginas a mano */
export default function LegalPageLayout({ title, updatedAt, children }: Props) {
    const { hash, pathname } = useLocation(), navigate = useNavigate(), paginas = useRef<HTMLElement>(null);
    useTitulo(title);
    // «Cómo se guarda» (el mapa) y «Por qué» (el chat) llevan a su párrafo, no al principio
    useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]);
    // En el móvil la fila se desliza: que se vea en cuál estás
    useEffect(() => { const n = paginas.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft = a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; }, [pathname]);

    return (
        <div className="min-h-screen bg-background text-foreground">
            <header className="sticky top-[env(safe-area-inset-top)] z-30 h-menu border-b border-hairline">
                <span aria-hidden className="cristal absolute inset-0" />
                <div className="lado relative flex h-full items-center justify-between gap-4">
                    <Marca a="/" />
                    {/* Quien llega de otra pantalla vuelve a ella; quien abre el enlace suelto, a la portada */}
                    <button type="button" onClick={() => hayAntes() ? navigate(-1) : navigate('/')} className={cn('pulsable flex h-10 items-center gap-1.5 rounded-full bg-fill pl-3 pr-4 text-[15px] font-semibold', FOCO)}><ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.4} />Volver</button>
                </div>
            </header>

            <div className="lado pb-[calc(4rem+env(safe-area-inset-bottom))] pt-8 md:pt-14 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16 xl:gap-24">
                <nav ref={paginas} aria-label="Letra pequeña" className="relative -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 py-0.5 hide-scrollbar md:mx-0 md:flex-wrap md:px-0 lg:sticky lg:top-[calc(var(--menu)+3.5rem)] lg:mb-0 lg:flex-col lg:self-start lg:overflow-visible">
                    {PAGINAS.map(p => (
                        <Link key={p.a} to={p.a} replace aria-current={p.a === pathname ? 'page' : undefined}
                            className={cn('flex h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[15px] font-semibold lg:h-11 lg:text-[16px]', FOCO, p.a === pathname ? 'bg-foreground text-background' : 'bg-fill text-foreground lg:bg-transparent lg:hover:bg-fill')}>{p.nombre}</Link>
                    ))}
                </nav>
                <main className="min-w-0 max-w-[720px]">
                    <h1 className="text-balance text-[34px] font-extrabold leading-[1.05] tracking-[-0.04em] md:text-[52px]">{title}</h1>
                    <p className="mt-3 text-[15px] text-muted-foreground md:text-[16px]">Actualizado el {decirFecha(updatedAt)}</p>
                    <article className="legal-prose mt-8 md:mt-10">{children}</article>
                </main>
            </div>
        </div>
    );
}
