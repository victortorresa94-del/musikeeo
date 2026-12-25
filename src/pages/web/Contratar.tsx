import { Cierre } from '../../components/web/Cierre';
import { Ficha, Polaroid, Rodeado, Sello } from '../../components/web/Cosas';
import { CartelImpreso } from '../../components/web/Papel';
import { Preguntas } from '../../components/web/Preguntas';
import { QueSuena } from '../../components/web/QueSuena';
import { SinPeaje } from '../../components/web/SinPeaje';
import { EnLaCuerda, Tendedero, type Tendido } from '../../components/web/Tendedero';
import { PREGUNTAS } from '../../config/webDatos';

const COMO: [Tendido, Tendido, Tendido] = [
    {
        titulo: 'Cuelgas tu fecha', texto: 'Qué celebras, dónde, qué día y, si quieres, lo que puedes pagar. Un minuto.',
        papel: <EnLaCuerda ancho="248px" className="rotate-[-1.4deg]"><span className="block aspect-[2/3] shadow-e3"><CartelImpreso className="h-full" arriba="Se busca" titulo="Música para el cóctel" figura="trompetista" abajo={['Sáb 12 jun · Sitges']} /></span></EnLaCuerda>,
    },
    {
        titulo: 'Se apunta quien puede', texto: 'Cada uno te escribe con su precio y su ficha: sus vídeos, lo que toca y de dónde viene.',
        papel: (
            <span className="block w-full">
                <span className="apuntados">
                    <EnLaCuerda ancho="min(31%, 124px)" pinzas={1}><Polaroid figura="violinista" medida={[450, 860]} nombre="Vera" linea="violín" precio="160 €" /></EnLaCuerda>
                    <EnLaCuerda ancho="min(31%, 124px)" pinzas={1}><Polaroid figura="saxofonista" medida={[340, 860]} nombre="Omar" linea="saxo" precio="180 €" /></EnLaCuerda>
                    <EnLaCuerda ancho="min(31%, 124px)" pinzas={1}><Polaroid figura="cantante" medida={[414, 860]} nombre="Alma" linea="voz" precio="200 €" /></EnLaCuerda>
                </span>
                <span className="nota-apuntado"><img src="/images/muro/celo-amarillo.webp" width={300} height={99} alt="" loading="lazy" />¡Hola! El 12 lo tengo libre. Para un cóctel llevo jazz suave y algo de bossa. ¿Os va bien?</span>
            </span>
        ),
    },
    {
        titulo: 'Cerráis el trato', texto: 'Habláis directamente. Cuando los dos decís que sí, queda escrito: día, hora y precio.',
        papel: (
            <EnLaCuerda ancho="250px" className="rotate-[1.2deg]">
                <Ficha titulo="El trato" className="trato-tendido" filas={[['Qué', 'Cóctel en Sitges'], ['Cuándo', 'sáb 12 jun, 19:00'], ['Caché', '180 €'], ['Quién', <><Rodeado>Inés</Rodeado> <Rodeado>Omar</Rodeado></>]]}>
                    <span className="block h-[31cqw]" /><Sello>Trato hecho</Sello>
                </Ficha>
            </EnLaCuerda>
        ),
    },
];

export default function Contratar() {
    return (
        <>
            <QueSuena />
            <Tendedero titulo={<>Cuelgas la fecha.<br />Eliges tú.</>} cosas={COMO} nota="Con gente y precios de ejemplo." />
            <SinPeaje />
            <Preguntas preguntas={PREGUNTAS['/contratar']} />
            <Cierre titulo="Tienes fecha. Falta la música." accion={['Colgar mi fecha', '/publicar']} segunda={['Ver quién toca', '/muro/banda']} figuras={['novios', 'violinista', 'saxofonista', 'banda', 'dj', 'cantante-2', 'rumbero']} />
        </>
    );
}
