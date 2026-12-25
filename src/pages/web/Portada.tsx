import { Carta } from '../../components/web/Carta';
import { Cartel } from '../../components/web/Cartel';
import { Cierre } from '../../components/web/Cierre';
import { HeroRuta } from '../../components/web/HeroRuta';
import { Noche } from '../../components/web/Noche';
import { Preguntas } from '../../components/web/Preguntas';
import { Puertas } from '../../components/web/Puertas';
import { Semana } from '../../components/web/Semana';
import { Tique } from '../../components/web/Tique';
import { PREGUNTAS } from '../../config/webDatos';

export default function Portada() {
    return (
        <>
            <HeroRuta />
            <Carta />
            <Cartel />
            <Semana />
            <Noche />
            <Puertas />
            <Tique />
            <Preguntas preguntas={PREGUNTAS['/']} />
            <Cierre titulo="¿Quién toca el sábado?" accion={['Ver qué hay cerca', '/muro']} segunda={['Publicar lo mío', '/publicar']} />
        </>
    );
}
