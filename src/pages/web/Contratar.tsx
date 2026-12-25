import { Cierre } from '../../components/web/Cierre';
import { Hecho } from '../../components/web/Iconos';
import { Cara, Filas, Pasos, type Paso } from '../../components/web/Piezas';
import { Preguntas } from '../../components/web/Preguntas';
import { QueSuena } from '../../components/web/QueSuena';
import { SinPeaje } from '../../components/web/SinPeaje';
import { PREGUNTAS } from '../../config/webDatos';

const APUNTAN: { nombre: string; linea: string; precio: string; figura: string; medida: [number, number]; fondo: string }[] = [
    { nombre: 'Vera', linea: 'Violín', precio: '160 €', figura: 'violinista', medida: [450, 860], fondo: 'rosa' },
    { nombre: 'Omar', linea: 'Saxo', precio: '180 €', figura: 'saxofonista', medida: [340, 860], fondo: 'cielo' },
    { nombre: 'Alma', linea: 'Voz', precio: '200 €', figura: 'cantante', medida: [414, 860], fondo: 'menta' },
];
const llega = (n: number) => ({ '--n': n }) as React.CSSProperties;

const COMO: [Paso, Paso, Paso] = [
    {
        titulo: 'Publicas tu fecha', texto: 'Qué celebras, dónde, qué día y, si quieres, lo que puedes pagar. Un minuto.', fondo: 'mantequilla',
        pieza: (
            <span className="pub">
                <span className="pub-foto fondo-melocoton"><img src="/images/figuras/trompetista.webp" width={458} height={860} alt="" loading="lazy" /><span className="pub-dia"><b>12</b>jun</span></span>
                <span className="pub-que"><b>Música para el cóctel</b>Sitges, 19:00 · Hasta 200 €</span>
                <span className="pub-hecho llega" style={llega(1)}><Hecho className="h-5 w-5" />Publicado</span>
            </span>
        ),
    },
    {
        titulo: 'Se apunta quien puede', texto: 'Cada uno te escribe con su precio y su ficha: sus vídeos, lo que toca y de dónde viene.', fondo: 'cielo',
        pieza: (
            <span className="apuntan">
                {APUNTAN.map((x, i) => (
                    <span key={x.nombre} className="llega" style={llega(i)}><span className={`apunta ${i === 1 ? 'esta' : ''}`}><Cara {...x} /><span><b>{x.nombre}</b>{x.linea}</span><strong>{x.precio}</strong></span></span>
                ))}
            </span>
        ),
    },
    {
        titulo: 'Cerráis el trato', texto: 'Habláis directamente. Cuando los dos decís que sí, queda escrito: día, hora y precio.', fondo: 'menta',
        pieza: (
            <span className="charla">
                <span className="globo llega" style={llega(0)}>¡Hola! El 12 lo tengo libre. Llevo jazz suave y algo de bossa. ¿Os va bien?</span>
                <span className="globo mio llega" style={llega(1)}>¡Nos encanta!</span>
                <span className="llega" style={llega(2)}><Filas filas={[['Día', 'Sáb 12 jun, 19:00'], ['Precio', '180 €']]}><span className="filas-hecho"><Hecho className="h-5 w-5" />Trato hecho</span></Filas></span>
            </span>
        ),
    },
];

export default function Contratar() {
    return (
        <>
            <QueSuena />
            <Pasos titulo={<>Publicas la fecha.<br />Eliges tú.</>} pasos={COMO} nota="Con gente y precios de ejemplo." />
            <SinPeaje />
            <Preguntas preguntas={PREGUNTAS['/contratar']} />
            <Cierre titulo="Tienes fecha. Falta la música." accion={['Publicar mi fecha', '/publicar']} segunda={['Ver quién toca', '/explorar/banda']} figuras={['novios', 'violinista', 'saxofonista', 'banda', 'dj', 'cantante-2', 'rumbero']} />
        </>
    );
}
