import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { ApplicationWithApplicant } from '../../services/applicationService';
import { getArtistByUserId } from '../../services/artistService';
import type { ProviderConFoto } from '../../services/explorarService';
import { getProviderByUserId } from '../../services/providerService';
import { fichaDe, type Ficha } from '../../lib/persona';
import { cn } from '../../lib/utils';
import { precioBolo } from '../bolos/tablon';
import { Avatar } from '../ui/Avatar';
import { AMARILLO, ENLACE, FOCO, GRIS, NEGRO, SECCION } from '../ui/estilos';

const MODO: Record<string, string> = { musician: 'Músico o banda', organizer: 'Organiza bolos', provider: 'Técnico de sonido' };

/** Qué hace cada uno y desde cuánto, de su propia ficha: con el nombre solo no se puede elegir */
function useFichas(uids: string[]) {
    const [fichas, setFichas] = useState<Record<string, Ficha>>({}), todos = uids.join();
    useEffect(() => {
        let vivo = true;
        const nada = () => null;
        for (const uid of todos ? todos.split(',') : []) void (async () => {
            const artista = await getArtistByUserId(uid).catch(nada), proveedor = artista ? null : await getProviderByUserId(uid).catch(nada) as ProviderConFoto | null;
            const f = artista || proveedor ? fichaDe({ artista, proveedor }) : null;
            if (vivo && f?.publica) setFichas(x => ({ ...x, [uid]: f }));
        })();
        return () => { vivo = false; };
    }, [todos]);
    return fichas;
}

// Quién se ha apuntado a un bolo: solo lo ve quien lo publicó. `null` = aún se están leyendo
export function Postulaciones({ lista, cubierto, onEscribir, onResponder, onCubrir }: {
    lista: ApplicationWithApplicant[] | null;
    cubierto?: boolean;
    onEscribir: (uid: string) => void;
    onResponder: (id: string, status: 'accepted' | 'rejected') => void;
    onCubrir: () => void;
}) {
    const aceptado = lista?.find(a => a.status === 'accepted'), fichas = useFichas(lista?.map(a => a.applicantId) ?? []);
    const uno = lista?.filter(a => a.status === 'pending').length === 1 && !aceptado;
    // Desde un aviso, o desde «Te toca contestar», se viene a ver quién es
    const { hash, key } = useLocation(), ref = useRef<HTMLElement>(null), listos = lista !== null;
    useEffect(() => { if (listos && hash === '#postulaciones') ref.current?.scrollIntoView(); }, [listos, hash, key]);
    return (
        <section ref={ref} id="postulaciones" aria-label="Se han apuntado" className="scroll-mt-20">
            <h2 className={SECCION}>{lista?.length === 0 ? 'Nadie todavía' : lista?.length === 1 ? 'Se ha apuntado uno' : `Se han apuntado${lista?.length ? ` ${lista.length}` : ''}`}</h2>
            {lista === null ? <div className="mt-3 h-16 animate-pulse rounded-[18px] bg-fill" aria-label="Cargando" />
                : lista.length === 0 ? <p className="mt-2 max-w-[46ch] text-[17px] leading-snug text-muted-foreground">Cuando alguien se apunte, sale aquí con su mensaje. Compartir el enlace ayuda.</p>
                    : (
                        <ul className="mt-2 divide-y divide-hairline">
                            {lista.map(a => {
                                const f = fichas[a.applicantId], nombre = f?.nombre || a.applicant?.displayName || 'Alguien de Musikeeo', espera = a.status === 'pending', no = a.status === 'rejected';
                                return (
                                    <li key={a.id} className="py-5">
                                        <Link to={`/profile/${a.applicantId}`} className={cn('group flex items-start gap-4 rounded-[18px]', FOCO, no && 'opacity-60')}>
                                            {f?.fotos[0] ? <img src={f.fotos[0]} alt="" loading="lazy" decoding="async" className="h-[72px] w-[72px] shrink-0 rounded-[18px] object-cover" /> : <Avatar src={a.applicant?.photoURL} name={nombre} className="h-[72px] w-[72px] shrink-0 rounded-[18px] text-[24px]" />}
                                            <span className="min-w-0 flex-1">
                                                <span className="flex items-baseline justify-between gap-3">
                                                    <span className="truncate text-[18px] font-bold tracking-[-0.015em] text-foreground group-hover:underline group-hover:underline-offset-4">{nombre}</span>
                                                    {f?.precio ? <span className="shrink-0 text-[15px] text-muted-foreground">desde <b className="text-[17px] font-bold text-foreground">{precioBolo(f.precio)}</b></span> : null}
                                                </span>
                                                <span className="mt-0.5 line-clamp-2 text-[16px] leading-snug text-muted-foreground">{f?.frase || MODO[a.applicant?.primaryMode || ''] || 'Ver su ficha'}</span>
                                            </span>
                                        </Link>
                                        {a.message && <p className="mt-3 whitespace-pre-line break-words rounded-[18px] rounded-tl-[6px] bg-fill px-4 py-3 text-[17px] leading-snug text-foreground">{a.message}</p>}
                                        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                            {a.status === 'accepted' && <span className="mr-1 rounded-full bg-pastel-menta px-3.5 py-1.5 text-[15px] font-semibold text-pastel-menta-ink">Aceptado</span>}
                                            {espera && <button type="button" onClick={() => a.id && onResponder(a.id, 'accepted')} className={cn(uno ? AMARILLO : NEGRO, 'h-11 px-6 text-[16px]')}>Aceptar</button>}
                                            {!no && <button type="button" onClick={() => onEscribir(a.applicantId)} className={cn(GRIS, 'h-11 px-6 text-[16px]')}>Escribir</button>}
                                            {espera && <button type="button" onClick={() => a.id && onResponder(a.id, 'rejected')} className={cn(ENLACE, 'ml-2 text-muted-foreground')}>Descartar</button>}
                                            {no && <span className="text-[15px] text-muted-foreground">Descartado</span>}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
            {aceptado && !cubierto && (
                <div className="mt-1 flex items-center justify-between gap-4 rounded-[20px] bg-pastel-menta py-3 pl-4 pr-3">
                    <p className="text-[16px] leading-snug text-foreground">¿Ya lo tienes? Márcalo y deja de salir.</p>
                    <button type="button" onClick={onCubrir} className={cn(NEGRO, 'h-11 shrink-0 px-5 text-[16px]')}>Está cubierto</button>
                </div>
            )}
        </section>
    );
}
