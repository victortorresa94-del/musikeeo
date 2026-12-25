import { Busco } from '../../components/web/Busco';
import { Carta } from '../../components/web/Carta';
import { Domingo } from '../../components/web/Domingo';
import { HeroRuta } from '../../components/web/HeroRuta';
import { Lunes } from '../../components/web/Lunes';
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
            <Semana />
            <Domingo />
            <Lunes />
            <Noche />
            <Puertas />
            <Tique />
            <Preguntas preguntas={PREGUNTAS['/']} />
            <Busco />
        </>
    );
}
