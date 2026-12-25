import { useCallback, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ciudadCorta } from '../components/bolos/tablon';

const CLAVE = 'musikeeo-ciudad-v1';
const leer = (): string | null => { try { return localStorage.getItem(CLAVE); } catch { return null; } };

/** Dónde está quien mira, para enseñarle primero lo de cerca: lo que elija y, si no ha elegido, lo de su ficha */
export function useCiudad(): [string, (c: string) => void] {
    const { userProfile } = useAuth();
    const [puesta, setPuesta] = useState(leer);
    const pone = useCallback((c: string) => { setPuesta(c); try { localStorage.setItem(CLAVE, c); } catch { /* sin almacenamiento: dura esta visita */ } }, []);
    return [puesta ?? ciudadCorta(userProfile?.location), pone];
}
