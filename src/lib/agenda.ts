import type { Bolo, Repertorio } from '../types/cancionero';
import { tuSemana, type Cita } from './portada';

/** Lo que tienes apuntado en el Cancionero, de lo guardado en este dispositivo */
export function leerAgenda(uid?: string | null, dias = 400): { citas: Cita[]; hay: boolean } {
    const leer = <T,>(que: string): T[] => {
        try { const v = JSON.parse(localStorage.getItem(`musikeeo-${que}-v1:${uid ?? 'invitado'}`) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
    };
    const bolos = leer<Bolo>('bolos'), repertorios = leer<Repertorio>('repertorios');
    return {
        citas: tuSemana({ bolos, repertorios, hoy: new Date(), dias }),
        hay: bolos.some(b => b.fecha) || repertorios.some(r => r.fecha && r.canciones?.length > 0),
    };
}
