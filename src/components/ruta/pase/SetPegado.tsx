import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { duracionDe, textoDuracion } from '../../../lib/biblioteca';
import type { Cancion, Repertorio } from '../../../types/cancionero';

const CABEN = 12;

/** El set, escrito a mano y pegado con cinta. Tocarlo lo abre */
export function SetPegado({ r, hora, canciones }: { r: Repertorio; hora?: string; canciones: Cancion[] }) {
    const temas = useMemo(() => { const porId = new Map(canciones.map(c => [c.id, c])); return r.canciones.map(id => porId.get(id)).filter((c): c is Cancion => !!c); }, [r, canciones]);
    const { segundos, estimada } = duracionDe(temas), caben = temas.length <= CABEN + 1 ? temas.length : CABEN;
    return (
        <Link to={`/cancionero/repertorio/${r.id}`} className="set-pegado">
            <img src="/images/muro/celo-negro.webp" width={300} height={99} alt="" className="set-celo" />
            <h2>Set{hora ? ` de las ${hora}` : ''}</h2>
            <ol>{temas.slice(0, caben).map((c, i) => <li key={`${c.id}${i}`}><span>{i + 1}.</span><span className="truncate">{c.titulo}</span></li>)}</ol>
            {temas.length > caben && <p>y {temas.length - caben} más</p>}
            <p className="set-dura">{temas.length ? `${temas.length} ${temas.length === 1 ? 'tema' : 'temas'}, ${estimada ? 'unos ' : ''}${textoDuracion(segundos)}` : 'Todavía está vacío'}</p>
        </Link>
    );
}
