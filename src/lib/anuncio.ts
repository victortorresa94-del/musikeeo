// Cómo se cuenta un anuncio de equipo en su ficha y lo que se le escribe a quien lo tiene. Sin React
// ni Firebase (scripts/muro/anuncio.test.ts).
import type { Listing, ListingCategory, ListingCondition } from '../types';
import { ciudadCorta, norm, precioBolo } from '../components/bolos/tablon';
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

const CORTO = { dia: '/día', semana: '/semana', total: '' } as const;
/** Lo que pone en la tarjeta: «40 €» y «/día», «Gratis» o «A hablar» */
export const precioDeAnuncio = (l: Pick<Listing, 'type' | 'price' | 'priceUnit'>): { cifra: string; lapso?: string } =>
    l.type === 'prestamo' ? { cifra: 'Gratis' } : !l.price ? { cifra: 'A hablar' } : { cifra: precioBolo(l.price), lapso: l.type === 'alquiler' ? CORTO[l.priceUnit ?? 'dia'] : undefined };

const FIGURA: Partial<Record<ListingCategory, string>> = {
    guitarras: '3d/guitarra', bajos: '3d/guitarra', cuerdas: 'figuras/violinista', teclados: 'figuras/piano', bateria: 'figuras/bateria', pa_sonido: '3d/altavoz', iluminacion: '3d/escenario',
    recording: '3d/microfono', accesorios: 'figuras/cable', viento: 'figuras/saxofonista', partituras: 'figuras/cable', otros: '3d/flightcase',
};
// Lo que dice el nombre manda sobre su familia: una mesa y un altavoz van las dos en «sonido»
const POR_NOMBRE: [RegExp, string][] = [[/\bmesa|mezclador|x32/, '3d/mesa'], [/correa/, 'figuras/correa'], [/\bcables?\b|jack|xlr/, 'figuras/cable'], [/tocadiscos|technics|giradiscos/, '3d/tocadiscos'], [/\bmicro/, '3d/microfono'], [/altavo|\bpa\b|monitor/, '3d/altavoz']];
/** El objeto de barro de un anuncio sin foto */
export const figuraDeAnuncio = (l: Pick<Listing, 'title' | 'category'>): string => { const t = norm(l.title); return `/images/${POR_NOMBRE.find(([re]) => re.test(t))?.[1] ?? FIGURA[l.category] ?? '3d/flightcase'}.webp`; };
