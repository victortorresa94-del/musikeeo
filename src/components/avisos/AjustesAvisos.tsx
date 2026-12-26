import { toast } from 'sonner';
import { useAvisos } from '../../hooks/useAvisos';
import type { AjustesAvisos as Cuales } from '../../lib/avisos';
import { ajustar } from '../../services/avisosService';
import { Interruptor } from '../ui/campos';
import { FilaCon, Filitas } from '../ui/filitas';
import { PORQUE, useEncender } from './useEncender';

const DE_QUE: [keyof Cuales, string, string][] = [
    ['mensajes', 'Mensajes y pedidos', 'Cuando te escriben, te piden o te proponen un trato'],
    ['bolos', 'Bolos', 'Cuando se apuntan al tuyo o te dicen que sí'],
    ['comentarios', 'Comentarios', 'Cuando comentan un vídeo o una foto tuya'],
];

/** «Avisos» en los ajustes: si suena este aparato, si te escribimos, y de qué */
export function AjustesAvisos({ className }: { className?: string }) {
    const { queda } = useAvisos(), { aqui, ocupado, cambia, puede, aparato } = useEncender();
    if (!queda) return null;
    const pon = async (que: keyof Cuales) => { if (!(await ajustar(que, !queda.ajustes[que]))) toast.error('No se ha guardado. Prueba otra vez.'); };
    return (
        <Filitas titulo="Avisos" className={className}>
            <FilaCon nombre={`En ${aparato}`} nota={puede !== 'si' ? PORQUE[puede]() : 'Suena aunque no tengas la app abierta. Mientras tocas, no.'}>
                {puede === 'si' && <Interruptor puesto={aqui} etiqueta={`Avisos en ${aparato}`} ocupado={ocupado} onClick={() => void cambia()} />}
            </FilaCon>
            <FilaCon nombre="Por correo" nota={`Solo si no lo has visto en la app.${queda.correoOk ? '' : ' Confirma tu correo, ahí arriba, y te dirá también quién es.'}`}>
                <Interruptor puesto={queda.ajustes.correo} etiqueta="Avisos por correo" onClick={() => void pon('correo')} />
            </FilaCon>
            {DE_QUE.map(([que, nombre, nota]) => <FilaCon key={que} nombre={nombre} nota={nota}><Interruptor puesto={queda.ajustes[que]} etiqueta={`Avisos de ${nombre.toLowerCase()}`} onClick={() => void pon(que)} /></FilaCon>)}
        </Filitas>
    );
}
