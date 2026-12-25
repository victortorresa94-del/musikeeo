import { ciudadCorta } from '../components/bolos/tablon';
import { faltaDe } from '../config/faltas';
import type { anuncioDe, Borrador } from '../lib/colgar';
import { aMuro } from '../lib/frase';
import { recuerda } from '../lib/vistos';
import type { Event, Listing } from '../types';
import { anuncioService } from './anuncioService';
import { eventService } from './eventService';

// Colgar algo en el muro, venga de la frase que se rellena o de lo que deja escrito Rodrigo. Se apunta
// como visto para que el papel, al volar, ya sepa qué pone.

export async function colgarBolo(nuevo: Omit<Event, 'id'>): Promise<string> {
    const id = await eventService.createEvent(nuevo);
    recuerda('bolo', [{ ...nuevo, id, createdAt: new Date().toISOString() }], e => [e.id]);
    return id;
}
export async function colgarEquipo(nuevo: ReturnType<typeof anuncioDe>): Promise<string> {
    const id = await anuncioService.crear(nuevo);
    recuerda('anuncio', [{ ...nuevo, id } as Listing], l => [l.id]);
    return id;
}
/** La parte del muro donde cae: lo mismo que buscaría quien puede cubrirlo */
export const dondeCae = (b: Borrador) => aMuro({ falta: faltaDe(b.falta)?.id ?? 'bolo', cuando: b.sinDia ? '' : b.dia, donde: ciudadCorta(b.donde) });
