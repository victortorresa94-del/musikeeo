import { useRef, useState, type CSSProperties, type PointerEvent as Puntero } from 'react';
import type { Semana3D } from '../../lib/web/movil';
import { useEscena3D } from '../../lib/web/escenas';
import { useProgreso } from '../../lib/web/progreso';

const DIAS = [
    { corto: 'mar', largo: 'Martes', n: 8, foto: 'martes', titulo: 'El sábado hay boda y os falta bajo.', texto: 'Abres la app y dices qué necesitas: músicos, bolos, sonido, equipo o un local.', sale: 'El inicio de la app en el móvil, con sus burbujas: músicos, bolos, bandas, sonido, equipo, locales y lo que sea.' },
    { corto: 'mié', largo: 'Miércoles', n: 9, foto: 'miercoles', titulo: 'Eliges a tres y les preguntas a la vez.', texto: 'Tocan cerca, y ves sus fotos, lo que hacen y desde cuánto cobran antes de escribir.', sale: 'Tres bajistas de Sitges con su precio, y el botón de preguntar a los tres.' },
    { corto: 'jue', largo: 'Jueves', n: 10, foto: 'jueves', titulo: 'Nora dice que sí. Trato hecho.', texto: 'El día, el sitio y el precio quedan por escrito, y ves por dónde va cada cosa.', sale: 'El trato con Nora: boda en Sitges, sábado 12 de junio a las 21:00, 180 euros. Trato hecho.' },
    { corto: 'vie', largo: 'Viernes', n: 11, foto: 'viernes', titulo: 'El set, en el móvil de todos.', texto: 'Cada canción en su tono, con letra y acordes. Se guarda en el móvil, por si el local no tiene cobertura.', sale: 'Cuatro móviles con la misma canción: la voz ve la letra, el bajo los acordes y la batería la lista.' },
    { corto: 'sáb', largo: 'Sábado', n: 12, foto: 'sabado', titulo: 'Y el sábado, a tocar.', texto: 'La hora, cómo llegar, el horario y las canciones, en una sola pantalla.', sale: 'La boda en Sitges con la furgoneta en la puerta, y el móvil diciendo que tocas en 3 horas y 20 minutos.' },
];
const FINAL = DIAS.length - 1;

/** El titular va dos veces: en el móvil, antes del bloque; en el ordenador, dentro. Solo se lee uno */
const Titulo = ({ className }: { className: string }) => <h2 className={`titular titular-2 ${className}`}>Un bolo, de martes a sábado.</h2>;

/** Lo que hace la app, contado con un bolo: al bajar pasan los días y del móvil sale lo que toca cada
 *  uno. Sin 3D quedan sus fotos; sin movimiento, una debajo de otra. */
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
                                    <button type="button" onClick={() => ve(i)} aria-label={`${d.largo} ${d.n}`} aria-current={i === dia ? 'step' : undefined} className={i < dia ? 'hecho' : ''}>
                                        <span>{d.corto}</span>
                                        <b>{d.n}<svg viewBox="0 0 24 24" aria-hidden><path d="M5.500 12.500l4.200 4.300L18.500 7.500" /></svg></b>
                                    </button>
                                </li>
                            ))}
                        </ol>
                    </nav>
                    <p className="semana-pie">Pantallas de la app, con un bolo de ejemplo.</p>
                </div>
            </div>
        </section>
    );
}
