import type { ReactNode } from 'react';
import { Cabecera } from '../layout/Cabecera';
import { Segmentos } from '../tarjetas/Controles';

type Sitio = 'comprar' | 'alquilar' | 'bolos' | 'se-busca';
const SITIOS: { id: Sitio; a: string; nombre: string; className?: string }[] = [
    { id: 'comprar', a: '/market', nombre: 'Comprar' },
    { id: 'alquilar', a: '/market?modo=alquiler', nombre: 'Alquilar' },
    // En el ordenador, los bolos tienen su sitio en el menú de arriba
    { id: 'bolos', a: '/eventos', nombre: 'Bolos', className: 'md:hidden' },
    { id: 'se-busca', a: '/se-busca', nombre: 'Se busca' },
];

/** Lo de arriba del mercado, igual en sus cuatro sitios */
export function CabeceraMercado({ en, children }: { en: Sitio; children?: ReactNode }) {
    const enBolos = en === 'bolos';
    return (
        <div className="md:flex md:flex-wrap md:items-end md:justify-between md:gap-x-8">
            <Cabecera titulo={enBolos ? <><span className="md:hidden">Mercado</span><span className="max-md:hidden">Bolos</span></> : 'Mercado'} />
            {children}
            <Segmentos etiqueta="Mercado" className={enBolos ? 'mt-3.5 md:hidden' : 'mt-3.5 md:mt-9'} opciones={SITIOS.map(s => ({ ...s, puesta: s.id === en }))} />
        </div>
    );
}
