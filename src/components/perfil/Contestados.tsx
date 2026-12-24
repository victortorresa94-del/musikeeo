import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { quienContesta, type Contestado } from '../../lib/perfil';
import { Avatar } from '../ui/Avatar';

const cara = (g: Contestado['gente'][number]) => ({ src: g.applicant?.photoURL, nombre: g.applicant?.displayName || 'Alguien' });

/** Quién espera respuesta, papel a papel: tocarlo lleva a contestarle */
export function Contestados({ lista }: { lista: Contestado[] }) {
    return (
        <section aria-label="Sin contestar" className="mt-9 max-w-[680px] md:mt-11">
            <h2 className="text-[22px] font-bold leading-tight tracking-[-0.025em] text-foreground md:text-[25px]">Te toca contestar</h2>
            <ul className="mt-2 divide-y divide-hairline-strong border-y border-hairline-strong">
                {lista.map(x => {
                    const mensaje = x.gente[0].message?.trim();
                    return (
                        <li key={x.e.id}>
                            <Link to={`/eventos/${x.e.id}#postulaciones`} className="group flex min-h-[76px] items-center gap-4 py-3.5">
                                <span className="flex shrink-0 -space-x-4">
                                    {x.gente.slice(0, 3).map((g, i) => { const c = cara(g); return <Avatar key={g.id} src={c.src} name={c.nombre} className={`h-12 w-12 text-[17px] ring-2 ring-background ${i ? '' : 'relative z-[1]'}`} />; })}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[17px] font-semibold leading-snug text-foreground md:text-[18px]">{quienContesta(x)}</span>
                                    <span className="block truncate text-[15px] text-muted-foreground md:text-[16px]">{mensaje && x.gente.length === 1 ? `«${mensaje}»` : x.e.title}</span>
                                </span>
                                <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
