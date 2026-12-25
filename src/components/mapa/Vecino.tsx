import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { giroDe } from '../../lib/carteles';
import { descolgar } from '../../lib/descolgar';
import { dondeAnda, figuraDe, horaCorta, lineaDe, type PuntoMapa } from '../../lib/mapa';
import type { Posicion } from '../../lib/ubicacion';
import { ENLACE } from '../ruta/piezas';

type Uno = Pick<PuntoMapa, 'uid' | 'nombre' | 'foto' | 'papel' | 'etiquetas'>;

/** La foto pequeña de alguien, en papel; sin foto, su figura */
export function FotoVecino({ p }: { p: Uno }) {
    const [rota, setRota] = useState(''), foto = p.foto && rota !== p.foto ? p.foto : '';
    return (
        <span className="foto-vecino" style={{ '--giro': `${giroDe(p.uid, 3)}deg` } as CSSProperties}>
            <img src={foto || figuraDe(p)} alt="" referrerPolicy="no-referrer" decoding="async" draggable={false} onError={() => setRota(p.foto)} className={foto ? undefined : 'es-figura'} />
        </span>
    );
}

/** Alguien que tienes cerca. En el ordenador es una fila que se abre al elegirla; en el móvil, su papel */
export function Vecino({ p, yo, elegido, alElegir }: { p: PuntoMapa; yo: Posicion | null; elegido: boolean; alElegir: () => void }) {
    const quien = useRef<HTMLButtonElement>(null), navigate = useNavigate(), ficha = `/profile/${encodeURIComponent(p.uid)}`;
    return (
        <li data-vecino={p.uid} className={`vecino ${elegido ? 'es-elegido' : ''}`}>
            <button ref={quien} type="button" onClick={alElegir} aria-pressed={elegido} className="vecino-quien">
                <FotoVecino p={p} />
                <span className="min-w-0">
                    <b>{p.nombre}</b>
                    <span className="block truncate">{lineaDe(p)}</span>
                    <span className="vecino-donde">{dondeAnda(p, yo)}</span>
                    {p.ahora && p.caduca && <span className="vecino-ahora">Aquí hasta las {horaCorta(p.caduca)}</span>}
                </span>
            </button>
            <div className="vecino-hace">
                <Link to={`/messages?userId=${encodeURIComponent(p.uid)}`} className="pulsable flex h-11 items-center rounded-full bg-primary px-6 text-[16px] font-semibold text-primary-foreground">Escribirle</Link>
                <Link to={ficha} onClick={e => {
                    const foto = quien.current?.querySelector<HTMLElement>('.foto-vecino');
                    if (!foto || e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    descolgar(foto, ficha, () => navigate(ficha));
                }} className={`${ENLACE} !text-current`}>Ver su ficha</Link>
            </div>
        </li>
    );
}

/** Un papel entre la gente: cómo sales tú, que no hay nadie o preguntar a todos a la vez */
export const Papelito = ({ titulo, children, hace }: { titulo: string; children?: ReactNode; hace?: ReactNode }) => (
    <li className="vecino es-papel">
        <div className="vecino-dice"><b>{titulo}</b>{children && <p>{children}</p>}</div>
        {hace && <div className="vecino-hace">{hace}</div>}
    </li>
);
