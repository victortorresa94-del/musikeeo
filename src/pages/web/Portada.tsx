import { Carta } from '../../components/web/Carta';
import { Cartel } from '../../components/web/Cartel';
import { Cierre } from '../../components/web/Cierre';
import { HeroRuta } from '../../components/web/HeroRuta';
import { Noche } from '../../components/web/Noche';
import { Preguntas } from '../../components/web/Preguntas';
import { Puertas } from '../../components/web/Puertas';
import { Tique } from '../../components/web/Tique';
import { PREGUNTAS } from '../../config/webDatos';

export default function Portada() {
    return (
        <>
            <HeroRuta />
            <Carta />
            <Cartel />
            <Puertas />
            <Noche />
            <Tique />
            <Preguntas preguntas={PREGUNTAS['/']} />
            <Cierre titulo="¿Quién toca el sábado?" accion={['Ver qué hay cerca', '/explorar']} segunda={['Publicar mi fecha', '/publicar']} />
        </>
    );
}
