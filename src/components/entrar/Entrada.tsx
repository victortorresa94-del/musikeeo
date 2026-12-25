import { Suspense, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMiPase } from '../../hooks/useMiPase';
import { pasoDe, type Paso } from '../../lib/miPase';
import { cn } from '../../lib/utils';
import { INICIO } from '../layout/destinos';
import { Marca } from '../layout/Marca';
import { ENLACE } from '../ui/estilos';

const ANTES: Partial<Record<Paso, string>> = { datos: '?paso=rol', cuenta: '?paso=datos', olvido: '/login' };

/** Entrar, hacerse la cuenta y el primer día son la misma página: a un lado lo que se rellena y, en
 *  el ordenador, el amarillo de la casa al otro */
export default function Entrada() {
    const { pathname, search, state } = useLocation(), navigate = useNavigate(), { user } = useAuth();
    const paso = pasoDe(pathname, search, useMiPase()), antes = ANTES[paso];
    const pasos: Paso[] = pathname === '/onboarding' ? ['rol', 'datos'] : ['rol', 'datos', 'cuenta'], va = pasos.indexOf(paso);
    useEffect(() => { window.scrollTo(0, 0); }, [paso]);
    return (
        <div className="min-h-[100svh] bg-background text-foreground lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex min-h-[calc(100svh-env(safe-area-inset-top))] flex-col">
                <header className="flex h-16 items-center justify-between gap-4 px-5 md:h-[84px] md:px-8">
                    {antes ? <button type="button" aria-label="Volver" onClick={() => navigate(antes.startsWith('?') ? { pathname, search: antes } : antes, { state })} className="pulsable -ml-1 flex h-11 w-11 items-center justify-center rounded-full bg-fill"><ArrowLeft className="h-[22px] w-[22px]" strokeWidth={2.4} /></button> : <Marca a="/" />}
                    {!user && <Link to={INICIO} className={ENLACE}>Mirar sin cuenta</Link>}
                </header>
                {va >= 0 && (
                    <section aria-label="Pasos"><div role="progressbar" aria-label="Lo que llevas" aria-valuemin={1} aria-valuemax={pasos.length} aria-valuenow={va + 1} className="mx-auto flex w-full max-w-[500px] gap-1.5 px-5 pt-1">
                        {pasos.map((p, i) => <span key={p} className={cn('h-1 flex-1 rounded-full transition-colors duration-300', i <= va ? 'bg-foreground' : 'bg-fill-strong')} />)}
                    </div></section>
                )}
                <main className="mx-auto flex w-full max-w-[500px] flex-1 flex-col px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-5 md:justify-center md:pb-24 md:pt-8">
                    <Suspense fallback={<div className="min-h-[50vh]" />}><Outlet /></Suspense>
                </main>
            </div>
            <aside aria-hidden className="sticky top-0 hidden h-[100svh] py-4 pr-4 lg:block">
                <div className="relative h-full overflow-hidden rounded-[32px] bg-primary text-primary-foreground">
                    <p className="px-12 pt-12 text-[clamp(38px,4.3vw,72px)] font-extrabold leading-[1.02] tracking-[-0.05em]">Todo lo que<br />el directo<br />necesita.</p>
                    <img src="/images/figuras/banda.webp" alt="" width={877} height={860} draggable={false} className="absolute inset-x-0 bottom-0 mx-auto h-[56%] w-[88%] object-contain object-bottom" />
                </div>
            </aside>
        </div>
    );
}
