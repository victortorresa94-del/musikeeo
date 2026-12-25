import { useRef, useState } from 'react';
import { menosMovimiento } from '../../lib/web/calma';
import { SE_APUNTAN, colgarDia, type SeApunta } from '../../lib/web/salas';
import { Rodeado } from './Cosas';

/** Una línea a tiza: se escribe de izquierda a derecha con la tiza delante */
const Linea = ({ children, clase, tarda = 0 }: { children: string; clase: string; tarda?: number }) => (
    <span className={`pz-linea ${clase}`} style={{ '--tarda': `${tarda}ms`, '--dura': `${240 + children.length * 42}ms` } as React.CSSProperties}><span className="pz-letra">{children}</span><i aria-hidden className="pz-tiza" /></span>
);

/** Se apuntan tres y eliges: su nombre va a la pizarra de la puerta. ¿Se caen? Se borra y se escribe otro */
export function Pizarra() {
    const [quien, setQuien] = useState<string | null>(null), [caidos, setCaidos] = useState<string[]>([]), [borrando, setBorrando] = useState(false);
    const borrador = useRef<HTMLSpanElement>(null);
    const hay = SE_APUNTAN.find(s => s.id === quien), quedan = SE_APUNTAN.length - caidos.length;

    /** El borrador sale de la bandeja, da tres pasadas y vuelve */
    const borra = (luego: () => void) => {
        const el = borrador.current, caja = el?.closest<HTMLElement>('.pizarra');
        if (!el || !caja || menosMovimiento()) return luego();
        const w = caja.clientWidth, h = caja.clientHeight, x = el.offsetLeft, y = el.offsetTop, a = (px: number, py: number, g = 0) => `translate(${px * w - x}px, ${py * h - y}px) rotate(${g}deg)`;
        setBorrando(true);
        window.setTimeout(luego, 900);
        el.animate([{ transform: 'none' }, { transform: a(0.1, 0.34, -16), offset: 0.2 }, { transform: a(0.72, 0.3, -9), offset: 0.38 }, { transform: a(0.12, 0.46, -14), offset: 0.55 }, { transform: a(0.74, 0.48, -7), offset: 0.74 }, { transform: 'none' }],
            { duration: 1500, easing: 'ease-in-out' }).onfinish = () => setBorrando(false);
    };
    const elige = (s: SeApunta) => {
        if (borrando || caidos.includes(s.id) || s.id === quien) return;
        if (quien) borra(() => setQuien(s.id)); else setQuien(s.id);
    };
    const seCaen = () => { if (hay && !borrando) { setCaidos([...caidos, hay.id]); borra(() => setQuien(null)); } };
    const otraVez = () => borra(() => { setQuien(null); setCaidos([]); });

    return (
        <section aria-labelledby="t-pizarra" className="fondo-mantequilla overflow-x-clip py-20 md:py-28">
            <div className="ancho pz-caja">
                <div data-entra className="pizarra">
                    <div className={`pz-fondo ${borrando ? 'se-borra' : ''}`}>
                        <span aria-hidden className="pz-rastro">{caidos.map(id => <span key={id}>{SE_APUNTAN.find(s => s.id === id)!.nombre}</span>)}</span>
                        <p className="pz-texto" key={quien ?? 'nadie'}>
                            <span className="pz-fijo">Este viernes</span>
                            {hay ? <><Linea clase="pz-nombre">{hay.nombre}</Linea><Linea clase="pz-que" tarda={300 + hay.nombre.length * 42}>{hay.pizarra}</Linea></> : <span className="pz-nombre pz-nadie">¿ . . . ?</span>}
                            <span className="pz-hora">a las 22:00, entrada libre</span>
                        </p>
                        <svg aria-hidden viewBox="0 0 120 90" className="pz-dibujo"><path d="M30 66V20L74 11V56" /><path d="M30 31 74 22" /><path d="M30 66C30 74 15 77 14 69 13 61 30 58 30 66ZM74 56C74 64 59 67 58 59 57 51 74 48 74 56Z" /><path d="M96 20l4 10 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1Z" /></svg>
                    </div>
                    <span aria-hidden className="pz-bandeja"><i /><i /><i /></span>
                    <span ref={borrador} aria-hidden className="pz-borrador" />
                </div>
                <div className="pz-lado">
                    <h2 id="t-pizarra" data-entra className="titular titular-2">Se apuntan tres.<br /> Eliges tú.</h2>
                    <p data-entra className="bajada mt-4 max-w-[27em]">De cada uno ves su ficha, sus vídeos y lo que pide. Aceptas, contestas o dices que no desde el mismo sitio.</p>
                    <ul className="pz-gente">
                        {SE_APUNTAN.map((s, i) => {
                            const caido = caidos.includes(s.id), es = quien === s.id;
                            return (
                                <li key={s.id} data-entra style={{ '--orden': i } as React.CSSProperties}>
                                    <button type="button" onClick={() => elige(s)} disabled={caido} aria-pressed={es} className={`pz-uno ${es ? 'es-este' : ''} ${caido ? 'es-caido' : ''}`}>
                                        <span className="pz-foto"><img src={`/images/figuras/m/${s.figura}.webp`} width={s.medida[0]} height={s.medida[1]} alt="" loading="lazy" /></span>
                                        <span className="min-w-0">
                                            <span className="pz-quien">{es ? <Rodeado>{s.nombre}</Rodeado> : <span>{s.nombre}</span>}<small>{s.linea}</small></span>
                                            <span className="pz-dice">{caido ? s.fallo : s.dice}</span>
                                        </span>
                                        <b className="pz-precio">{s.precio}</b>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    <div aria-live="polite" className="pz-pie">
                        {hay ? <><b>Viernes cubierto.</b>{quedan > 1 ? <button type="button" onClick={seCaen}>¿Y si se caen?</button> : <button type="button" onClick={otraVez}>Borrar la pizarra</button>}<a href={colgarDia()}>Colgar mi fecha</a></>
                            : caidos.length ? <b>{quedan === 2 ? 'Los otros dos siguen ahí. Toca a uno.' : 'Queda uno, y puede.'}</b> : <span>Toca a quien te guste. Gente y precios de ejemplo.</span>}
                    </div>
                </div>
            </div>
        </section>
    );
}
