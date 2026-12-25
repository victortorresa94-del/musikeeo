import { useLayoutEffect } from 'react';
import { quitaArranque } from '../../lib/arranque';

/** Ya hay una pantalla que enseñar: fuera el logo de mientras. Va junto a lo que se carga aparte */
export const YaEsta = () => { useLayoutEffect(() => { quitaArranque(); }, []); return null; };
