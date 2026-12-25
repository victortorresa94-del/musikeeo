import { sitioDe } from '../../lib/misBolos';
import type { Event } from '../../types';
import { cuandoCorto, fechaDe, horaDe, precioBolo } from '../bolos/tablon';

/** La escena de un bolo sin foto: una boda, un bar, una plaza… */
export const escenaDe = (e: Pick<Event, 'type' | 'title' | 'tags' | 'detalles'>) => `/images/mundo/${sitioDe(e.type, e.title, ...(e.tags || []), e.detalles?.lugar)}-m.webp`;
/** «sáb 26 dic · 21:00» */
export const cuandoDe = (e: Pick<Event, 'date' | 'sinDia'>) => e.sinDia ? 'Sin fecha fija' : [cuandoCorto(e.date), horaDe(fechaDe(e.date))].filter(Boolean).join(' · ');
export const pagan = (e: Pick<Event, 'price'>) => e.price ? precioBolo(e.price) : 'A convenir';
