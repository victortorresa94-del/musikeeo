import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FORMACIONES, montar, papelDe, VARIOS, type Candidato } from '../../lib/escenario';
import { useAuth } from '../../context/AuthContext';
import { idDeChat } from '../../services/chatService';
import type { Puesto } from '../../types/cancionero';
import { Avatar } from '../ui/Avatar';
import { AMARILLO, ENLACE, NEGRO } from '../ruta/piezas';
import { Elenco } from './Elenco';
import { Tarima } from './Tarima';

const Titulo = ({ children }: { children: ReactNode }) => <h2 className="text-[25px] md:text-[28px] font-bold leading-[1.12] tracking-[-0.03em] text-foreground text-balance">{children}</h2>;
const Nota = ({ children }: { children: ReactNode }) => <p className="mt-1.5 text-[17px] leading-snug text-muted-foreground text-pretty">{children}</p>;

/** Con quién se empieza: cada formación, ya subida a su escenario */
export function ElegirFormacion({ voces, alMontar }: { voces: string[]; alMontar: (p: Puesto[]) => void }) {
    return (
        <section>
            <Titulo>Empieza por una formación</Titulo>
            <Nota>Luego tocas a quien te falte.</Nota>
            <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-6">
                {FORMACIONES.map(x => (
                    <li key={x.id}>
                        <button type="button" onClick={() => alMontar(montar(x.papeles, voces))} className="pulsable block w-full text-center">
                            <Tarima puestos={montar(x.papeles)} mini className="es-chica" />
                            <span className="mt-2 block text-[17px] font-semibold text-foreground">{x.nombre}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** Sin nadie elegido: quiénes sois, con su nombre si lo pones */
export function EstaisTodos({ puestos, alTocar, children }: { puestos: Puesto[]; alTocar: (i: number) => void; children?: ReactNode }) {
    return (
        <section>
            <Titulo>{puestos.some(p => p.estado !== 'listo') ? 'Quién toca' : puestos.length === 1 ? 'Solo hacía falta uno' : 'No falta nadie'}</Titulo>
            <ul className="mt-3">
                {puestos.map((p, i) => (
                    <li key={i}>
                        <button type="button" onClick={() => alTocar(i)} className="group flex min-h-[46px] w-full items-center gap-4 text-left text-[18px]">
                            <span className="w-[104px] shrink-0 text-muted-foreground">{papelDe(p.papel).nombre}</span>
                            <span className={`min-w-0 truncate underline-offset-[5px] group-hover:underline decoration-2 decoration-foreground/25 ${p.nombre ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>{p.estado === 'falta' ? 'Falta' : p.estado === 'preguntado' ? 'Preguntado' : p.nombre || 'Poner nombre'}</span>
                        </button>
                    </li>
                ))}
            </ul>
            {children}
        </section>
    );
}

interface Props {
    puesto: Puesto;
    donde: string;
    gente: Candidato[];
    cargando: boolean;
    /** Todos los de ese papel, para saber cómo se llaman los que ya se ha preguntado */
    porUid: Map<string, Candidato>;
    /** Nombres que ya han salido en otras fechas para ese papel */
    conocidos: string[];
    alCambiar: (p: Puesto) => void;
    alQuitar: () => void;
    alPreguntar: (a: Candidato[]) => void;
    mensaje: string;
    alMuro: string;
}

/** El sitio que has tocado: quién lo ocupa, a quién has preguntado o quién podría venir */
export function PanelPuesto(props: Props) {
    const { puesto } = props;
    if (puesto.estado === 'listo') return <Listo {...props} />;
    if (puesto.estado === 'preguntado') return <Preguntado {...props} />;
    return <Falta {...props} />;
}

function Conversacion({ con, className = ENLACE }: { con: string; className?: string }) {
    const { user } = useAuth();
    return user ? <Link to={`/messages?chat=${idDeChat(user.uid, con)}`} className={className}>Ver la conversación</Link> : null;
}
const sinGente = ({ papel }: Puesto): Puesto => ({ papel, estado: 'falta' });

function Falta({ puesto, donde, gente, cargando, alCambiar, alQuitar, alPreguntar, mensaje, alMuro }: Props) {
    const p = papelDe(puesto.papel), varios = VARIOS[puesto.papel], cerca = gente.some(c => c.cerca);
    const pasalo = `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
    return (
        <section aria-label={`Quién puede cubrir: ${p.nombre}`}>
            {cargando ? <div aria-hidden className="h-[330px] animate-pulse rounded-[24px] bg-fill" /> : gente.length ? (
                <>
                    <div className="max-md:sr-only"><Titulo>{gente.length === 1 ? `Un ${p.quien}` : varios}{cerca && donde ? ` cerca de ${donde}` : ''}</Titulo></div>
                    {donde && !cerca && <div className="max-md:text-center"><Nota>Cerca de {donde} todavía no hay nadie.<span className="max-md:hidden"> Pregunta si pueden ir.</span></Nota></div>}
                    <Elenco papel={puesto.papel} gente={gente} alPreguntar={alPreguntar} />
                </>
            ) : (
                <>
                    <Titulo>Todavía no hay {varios.charAt(0).toLowerCase() + varios.slice(1)} en Musikeeo{donde ? ` cerca de ${donde}` : ''}</Titulo>
                    <Nota>Cuelga un «se busca» y te escriben, o pásalo a los tuyos con el mensaje ya escrito.</Nota>
                    <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
                        <Link to={alMuro} className={AMARILLO}>Colgar «Se busca {p.quien}»</Link>
                        <a href={pasalo} target="_blank" rel="noopener noreferrer" className={ENLACE}>Pasarlo por WhatsApp</a>
                    </p>
                </>
            )}
            <p className="mt-2 flex flex-wrap gap-x-6 max-md:justify-center">
                <button type="button" onClick={() => alCambiar({ papel: puesto.papel, estado: 'listo' })} className={ENLACE}>Ya tengo a alguien</button>
                {gente.length > 0 && <a href={pasalo} target="_blank" rel="noopener noreferrer" className={ENLACE}>Pasarlo por WhatsApp</a>}
                <button type="button" onClick={alQuitar} className={`${ENLACE} text-muted-foreground`}>Quitar {p.nombre === 'DJ' ? 'DJ' : p.nombre.toLowerCase()}</button>
            </p>
        </section>
    );
}

function Preguntado({ puesto, gente, porUid, alCambiar, alPreguntar, ...resto }: Props) {
    const [mas, setMas] = useState(false);
    const p = papelDe(puesto.papel), a = (puesto.preguntados ?? []).map(u => porUid.get(u) ?? ({ uid: u, nombre: 'Alguien de Musikeeo', ciudad: '', estilos: '', a: '', cerca: false, puntos: 0 } as Candidato));
    if (mas) return <Falta puesto={sinGente(puesto)} gente={gente} porUid={porUid} alCambiar={alCambiar} alPreguntar={alPreguntar} {...resto} />;
    return (
        <section aria-label={`${p.nombre}: a quién has preguntado`}>
            <Titulo>Esperando a que te digan algo</Titulo>
            <Nota>Te contestan en Mensajes. Cuando alguien te diga que sí, súbelo al escenario.</Nota>
            <ul className="mt-4">
                {a.map(c => (
                    <li key={c.uid} className="flex min-h-[72px] items-center gap-3.5">
                        <Avatar src={c.foto} name={c.nombre} className="h-14 w-14 text-[20px]" />
                        <span className="min-w-0 flex-1">
                            {c.a ? <Link to={c.a} className="block truncate text-[18px] font-semibold text-foreground">{c.nombre}</Link> : <span className="block truncate text-[18px] font-semibold text-foreground">{c.nombre}</span>}
                            <Conversacion con={c.uid} className="text-[16px] text-muted-foreground underline decoration-foreground/20 decoration-2 underline-offset-4" />
                        </span>
                        <button type="button" onClick={() => alCambiar({ papel: puesto.papel, estado: 'listo', nombre: c.nombre, uid: c.uid })} className="pulsable h-11 shrink-0 rounded-full bg-foreground px-5 text-[16px] font-semibold text-background">Viene</button>
                    </li>
                ))}
            </ul>
            <p className="mt-2 flex flex-wrap gap-x-6">
                {gente.length > 0 && <button type="button" onClick={() => setMas(true)} className={ENLACE}>Preguntar a más</button>}
                <button type="button" onClick={() => alCambiar({ papel: puesto.papel, estado: 'listo' })} className={ENLACE}>Ya tengo a otro</button>
            </p>
        </section>
    );
}

function Listo({ puesto, porUid, conocidos, alCambiar, alQuitar }: Props) {
    const p = papelDe(puesto.papel), ficha = puesto.uid ? porUid.get(puesto.uid) : undefined;
    const [nombre, setNombre] = useState(puesto.nombre ?? '');
    const otros = useMemo(() => conocidos.filter(n => n !== puesto.nombre).slice(0, 5), [conocidos, puesto.nombre]);
    const poner = (n: string) => { setNombre(n); if (n.trim() !== (puesto.nombre ?? '')) alCambiar({ papel: puesto.papel, estado: 'listo', ...(n.trim() ? { nombre: n.trim().slice(0, 60) } : {}), ...(puesto.uid && n.trim() === puesto.nombre ? { uid: puesto.uid } : {}) }); };
    const guardar = (e: FormEvent) => { e.preventDefault(); poner(nombre); (document.activeElement as HTMLElement | null)?.blur(); };
    return (
        <section aria-label={p.nombre}>
            <Titulo>{puesto.nombre ? `${puesto.nombre}, ${p.nombre === 'DJ' ? 'DJ' : p.nombre.toLowerCase()}` : p.nombre}</Titulo>
            <form onSubmit={guardar} className="mt-4 flex h-[54px] max-w-[420px] items-center rounded-full bg-fill pl-5 pr-1.5 focus-within:ring-2 focus-within:ring-foreground/15">
                <input value={nombre} onChange={e => setNombre(e.target.value)} onBlur={() => poner(nombre)} placeholder="¿Quién viene?" aria-label={`Quién toca: ${p.nombre}`} maxLength={60} enterKeyHint="done"
                    className="h-full min-w-0 flex-1 bg-transparent text-[18px] text-foreground placeholder:text-muted-foreground focus:outline-none" />
                {nombre.trim() !== (puesto.nombre ?? '') && <button type="submit" className="pulsable h-[42px] shrink-0 rounded-full bg-foreground px-5 text-[16px] font-semibold text-background">Guardar</button>}
            </form>
            {otros.length > 0 && !puesto.nombre && (
                <p className="mt-2 flex flex-wrap gap-x-5">{otros.map(n => <button key={n} type="button" onMouseDown={e => e.preventDefault()} onClick={() => poner(n)} className={ENLACE}>{n}</button>)}</p>
            )}
            {puesto.uid && <p className="mt-2 flex flex-wrap gap-x-6">{ficha?.a && <Link to={ficha.a} className={ENLACE}>Ver su ficha</Link>}<Conversacion con={puesto.uid} /></p>}
            <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1">
                <button type="button" onClick={() => alCambiar(sinGente(puesto))} className={NEGRO}>No puede venir</button>
                <button type="button" onClick={alQuitar} className={`${ENLACE} text-muted-foreground`}>Quitar del escenario</button>
            </p>
        </section>
    );
}
