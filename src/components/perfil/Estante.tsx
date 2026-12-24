import { Link } from 'react-router-dom';
import '../../escenario.css';
import './perfil.css';

export interface Cosa { nombre: string; a: string; img: string; /** Lo alta que es al lado de las demás (1, la más alta) */ talla?: number }

/** Una balda con tus cosas encima: cada objeto lleva a su sitio */
export function Estante({ cosas }: { cosas: Cosa[] }) {
    return (
        <nav aria-label="Tus cosas" className="estante" style={{ '--cuantas': cosas.length } as React.CSSProperties}>
            <div aria-hidden className="balda" />
            <ul>
                {cosas.map(c => (
                    <li key={c.a}>
                        <Link to={c.a} className="cosa">
                            <span className="cosa-hueco"><img src={c.img} alt="" loading="lazy" decoding="async" draggable={false} style={{ height: `${(c.talla ?? 0.9) * 100}%` }} /></span>
                            <span className="cosa-nombre">{c.nombre}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
