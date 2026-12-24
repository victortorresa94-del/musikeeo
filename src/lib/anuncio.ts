// Cómo se cuenta un anuncio de equipo en su ficha y lo que se le escribe a quien lo tiene. Sin React
// ni Firebase (scripts/muro/anuncio.test.ts).
import type { Listing, ListingCondition } from '../types';
import { ciudadCorta, precioBolo } from '../components/bolos/tablon';
import { elDiaDe } from './hojas';

const LAPSO = { dia: 'al día', semana: 'a la semana', total: 'por el alquiler' } as const;
export const ESTADO: Record<ListingCondition, string> = { nuevo: 'Sin estrenar', como_nuevo: 'Casi sin uso', bueno: 'En buen estado', aceptable: 'Con señales de uso' };

/** «Se alquila a 25 € al día en Girona. En buen estado.» */
export function comoSale(l: Pick<Listing, 'type' | 'price' | 'priceUnit' | 'userLocation' | 'condition'>): string {
    const donde = ciudadCorta(l.userLocation), en = donde ? ` en ${donde}` : '';
    const sale = l.type === 'prestamo' ? `Se presta gratis${en}.`
        : l.type === 'alquiler' ? (l.price ? `Se alquila a ${precioBolo(l.price)} ${LAPSO[l.priceUnit ?? 'dia']}${en}.` : `Se alquila${en}. El precio se habla.`)
            : l.price ? `Se vende por ${precioBolo(l.price)}${en}.` : `Se vende${en}. El precio se habla.`;
    return [sale, ESTADO[l.condition] && `${ESTADO[l.condition]}.`].filter(Boolean).join(' ');
}

/** Lo que pone en el papel cuando ya no está */
export const yaNoEsta = (l: Pick<Listing, 'type'>) => l.type === 'venta' ? 'Vendido' : l.type === 'alquiler' ? 'Alquilado' : 'Prestado';

/** El mensaje, ya escrito, para retocarlo antes de enviarlo */
export function preguntaPor(l: Pick<Listing, 'type' | 'title'>, { fecha, para }: { fecha?: string; para?: string } = {}): string {
    const titulo = l.title.replace(/\s+/g, ' ').trim();
    if (l.type === 'venta') return `¡Hola! Te escribo por «${titulo}». ¿Sigue a la venta? ¿Cuándo podría verlo?`;
    return `¡Hola! Te escribo por «${titulo}». ¿Está libre${fecha ? ` ${elDiaDe(fecha)}` : ''}?${para ? ` Es para «${para}».` : ''} ¿Cómo hacemos para recogerlo?`;
}
