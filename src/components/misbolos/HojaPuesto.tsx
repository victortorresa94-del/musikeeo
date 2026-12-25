import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { papelDe, VARIOS, type Candidato } from '../../lib/escenario';
import { minuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { idDeChat } from '../../services/chatService';
import type { Puesto } from '../../types/cancionero';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { Avatar } from '../ui/Avatar';
import { Eleccion } from '../ui/campos';
import { AMARILLO, ENTRADA } from '../ui/estilos';
import { FilaBoton, Filitas } from '../ui/filitas';

interface Props {
    donde: string;
    /** Quién podría cubrirlo, los de cerca primero */
    gente: Candidato[];
    cargando: boolean;
    /** Todos los de ese papel, para saber cómo se llaman los que ya se ha preguntado */
    porUid: Map<string, Candidato>;
    conocidos: string[];
    /** Lo que se escribe a quien se pregunta */
    mensaje: string;
    /** A dónde se va para publicar que se busca */
    publicar: string;
    alCambiar: (p: Puesto) => void; alQuitar: () => void; alPreguntar: (c: Candidato) => void;
}

/** Un puesto del grupo: quién va, a quién has preguntado o quién podría venir */
export function HojaPuesto({ puesto, onCerrar, ...resto }: Props & { puesto?: Puesto; onCerrar: () => void }) {
    return (
        <Hoja alta={puesto?.estado !== 'listo'} abierta={!!puesto} onCerrar={onCerrar} titulo={puesto ? papelDe(puesto.papel).nombre : ''} izquierda={<BotonHoja onClick={onCerrar}>Cerrar</BotonHoja>}>
            {puesto && <div className="space-y-7 px-5 pb-8 pt-3">{puesto.estado === 'listo' ? <Viene puesto={puesto} {...resto} /> : <Falta puesto={puesto} {...resto} />}</div>}
        </Hoja>
    );
}

const Titulo = ({ children }: { children: ReactNode }) => <h3 className="text-[20px] font-bold leading-tight tracking-[-0.02em] text-foreground">{children}</h3>;
const CHICO = 'pulsable h-11 shrink-0 rounded-full px-5 text-[16px] font-semibold';
const sinGente = ({ papel }: Puesto): Puesto => ({ papel, estado: 'falta' });

function Persona({ c, linea, children }: { c: Candidato; linea: ReactNode; children: ReactNode }) {
    return (
        <li className="flex min-h-[76px] items-center gap-3.5 py-2">
            <Link to={c.a || '#'} className="shrink-0 rounded-full" aria-label={`Ver la ficha de ${c.nombre}`} tabIndex={-1}><Avatar src={c.foto} name={c.nombre} className="h-14 w-14 text-[20px]" /></Link>
            <span className="min-w-0 flex-1">
                {c.a ? <Link to={c.a} className="block truncate text-[17px] font-semibold text-foreground underline-offset-4 hover:underline">{c.nombre}</Link> : <span className="block truncate text-[17px] font-semibold text-foreground">{c.nombre}</span>}
                <span className="block text-[15px] leading-snug text-muted-foreground">{linea}</span>
            </span>
            {children}
        </li>
    );
}

function Falta({ puesto, donde, gente, cargando, porUid, mensaje, publicar, alCambiar, alQuitar, alPreguntar }: Props & { puesto: Puesto }) {
    const { user } = useAuth(), papel = papelDe(puesto.papel), varios = VARIOS[puesto.papel], cerca = gente.some(c => c.cerca);
    const preguntados = (puesto.preguntados ?? []).map(u => porUid.get(u) ?? ({ uid: u, nombre: 'Alguien de Musikeeo', ciudad: '', estilos: '', a: '', cerca: false, puntos: 0 } as Candidato));
    return (
        <>
            {preguntados.length > 0 && (
                <section>
                    <Titulo>Esperando respuesta</Titulo>
                    <ul className="mt-1 divide-y divide-hairline">
                        {preguntados.map(c => (
                            <Persona key={c.uid} c={c} linea={user && <Link to={`/messages?chat=${idDeChat(user.uid, c.uid)}`} className="underline decoration-foreground/25 decoration-2 underline-offset-4">Ver la conversación</Link>}>
                                <button type="button" onClick={() => alCambiar({ papel: puesto.papel, estado: 'listo', nombre: c.nombre, uid: c.uid })} className={cn(CHICO, 'bg-foreground text-background')}>Viene</button>
                            </Persona>
                        ))}
                    </ul>
                </section>
            )}
            <section aria-busy={cargando}>
                <Titulo>{gente.length || cargando ? `${varios}${cerca && donde ? ` cerca de ${donde}` : ''}` : `Aún no hay ${minuscula(varios)} en Musikeeo`}</Titulo>
                {cargando ? <div aria-hidden className="mt-3 space-y-3">{[0, 1, 2].map(i => <div key={i} className="h-[64px] animate-pulse rounded-[18px] bg-fill" />)}</div>
                    : gente.length ? (
                        <>
                            {donde && !cerca && <p className="mt-1 text-[15px] leading-snug text-muted-foreground">Cerca de {donde} no hay nadie todavía. Pregúntales si pueden ir.</p>}
                            <ul className="mt-1 divide-y divide-hairline">
                                {gente.map(c => (
                                    <Persona key={c.uid} c={c} linea={[c.ciudad, c.precio && `desde ${c.precio.toLocaleString('es-ES')} €`].filter(Boolean).join(' · ') || c.estilos}>
                                        <button type="button" onClick={() => alPreguntar(c)} className={cn(CHICO, 'bg-fill-strong text-foreground')}>Preguntar</button>
                                    </Persona>
                                ))}
                            </ul>
                        </>
                    ) : (
                        <>
                            <p className="mt-1.5 text-[16px] leading-snug text-muted-foreground">Publica que lo buscas y te escriben a ti.</p>
                            <Link to={publicar} className={cn(AMARILLO, 'mt-4 w-full')}>Publicar «Se busca {papel.quien}»</Link>
                        </>
                    )}
            </section>
            <Filitas>
                <FilaBoton nombre="Ya tengo a alguien" onClick={() => alCambiar({ papel: puesto.papel, estado: 'listo' })} />
                {gente.length > 0 && <FilaBoton nombre={`Publicar «Se busca ${papel.quien}»`} a={publicar} />}
                <FilaBoton nombre="Preguntarlo por WhatsApp" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener')} />
                <FilaBoton nombre="Quitar este puesto" peligro onClick={alQuitar} />
            </Filitas>
        </>
    );
}

function Viene({ puesto, porUid, conocidos, alCambiar, alQuitar }: Props & { puesto: Puesto }) {
    const { user } = useAuth(), ficha = puesto.uid ? porUid.get(puesto.uid) : undefined, [nombre, setNombre] = useState(puesto.nombre ?? '');
    const pon = (n: string) => {
        const t = n.trim().slice(0, 60);
        setNombre(n);
        if (t !== (puesto.nombre ?? '')) alCambiar({ papel: puesto.papel, estado: 'listo', ...(t ? { nombre: t } : {}) });
    };
    const guardar = (e: FormEvent) => { e.preventDefault(); pon(nombre); (document.activeElement as HTMLElement | null)?.blur(); };
    return (
        <>
            <form onSubmit={guardar}>
                <label className="block"><span className="mb-2 block text-[16px] font-semibold text-foreground">Quién viene</span>
                    <input value={nombre} onChange={e => setNombre(e.target.value)} onBlur={() => pon(nombre)} placeholder="Su nombre" maxLength={60} enterKeyHint="done" className={ENTRADA} />
                </label>
                {conocidos.length > 0 && !puesto.nombre && <div className="mt-3 flex flex-wrap gap-2">{conocidos.map(n => <Eleccion key={n} puesta={false} onClick={() => pon(n)}>{n}</Eleccion>)}</div>}
            </form>
            <Filitas>
                {ficha?.a && <FilaBoton nombre="Ver su ficha" a={ficha.a} />}
                {puesto.uid && user && <FilaBoton nombre="Ver la conversación" a={`/messages?chat=${idDeChat(user.uid, puesto.uid)}`} />}
                <FilaBoton nombre="No puede venir" nota="Busca a otra persona para ese puesto" onClick={() => alCambiar(sinGente(puesto))} />
                <FilaBoton nombre="Quitar este puesto" peligro onClick={alQuitar} />
            </Filitas>
        </>
    );
}
