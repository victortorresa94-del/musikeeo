import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { haCambiado, olvida, recuerda } from '../lib/vistos';
import type { Listing } from '../types';

const de = (d: { id: string; data: () => unknown }) => ({ id: d.id, ...(d.data() as object) }) as Listing;

// El equipo que se vende, se alquila o se presta (colección «listings»)
export const anuncioService = {
    /** `null`: ya no está. Sin red, falla */
    leer: async (id: string): Promise<Listing | null> => {
        const s = await getDoc(doc(db, 'listings', id));
        return s.exists() ? recuerda('anuncio', [de(s)], l => [l.id])[0] : null;
    },
    /** Lo que tiene publicado alguien, lo último primero. Los suyos ve también los que ya no están */
    deUsuario: async (uid: string, todos = false): Promise<Listing[]> => {
        const s = await getDocs(query(collection(db, 'listings'), where('userId', '==', uid), limit(40)));
        return recuerda('anuncio', s.docs.map(de), l => [l.id]).filter(l => todos || l.available !== false).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    },
    crear: async (l: Omit<Listing, 'id' | 'priceUnit' | 'userAvatar'> & { priceUnit: Listing['priceUnit'] | null; userAvatar: string | null }): Promise<string> => {
        const r = await addDoc(collection(db, 'listings'), l);
        haCambiado();
        return r.id;
    },
    /** Lo que se cambia de uno tuyo: quién lo puso, cuándo y si sigue ahí no se tocan */
    cambiar: async (antes: Listing, ahora: Pick<Listing, 'title' | 'description' | 'category' | 'condition' | 'type' | 'price' | 'urgent' | 'images' | 'userLocation'> & { priceUnit: Listing['priceUnit'] | null }) => {
        const cambio = { ...ahora, updatedAt: new Date().toISOString() };
        await updateDoc(doc(db, 'listings', antes.id), cambio);
        recuerda('anuncio', [{ ...antes, ...cambio } as Listing], l => [l.id]);
        haCambiado();
    },
    ponerDisponible: async (id: string, available: boolean) => {
        await updateDoc(doc(db, 'listings', id), { available, updatedAt: new Date().toISOString() });
        haCambiado();
    },
    borrar: async (id: string) => {
        await deleteDoc(doc(db, 'listings', id));
        olvida('anuncio', id);
        haCambiado();
    },
};
