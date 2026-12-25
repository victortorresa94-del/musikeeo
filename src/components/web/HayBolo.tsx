import { useEffect, useState } from 'react';
import './musicos.css';
import { menosMovimiento } from '../../lib/web/calma';
import { BOLOS, TOCAS } from '../../lib/web/musicos';
import { Elige } from './Elige';
import { Hecho } from './Iconos';

const COLOR = ['mantequilla', 'menta', 'rosa', 'lavanda'];

/** «Soy guitarrista. ¿Hay bolo?»: dices qué tocas, salen los bolos que lo piden y te apuntas de un toque */
export function HayBolo() {
    const [toca, setToca] = useState(0), [van, setVan] = useState(0), [suya, setSuya] = useState(false), [apuntados, setApuntados] = useState<number[]>([]);
    const yo = TOCAS[toca], cuantos = apuntados.length;
    // Enseña tres más y vuelve a la guitarra, para que se vea que cambia. Si alguien toca algo, se queda ahí
    useEffect(() => {
        if (suya || van > 3 || menosMovimiento()) return;
        const t = window.setTimeout(() => { setToca(van === 3 ? 0 : van + 1); setVan(van + 1); }, van ? 3200 : 3800);
        return () => clearTimeout(t);
    }, [van, suya]);
    const pone = (n: number) => { setSuya(true); setToca(n); };
    const apunta = (b: number) => { setSuya(true); setApuntados(a => a.includes(b) ? a.filter(x => x !== b) : [...a, b]); };

    return (
        <section aria-labelledby="titular" className="hay-bolo">
            <div className="ancho">
                <h1 id="titular" className="sr-only">Bolos para guitarristas, bajistas, cantantes y para quien toque</h1>
                <p className="titular hb-titular">
                    <span className="block whitespace-nowrap">Soy <Elige nombre="Qué tocas" opciones={TOCAS.map(x => x.quien)} puesta={toca} alPoner={pone} /></span>
                    <span className="block">¿Hay bolo?</span>
                </p>
                <p aria-live="polite" className="bajada bajada-heroe hb-letra">{cuantos
                    ? <><b>{cuantos === 1 ? 'Apuntado.' : `Apuntado a ${cuantos}.`}</b> A quien lo ha publicado le llega tu ficha: tus vídeos, lo que tocas y tu precio.</>
                    : 'Un bar, una boda, un grupo que se ha quedado sin nadie. Te apuntas de un toque y les llega tu ficha.'}</p>
                <div className="hb-botones">
                    <a href="/register" className="boton boton-negro">Crear mi ficha</a>
                    <a href="/eventos" className="boton boton-papel">Ver los bolos</a>
                </div>
            </div>
            <div className="hb-escena">
                <span aria-hidden className="hb-luz" />
                <span key={yo.quien} aria-hidden className="hb-yo" style={{ aspectRatio: yo.medida.join('/'), '--talla': yo.talla ?? 1 } as React.CSSProperties}>
                    <i className="sombra-pies" />
                    <img key={cuantos} src={`/images/figuras/${yo.figura}.webp`} width={yo.medida[0]} height={yo.medida[1]} alt="" className={cuantos ? 'hb-salta' : undefined} />
                </span>
                <ul key={`bolos-${yo.quien}`} aria-label={`Bolos de ejemplo para ${yo.quien}`} className="hb-bolos">
                    {yo.bolos.map((b, i) => {
                        const x = BOLOS[b], si = apuntados.includes(b);
                        return (
                            <li key={b} style={{ '--orden': i } as React.CSSProperties} className="hb-bolo">
                                <span className={`hb-dia fondo-${COLOR[b % COLOR.length]}`}><b>{x.dia}</b>{x.hora}</span>
                                <span className="hb-que"><b>{x.que}</b>{x.donde} · {x.paga}</span>
                                <button type="button" aria-pressed={si} aria-label={`${si ? 'Apuntado' : 'Me apunto'}: ${x.que}, ${x.dia} ${x.hora}, ${x.donde}`} onClick={() => apunta(b)} className="hb-si">{si ? <><Hecho className="h-4 w-4" />Apuntado</> : 'Me apunto'}</button>
                            </li>
                        );
                    })}
                </ul>
            </div>
            <p className="hb-ejemplo">Bolos de ejemplo.</p>
        </section>
    );
}
