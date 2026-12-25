import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Foto } from '../lib/fotos';
import { EN_BLANCO, type Relleno } from '../lib/miPase';

// El pase a medio rellenar. Aguanta mientras dura la pestaña: se rellena sin cuenta, se crea la cuenta
// y sigue ahí. La foto solo en memoria, que no cabe en el almacenamiento.
export interface PaseAMedias extends Relleno { foto: Foto | null }
const VACIO: PaseAMedias = { ...EN_BLANCO, foto: null };

export const useMiPase = create<PaseAMedias>()(persist((): PaseAMedias => VACIO, {
    name: 'musikeeo-mi-pase',
    storage: createJSONStorage(() => sessionStorage),
    partialize: x => ({ ...x, foto: null }),
}));
export const ponPase = (cambio: Partial<PaseAMedias>) => useMiPase.setState(cambio);
export const tirarPase = () => useMiPase.setState(VACIO);
