import { useRef, useState, type CSSProperties, type PointerEvent as Puntero } from 'react';
import type { Semana3D } from '../../lib/web/movil';
import { useEscena3D } from '../../lib/web/escenas';
import { useProgreso } from '../../lib/web/progreso';

const DIAS = [
    { corto: 'mar', largo: 'Martes', n: 8, foto: 'martes', titulo: 'El sábado hay boda y os falta bajo.', texto: 'Tus fechas van en una carretera. Cada una te dice qué queda por cerrar.', sale: 'La ruta en el móvil: boda en Sitges, quedan 4 días y te falta bajo.' },
    { corto: 'mié', largo: 'Miércoles', n: 9, foto: 'miercoles', titulo: 'Tocas el hueco y les preguntas a los tres.', texto: 'Salen los bajistas que tienes cerca, con su precio. La pregunta les llega a la vez.', sale: 'El escenario con el hueco del bajo iluminado y las fotos de tres bajistas con su precio.' },
    { corto: 'jue', largo: 'Jueves', n: 10, foto: 'jueves', titulo: 'Nora dice que sí. Trato hecho.', texto: 'El día, la hora y el dinero quedan por escrito, y se sella cuando los dos decís que sí.', sale: 'El trato entre Javi y Nora: boda en Sitges, sábado 12 a las 21:00, 180 euros, sellado.' },
    { corto: 'vie', largo: 'Viernes', n: 11, foto: 'viernes', titulo: 'El set, en el móvil de todos.', texto: 'Cada canción en su tono, con letra y acordes. Se guarda en el móvil, por si el local no tiene cobertura.', sale: 'Cuatro móviles con la misma canción: la voz ve la letra, el bajo los acordes y la batería la lista.' },
    { corto: 'sáb', largo: 'Sábado', n: 12, foto: 'sabado', titulo: 'Se apaga la luz y sale tu pase.', texto: 'La hora, cómo llegar, quién ha llegado ya y la lista de canciones. Nada más.', sale: 'El pase del sábado 12 en Sitges, a las 21:00, y el móvil contando lo que falta para tocar.' },
];
const FINAL = DIAS.length - 1;

/** El titular va dos veces: en el móvil, antes del bloque; en el ordenador, dentro. Solo se lee uno */
const Titulo = ({ className }: { className: string }) => <h2 className={`titular titular-2 ${className}`}>Un bolo, de martes a sábado.</h2>;

/** Lo que hace la app, contado con un bolo: al bajar pasan los días, se tachan en el calendario y del
 *  móvil sale lo que toca cada uno. Sin 3D quedan sus fotos; sin movimiento, una debajo de otra. */
export function Semana() {
    const pista = useRef<HTMLDivElement>(null), plano = useRef<HTMLDivElement>(null), lienzo = useRef<HTMLCanvasElement>(null), hueco = useRef<HTMLDivElement>(null);
    const seccion = useRef<HTMLElement>(null);
    const [dia, setDia] = useState(0);
    const [viva, setViva] = useState(false);
    const sitio = useRef({ dia: 0, llega: 0 }), dedo = useRef<number | null>(null);

    const escena = useEscena3D<Semana3D>(seccion, {
        forma: () => window.innerWidth < 640,
        alSoltar: () => setViva(false),
        monta: async () => {
            const { montaSemana } = await import('../../lib/web/movil');
            const s = montaSemana(lienzo.current!, hueco.current!, { alEmpezar: () => setViva(true) }, { estrecho: window.innerWidth < 640 });
            s.dia(sitio.current.dia); s.entra(sitio.current.llega);
            return s;
        },
    });
    useProgreso(pista, (p, llega) => {
        const n = Math.min(FINAL, Math.floor(p * DIAS.length));
        sitio.current = { dia: n, llega };
        setDia(n);
        escena.current?.dia(n); escena.current?.entra(llega);
    });

    const ve = (n: number) => {
        const c = pista.current; if (!c) return;
        const r = c.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + r.top + (r.height - window.innerHeight) * (n + 0.5) / DIAS.length, behavior: 'smooth' });
    };
    // El móvil sigue un poco al ratón, y se puede coger y girar
    const mueve = (e: Puntero<HTMLDivElement>) => {
        if (dedo.current !== null) { escena.current?.empuja(e.clientX - dedo.current); dedo.current = e.clientX; }
        else if (e.pointerType === 'mouse') escena.current?.puntero(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1);
    };
    const coge = (e: Puntero<HTMLDivElement>) => { if (e.button === 0) { dedo.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); } };
    const suelta = () => { if (dedo.current !== null) escena.current?.suelta(); dedo.current = null; };

    return (
        <section ref={seccion} aria-label="Un bolo, de martes a sábado" data-dia={dia} className="semana relative">
            <div className="ancho pt-20 md:pt-28 lg:hidden"><Titulo className="max-w-[9em]" /></div>
            <div ref={pista} className="semana-pista">
                <div ref={plano} onPointerMove={mueve} className={`semana-plano ${viva ? 'viva' : ''}`}>
                    <canvas ref={lienzo} aria-hidden className="semana-lienzo" />
                    <Titulo className="semana-titulo max-lg:hidden" />
                    <ol className="semana-textos">
                        {DIAS.map((d, i) => (
                            <li key={d.n} className={i === dia ? 'ahora' : i < dia ? 'antes' : ''} style={{ '--i': i } as CSSProperties}>
                                <p className="semana-fecha">{d.largo} {d.n}</p>
                                <h3 className="titular titular-3">{d.titulo}</h3>
                                <p className="bajada">{d.texto}</p>
                            </li>
                        ))}
                    </ol>
                    <div ref={hueco} className="semana-hueco" onPointerDown={coge} onPointerUp={suelta} onPointerCancel={suelta}>
                        {DIAS.map((d, i) => (
                            <picture key={d.n} className={i === dia ? 'ahora' : ''} style={{ '--i': i } as CSSProperties}>
                                <source media="(max-width: 639px)" srcSet={`/images/web/semana/${d.foto}-movil.webp`} width={880} height={1280} />
                                <img src={`/images/web/semana/${d.foto}.webp`} alt={d.sale} width={1224} height={1224} loading="lazy" draggable={false} />
                            </picture>
                        ))}
                    </div>
                    <nav aria-label="Los días" className="semana-tira">
                        <ol>
                            {DIAS.map((d, i) => (
                                <li key={d.n}>
                                    <button type="button" onClick={() => ve(i)} aria-label={`${d.largo} ${d.n}`} aria-current={i === dia ? 'step' : undefined} className={i < dia ? 'tachado' : ''}>
                                        <span>{d.corto}</span><b>{d.n}</b>
                                        {i < FINAL
                                            ? <svg viewBox="0 0 60 60" aria-hidden className="tachon"><path pathLength={1} d="M9 12C22 24 38 39 52 50" /><path pathLength={1} d="M51 9C40 21 22 40 10 53" /></svg>
                                            : <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden className="rodeado"><path vectorEffect="non-scaling-stroke" d="M66 5.500C38-.5 5 8 4 29.500 3 50 36 58.500 62 55.500 88 52.500 98.500 39 95.500 25 92 9.500 63 2.500 34 7.500" /></svg>}
                                    </button>
                                </li>
                            ))}
                        </ol>
                        <span aria-hidden className="semana-boda">la boda</span>
                    </nav>
                    <p className="semana-pie">Pantallas de la app, con un bolo de ejemplo.</p>
                </div>
            </div>
        </section>
    );
}
