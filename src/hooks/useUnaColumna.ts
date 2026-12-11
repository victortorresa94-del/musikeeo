import { useCallback, useEffect, useState } from 'react';
import { EVENTO_COLUMNAS, esTelefono, fijarUnaColumnaEnMovil, unaColumnaEnMovil } from '../components/cancionero/medir';

// «Siempre una columna en el móvil»: el valor, si estamos en un teléfono (solo ahí se enseña el
// interruptor) y cómo cambiarlo. Quien mida «que quepa» lo pone en sus dependencias
export function useUnaColumna(): [boolean, (si: boolean) => void, boolean] {
    const [valor, setValor] = useState(unaColumnaEnMovil);
    useEffect(() => {
        const f = () => setValor(unaColumnaEnMovil());
        window.addEventListener(EVENTO_COLUMNAS, f);
        return () => window.removeEventListener(EVENTO_COLUMNAS, f);
    }, []);
    const fijar = useCallback((si: boolean) => fijarUnaColumnaEnMovil(si), []);
    return [valor, fijar, esTelefono()];
}
