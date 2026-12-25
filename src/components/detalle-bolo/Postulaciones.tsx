import { Link } from 'react-router-dom';
import type { ApplicationWithApplicant } from '../../services/applicationService';
import { Avatar } from '../ui/Avatar';

const MODO: Record<string, string> = { musician: 'Músico o banda', organizer: 'Organiza bolos', provider: 'Técnico de sonido' };

// Quién se ha apuntado a un bolo: solo lo ve quien lo publicó. `null` = aún se están leyendo
export function Postulaciones({ lista, nivel: H = 'h2', cubierto, onEscribir, onResponder, onCubrir }: {
    lista: ApplicationWithApplicant[] | null;
    nivel?: 'h2' | 'h3';
    cubierto?: boolean;
    onEscribir: (uid: string) => void;
    onResponder: (id: string, status: 'accepted' | 'rejected') => void;
    onCubrir: () => void;
}) {
    const aceptado = lista?.find(a => a.status === 'accepted');
    return (
        <section id="postulaciones" aria-label="Se han apuntado" className="scroll-mt-20">
            <H className="text-[21px] font-extrabold leading-tight tracking-[-0.028em] md:text-[25px] text-foreground">
                {lista?.length === 0 ? 'Nadie todavía' : lista?.length === 1 ? 'Se ha apuntado uno' : `Se han apuntado${lista?.length ? ` ${lista.length}` : ''}`}
            </H>
            {lista === null ? (
                <div className="mt-3 h-14 rounded-2xl bg-fill animate-pulse" aria-label="Cargando" />
            ) : lista.length === 0 ? (
                <p className="mt-3 max-w-[46ch] text-[17px] leading-snug text-muted-foreground">Cuando alguien se apunte, sale aquí con su mensaje. Compartir el enlace del bolo ayuda.</p>
            ) : (
                <ul className="mt-1 divide-y divide-hairline">
                    {lista.map(a => {
                        const nombre = a.applicant?.displayName || 'Usuario de Musikeeo';
                        return (
                            <li key={a.id} className="py-3.5">
                                <div className="flex items-center gap-3">
                                    <Link to={`/profile/${a.applicantId}`} className="group min-w-0 flex-1 flex items-center gap-3">
                                        <Avatar src={a.applicant?.photoURL} name={nombre} className="h-12 w-12 shrink-0 text-[17px]" />
                                        <span className="min-w-0">
                                            <span className="block truncate text-[16px] font-semibold text-foreground group-hover:underline underline-offset-2">{nombre}</span>
                                            <span className="block truncate text-[14px] text-muted-foreground">{MODO[a.applicant?.primaryMode || ''] || 'Ver su perfil'}</span>
                                        </span>
                                    </Link>
                                    {a.status !== 'pending' && (
                                        <span className={a.status === 'accepted' ? 'shrink-0 text-[14px] font-semibold text-pastel-menta-ink' : 'shrink-0 text-[14px] text-muted-foreground'}>
                                            {a.status === 'accepted' ? 'Aceptado' : 'Descartado'}
                                        </span>
                                    )}
                                </div>
                                {a.message && <p className="mt-2.5 text-[15px] leading-relaxed text-foreground/85 whitespace-pre-line break-words">«{a.message}»</p>}
                                <div className="mt-3 flex items-center gap-2">
                                    {a.status === 'pending' && (
                                        <button type="button" onClick={() => a.id && onResponder(a.id, 'accepted')} className="pulsable h-10 px-5 rounded-full bg-foreground text-background text-[15px] font-semibold">Aceptar</button>
                                    )}
                                    {a.status !== 'rejected' && (
                                        <button type="button" onClick={() => onEscribir(a.applicantId)} className="pulsable h-10 px-5 rounded-full bg-fill text-foreground text-[15px] font-semibold">Escribir</button>
                                    )}
                                    {a.status === 'pending' && (
                                        <button type="button" onClick={() => a.id && onResponder(a.id, 'rejected')} className="h-10 px-3 text-[15px] font-medium text-muted-foreground hover:text-foreground">Descartar</button>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
            {aceptado && !cubierto && (
                <div className="mt-2 rounded-2xl bg-pastel-menta px-4 py-3 flex items-center justify-between gap-3">
                    <p className="text-[15px] leading-snug text-foreground">¿Ya lo tienes? Márcalo y deja de salir.</p>
                    <button type="button" onClick={onCubrir} className="pulsable shrink-0 h-9 px-4 rounded-full bg-foreground text-background text-[14px] font-semibold">Está cubierto</button>
                </div>
            )}
        </section>
    );
}
