import { Cierre } from '../../components/web/Cierre';
import { Preguntas } from '../../components/web/Preguntas';
import { QueSeTeVea } from '../../components/web/QueSeTeVea';
import { PREGUNTAS } from '../../config/webDatos';

export default function Tecnicos() {
    return (
        <>
            <QueSeTeVea />
            <Preguntas preguntas={PREGUNTAS['/tecnicos']} />
            <Cierre titulo="Fader arriba." accion={['Crear mi ficha', '/register']} segunda={['Colgar mi equipo', '/market/create']} figuras={['altavoz', 'tecnico', 'mesa', 'bateria', 'micro', 'guitarra']} />
        </>
    );
}
