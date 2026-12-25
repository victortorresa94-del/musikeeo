import { anuncioDe, type Borrador, type BorradorEquipo, type DeQuien, type Hueco } from '../../lib/colgar';
import type { Event, Listing } from '../../types';
import { ciudadCorta, diaSemana, fechaDe, horaDe, mesCorto, norm, precioBolo } from '../bolos/tablon';
import { Cartel } from '../muro/Cartel';
import { Anuncio, Nota } from '../muro/Piezas';

// Lo que se va a colgar, antes de colgarlo: el mismo papel que se verá en el muro

/** El cartel (o la nota), con lo que ya se sabe; lo que falta, a media tinta */
export function PapelBolo({ b, clase, e, faltan }: { b: Borrador; clase: 'bolo' | 'grupo'; e: Event; faltan: Hueco[] }) {
    if (clase === 'grupo') return <Nota enFicha e={{ ...e, title: e.title || 'Se busca…', ...(faltan.includes('donde') ? { location: '' } : {}) }} />;
    const f = b.dia ? fechaDe(e.date) : null, ciudad = ciudadCorta(b.donde), hora = horaDe(f);
    return (
        <Cartel a={null} e={{ ...e, title: e.title || '¿A quién buscas?' }} pie={[
            f ? { texto: `${diaSemana(f.d)} ${f.d.getDate()} ${mesCorto(f.d)}${hora ? `, ${hora}` : ''}` } : b.sinDia ? { texto: 'Fecha por fijar' } : { texto: '¿Qué día?', falta: true },
            ...(!ciudad ? [{ texto: '¿Dónde?', falta: true }] : norm(e.title).includes(norm(ciudad)) ? [] : [{ texto: ciudad }]),
            b.precio === null ? { texto: '¿Cuánto?', falta: true } : { texto: precioBolo(b.precio) },
        ]} />
    );
}

/** Lo que se vende, se alquila o se presta, ya con su etiqueta */
export function PapelEquipo({ q, de, fotos = [], cual }: { q: BorradorEquipo; de: DeQuien & { foto?: string | null }; fotos?: string[]; cual?: number }) {
    return (
        <Anuncio l={{ ...anuncioDe(q, de, fotos), id: 'boceto', title: q.cosa || '¿Qué es?' } as Listing} cual={cual}
            boceto={q.trato === 'prestamo' ? { cifra: 'Gratis', nota: 'se presta' } : { cifra: q.precio === null ? '? €' : precioBolo(q.precio), nota: q.trato === 'alquiler' && q.precio !== 0 ? { dia: 'al día', semana: 'la semana', total: 'en total' }[q.unidad] : undefined }} />
    );
}
