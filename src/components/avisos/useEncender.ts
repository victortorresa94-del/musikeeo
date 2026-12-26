import { useState } from 'react';
import { toast } from 'sonner';
import { useAvisos } from '../../hooks/useAvisos';
import { esIPhone, queAparato } from '../../lib/avisos';
import { apagar, encender, puedeAvisar } from '../../services/avisosService';

const esto = () => ({ ua: navigator.userAgent, plataforma: navigator.platform, dedos: navigator.maxTouchPoints });
/** Por qué no suena aquí, y qué hacer */
export const PORQUE = {
    bloqueado: () => `Están bloqueadas. Se permiten en los ajustes del ${esIPhone(esto()) ? 'iPhone, en Notificaciones' : 'navegador, en musikeeo.com'}.`,
    instalar: () => 'En el iPhone solo suenan con Musikeeo en la pantalla de inicio. Toca Compartir, «Añadir a pantalla de inicio», y entra con tu cuenta desde ese icono.',
    no: () => 'Este navegador no puede. Te llegan por correo.',
};

/** Que suene este aparato, o que deje de sonar. Dice cómo ha ido */
export function useEncender() {
    const [ocupado, setOcupado] = useState(false), { aqui } = useAvisos();
    const cambia = async () => {
        setOcupado(true);
        // Nada antes de `encender`: el iPhone solo pregunta si es lo primero que pasa al tocar
        const r = aqui ? await apagar().then(() => 'no' as const, () => 'mal' as const) : await encender();
        setOcupado(false);
        if (r === 'si') toast.success('Encendidos. Te acaba de llegar uno de prueba.');
        else if (r === 'bloqueado') toast.error(PORQUE.bloqueado());
        else if (r === 'mal') toast.error('No ha podido ser. Mira la conexión y prueba otra vez.');
    };
    return { aqui, ocupado, cambia, puede: puedeAvisar(), aparato: queAparato(esto()) };
}
