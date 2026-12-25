import { Cierre } from '../../components/web/Cierre';
import { Preguntas } from '../../components/web/Preguntas';
import { QueSeTeVea } from '../../components/web/QueSeTeVea';
import { Rack } from '../../components/web/Rack';
import { PREGUNTAS } from '../../config/webDatos';

export default function Tecnicos() {
    return (
        <>
            <QueSeTeVea />
            <Rack />
            <Preguntas preguntas={PREGUNTAS['/tecnicos']} />
            <Cierre titulo="Fader arriba." accion={['Crear mi ficha', '/register']} segunda={['Colgar mi equipo', '/market/create']} figuras={['altavoz', 'tecnico', 'mesa', 'bateria', 'micro', 'guitarra']} />
        </>
    );
}
