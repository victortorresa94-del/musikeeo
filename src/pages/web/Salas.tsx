import { Cierre } from '../../components/web/Cierre';
import { EnciendeElBar } from '../../components/web/EnciendeElBar';
import { Pizarra } from '../../components/web/Pizarra';
import { Preguntas } from '../../components/web/Preguntas';
import { QuienToca } from '../../components/web/QuienToca';
import { PREGUNTAS } from '../../config/webDatos';

export default function Salas() {
    return (
        <>
            <QuienToca />
            <Pizarra />
            <EnciendeElBar />
            <Preguntas preguntas={PREGUNTAS['/salas']} />
            <Cierre titulo="El viernes, cubierto." accion={['Publicar una fecha', '/publicar']} segunda={['Ver bandas', '/explorar/banda']} figuras={['dj', 'saxofonista', 'banda', 'cantante-2', 'cajon', 'baterista-2']} />
        </>
    );
}
