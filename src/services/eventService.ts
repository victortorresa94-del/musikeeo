import { collection, deleteDoc, deleteField, doc, getCountFromServer, getDocs, limit, orderBy, query, updateDoc, where } from 'firebase/firestore';
import { type Event } from '../types';
import { db } from '../lib/firebase';
import { haCambiado, olvida, recuerda } from '../lib/vistos';
import { firestoreService } from './firestoreService';

const apunta = (l: Event[]) => recuerda('bolo', l, e => [e.id]);

// Hoy, escrito como la fecha de un bolo («2026-12-24»). Las fechas se guardan en texto
// («2026-12-24T21:00» o «2026-12-24»), así que comparar el texto es comparar el día
function hoyEnTexto() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Lo mismo lo piden el feed, los bolos y el buscador: se lee una vez por minuto
let proximos: { en: number; lista: Promise<Event[]> } | null = null;
const alCambiar = () => { proximos = null; haCambiado(); };

export const eventService = {
    /** Los bolos abiertos: los que no han pasado (los de hoy cuentan) y aún buscan a alguien */
    getUpcomingEvents: async (max = 80): Promise<Event[]> =>
        (await eventService.getUpcomingConCubiertos(max)).filter(e => !e.cubierto),

    /** Los que no han pasado, también los ya cubiertos, el más cercano primero. Antes se pedían
     *  20 cualesquiera: con más de 20 en la base, los próximos podían no salir */
    getUpcomingConCubiertos: async (max = 80): Promise<Event[]> => {
        if (proximos && Date.now() - proximos.en < 60_000) return proximos.lista;
        const lista = getDocs(query(collection(db, 'events'), where('date', '>=', hoyEnTexto()), orderBy('date'), limit(max)))
            .then(s => apunta(s.docs.map(d => ({ id: d.id, ...d.data() }) as Event)));
        proximos = { en: Date.now(), lista };
        // Si falla no se guarda: la próxima pantalla lo vuelve a pedir
        lista.catch(() => { proximos = null; });
        return lista;
    },

    /** Los que ya pasaron, el último primero */
    getPastEvents: async (max = 12): Promise<Event[]> => {
        const s = await getDocs(query(collection(db, 'events'), where('date', '<', hoyEnTexto()), orderBy('date', 'desc'), limit(max)));
        return apunta(s.docs.map(d => ({ id: d.id, ...d.data() }) as Event));
    },

    /** Se ha publicado o borrado un bolo: la próxima lectura, de verdad */
    olvidar: alCambiar,

    /** Ya hay músico (o se vuelve a buscar). Solo puede quien lo publicó */
    marcarCubierto: async (id: string, cubierto: boolean): Promise<void> => {
        await updateDoc(doc(db, 'events', id), { cubierto });
        alCambiar();
    },

    borrar: async (id: string): Promise<void> => {
        await deleteDoc(doc(db, 'events', id));
        olvida('bolo', id);
        alCambiar();
    },

    /** Retocarlo: lo que ya no lleva (el precio, la foto, un detalle) se quita también de la base */
    cambiar: async (antes: Event, ahora: Omit<Event, 'id'>): Promise<void> => {
        const quita = (['price', 'detalles', 'para', 'sinDia', 'falta', 'pide', 'motivo', 'papel', 'imageUrl'] as const).filter(k => k in antes && !(k in ahora));
        await updateDoc(doc(db, 'events', antes.id), { ...ahora, ...Object.fromEntries(quita.map(k => [k, deleteField()])) });
        const queda: Record<string, unknown> = { ...antes, ...ahora };
        quita.forEach(k => delete queda[k]);
        recuerda('bolo', [queda as unknown as Event], e => [e.id]);
        alCambiar();
    },

    createEvent: async (eventData: Omit<Event, 'id'>): Promise<string> => {
        try {
            const id = await firestoreService.add('events', eventData);
            alCambiar();
            return id;
        } catch (error) {
            console.error("Error creating event:", error);
            throw error;
        }
    },

    getEventById: async (id: string): Promise<Event | null> => {
        try {
            const event = await firestoreService.getById<Event>('events', id);
            return event;
        } catch (error) {
            console.error("Error fetching event:", error);
            return null;
        }
    },

    getEventsByOrganizer: async (organizerId: string): Promise<Event[]> => {
        try {
            // This assumes firestoreService has a method for where queries or we add one
            // If not, we might need raw firestore query here
            const events = await firestoreService.getWhere<Event>('events', 'organizerId', '==', organizerId);
            return apunta(events);
        } catch (error) {
            console.error("Error fetching organizer events:", error);
            return [];
        }
    },

    /** Cuántos bolos ha publicado alguien: una consulta de recuento, sin traer los documentos.
     *  Si falla, lanza: quien lo pinte no enseña el dato */
    contarBolosDe: async (organizerId: string): Promise<number> => {
        const snap = await getCountFromServer(query(collection(db, 'events'), where('organizerId', '==', organizerId)));
        return snap.data().count;
    }
};
