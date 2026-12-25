import { faltaDe } from '../../config/faltas';
import { sitioDe } from '../../lib/misBolos';
import { figuraMusico } from '../../lib/oferta';
import type { Event } from '../../types';
import { cuandoCorto, fechaDe, horaDe, precioBolo } from '../bolos/tablon';
import { queBusca } from '../detalle-bolo/ficha';

/** La escena de un bolo sin foto: una boda, un bar, una plaza… */
export const escenaDe = (e: Pick<Event, 'type' | 'title' | 'tags' | 'detalles'>) => `/images/mundo/${sitioDe(e.type, e.title, ...(e.tags || []), e.detalles?.lugar)}-m.webp`;
/** La de un «se busca» es la de quien se busca: en «bajista para grupo de rumba», el bajista y no el grupo */
export const figuraSeBusca = (e: Event) => faltaDe(queBusca(e))?.objeto ?? figuraMusico([e.title, ...(e.tags || [])]);
/** «sáb 26 dic · 21:00» */
export const cuandoDe = (e: Pick<Event, 'date' | 'sinDia'>) => e.sinDia ? 'Sin fecha fija' : [cuandoCorto(e.date), horaDe(fechaDe(e.date))].filter(Boolean).join(' · ');
export const pagan = (e: Pick<Event, 'price'>) => e.price ? precioBolo(e.price) : 'A convenir';
