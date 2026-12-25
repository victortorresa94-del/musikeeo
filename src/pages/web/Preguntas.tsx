import { useEffect, useMemo, useRef, useState } from 'react';
import '../../components/web/preguntas.css';
import { Cierre } from '../../components/web/Cierre';
import { Buscar } from '../../components/web/Iconos';
import { Desgarro, PapelRasgado } from '../../components/web/Papel';
import { ListaPreguntas } from '../../components/web/Preguntas';
import { GRUPOS_PREGUNTAS } from '../../config/webDatos';
import { menosMovimiento } from '../../lib/web/calma';
import { busca, EJEMPLOS } from '../../lib/web/preguntas';

const TODAS = GRUPOS_PREGUNTAS.flatMap(g => g.preguntas);
/** Quién pregunta en cada grupo */
const QUIEN: Record<string, [string, number, number]> = { '/': ['banda', 877, 860], '/contratar': ['novios', 478, 785], '/musicos': ['rumbero', 570, 860], '/salas': ['sala', 500, 776], '/tecnicos': ['tecnico', 518, 840] };
const ancla = (ruta: string) => ruta === '/' ? 'para-todos' : ruta.slice(1);

/** Los ejemplos se escriben solos una vez, hasta que alguien pone el cursor */
function useSeEscribe(parado: boolean) {
    const [puesto, setPuesto] = useState(EJEMPLOS[0]);
    useEffect(() => {
        if (parado || menosMovimiento()) return;
        let i = 0, n = EJEMPLOS[0].length, reloj = 0, borra = true;
        const paso = () => {
            if (borra) { n -= 2; if (n <= 0) { n = 0; borra = false; i++; if (i >= EJEMPLOS.length) return setPuesto(EJEMPLOS[0]); } }
            else { n++; if (n >= EJEMPLOS[i].length) borra = true; }
            setPuesto(EJEMPLOS[i].slice(0, n));
            reloj = window.setTimeout(paso, borra ? (n === EJEMPLOS[i].length ? 1700 : 22) : 52);
        };
        reloj = window.setTimeout(paso, 2200);
        return () => clearTimeout(reloj);
    }, [parado]);
    return puesto;
}

export default function Preguntas() {
    const [texto, setTexto] = useState(''), [dentro, setDentro] = useState(false), campo = useRef<HTMLInputElement>(null);
    const ejemplo = useSeEscribe(dentro || !!texto), salen = useMemo(() => busca(texto, TODAS), [texto]);
    return (
        <>
            <section aria-labelledby="t-heroe" className="pregunta-lo">
                <img src="/images/web/papel-amarillo.webp" alt="" width={1600} height={905} className="absolute inset-0 -z-10 h-full w-full object-cover" />
                <div className="ancho">
                    <h1 id="t-heroe" className="titular titular-1">Pregunta<br className="sm:hidden" /> lo que quieras.</h1>
                    <form role="search" onSubmit={e => { e.preventDefault(); campo.current?.blur(); }} className="pl-tira">
                        <PapelRasgado forma={2} />
                        <Buscar className="pl-lupa" />
                        <span className="pl-hueco">
                            <input ref={campo} type="search" value={texto} onChange={e => setTexto(e.target.value)} onFocus={() => setDentro(true)} onBlur={() => setDentro(false)} aria-label="Escribe tu pregunta" aria-controls="respuestas" enterKeyHint="search" autoComplete="off" spellCheck={false} />
                            {!texto && <span aria-hidden className={`pl-ejemplo ${dentro ? 'es-suave' : ''}`}>{dentro ? 'Escribe aquí' : ejemplo}</span>}
                        </span>
                    </form>
                    <p role="status" className="pl-cuantas">{salen ? salen.length ? `${salen.length} ${salen.length === 1 ? 'respuesta' : 'respuestas'}` : 'Esa no la tenemos' : ''}</p>
                </div>
                <Desgarro lado="abajo" />
            </section>

            <div id="respuestas" className="ancho pl-caja">
                {salen ? salen.length ? <div className="pl-salen"><ListaPreguntas key={salen.map(q => q.p).join()} preguntas={salen} grupo="salen" /></div> : (
                    <div className="pl-salen pl-ninguna">
                        <p className="titular titular-3">Esa no la tenemos escrita. Mándanosla y te contestamos.</p>
                        <a href={`mailto:hola@musikeeo.com?subject=${encodeURIComponent(texto.trim())}`} className="boton boton-negro">Mandar la pregunta</a>
                    </div>
                ) : (
                    <>
                        <nav aria-label="Quién pregunta" className="pl-indice">
                            <ul>
                                {GRUPOS_PREGUNTAS.map(g => {
                                    const [f, w, h] = QUIEN[g.ruta];
                                    return <li key={g.ruta}><a href={`#${ancla(g.ruta)}`}><span className="pl-cara"><img src={`/images/figuras/${f}.webp`} width={w} height={h} alt="" /></span>{g.titulo}</a></li>;
                                })}
                            </ul>
                        </nav>
                        <div className="pl-grupos">
                            {GRUPOS_PREGUNTAS.map(g => (
                                <section key={g.ruta} id={ancla(g.ruta)} aria-labelledby={`g-${ancla(g.ruta)}`} className="pl-grupo">
                                    <h2 id={`g-${ancla(g.ruta)}`} className="titular titular-3">{g.titulo}</h2>
                                    <ListaPreguntas preguntas={g.preguntas} grupo={ancla(g.ruta)} />
                                </section>
                            ))}
                        </div>
                    </>
                )}
            </div>
            <Cierre titulo="¿Y si lo ves?" accion={['Ver qué hay cerca', '/muro']} segunda={['Publicar lo mío', '/publicar']} />
        </>
    );
}
