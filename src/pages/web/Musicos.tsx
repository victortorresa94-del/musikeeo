import { Atril } from '../../components/web/Atril';
import { Cierre } from '../../components/web/Cierre';
import { HayBolo } from '../../components/web/HayBolo';
import { OsFalta } from '../../components/web/OsFalta';
import { Preguntas } from '../../components/web/Preguntas';
import { TresPreguntas } from '../../components/web/TresPreguntas';
import { PREGUNTAS } from '../../config/webDatos';

export default function Musicos() {
    return (
        <>
            <HayBolo />
            <OsFalta />
            <Atril />
            <TresPreguntas />
            <Preguntas preguntas={PREGUNTAS['/musicos']} />
            <Cierre titulo="Que te encuentren." accion={['Crear mi ficha', '/register']} segunda={['Abrir el cancionero', '/cancionero']} figuras={['cantante', 'guitarrista-2', 'baterista', 'bajista-2', 'trompetista', 'teclista', 'cajon']} />
        </>
    );
}
