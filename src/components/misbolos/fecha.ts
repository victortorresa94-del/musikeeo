import { fraseFalta, queFalta } from '../../lib/escenario';
import type { Fecha } from '../../lib/misBolos';
import type { TipoParada } from '../../lib/mundo/paradas';
import type { Puesto } from '../../types/cancionero';
import { norm } from '../bolos/tablon';

/** El color de cada sitio, el mismo en la lista y en su página */
export const FONDO: Record<TipoParada, string> = {
    boda: 'bg-pastel-rosa', bar: 'bg-pastel-mantequilla', plaza: 'bg-pastel-menta', local: 'bg-pastel-cielo', estudio: 'bg-pastel-lavanda', tienda: 'bg-pastel-melocoton', libre: 'bg-fill-strong',
};

/** Dónde es, sin repetir lo que ya dice el título: «Masía Can Ribes, Sitges» */
export function dondeEs(f: Fecha): string {
    const titulo = norm(f.titulo);
    return f.lugar.split(',').map(t => t.trim()).filter((t, i, xs) => t && !titulo.includes(norm(t)) && xs.indexOf(t) === i).slice(0, 2).join(', ');
}

/** Lo que hay que saber de un vistazo: quién falta, si te han contestado o cuántos se han apuntado. Si
 *  está todo en su sitio no se dice nada */
export function estadoDe(f: Fecha, puestos: Puesto[], apuntados: number): { dice: string; fondo: string } | null {
    if (f.clase === 'apuntado') return f.estado === 'accepted' ? { dice: 'Estás dentro', fondo: 'bg-pastel-menta' } : { dice: 'Sin contestar', fondo: 'bg-fill-strong' };
    if (f.clase === 'publicado') return f.evento?.cubierto ? { dice: 'Cubierto', fondo: 'bg-pastel-menta' }
        : f.pasada ? null : apuntados ? { dice: apuntados === 1 ? 'Se ha apuntado uno' : `Se han apuntado ${apuntados}`, fondo: 'bg-pastel-mantequilla' } : { dice: 'Publicado', fondo: 'bg-fill-strong' };
    return !f.pasada && queFalta(puestos).length ? { dice: fraseFalta(puestos), fondo: 'bg-pastel-melocoton' } : null;
}
