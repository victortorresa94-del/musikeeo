import { collection, deleteField, doc, getDocs, limit, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { artistaNuevo, proveedorNuevo, type Cara } from '../lib/miFicha';
import { haCambiado } from '../lib/vistos';
import type { Artist, User } from '../types';
import { generateSlug } from './artistService';
import type { ProviderConFoto } from './explorarService';
import { userService, type PublicUserProfile } from './userService';

// Leer y guardar la ficha propia. A diferencia de artistService, si algo falla lo dice: aquí no vale
// enseñar una ficha de mentira ni dar por guardado lo que no lo está.

/** Los documentos de los que sale una ficha (lib/persona) */
export interface Papeles { artista: Artist | null; proveedor: ProviderConFoto | null; perfil: PublicUserProfile | null }
export type Parche = Partial<Artist> & Partial<ProviderConFoto> & Partial<User>;
const DONDE = { musico: 'artists', tecnico: 'providers' } as const;

const aTiempo = <T>(p: Promise<T>, ms: number): Promise<T> => Promise.race([p, new Promise<never>((_, no) => window.setTimeout(() => no(new Error('Tarda demasiado')), ms))]);

export async function leerMiFicha(uid: string, cara: Cara): Promise<Papeles> {
    const perfil = userService.getPublicProfile(uid);
    if (cara === 'sala') return { artista: null, proveedor: null, perfil: await aTiempo(perfil, 9000) };
    const s = await aTiempo(getDocs(query(collection(db, DONDE[cara]), where('userId', '==', uid), limit(1))), 9000);
    // Sin cobertura, «vacío» no es «no tienes ficha»: crearla ahora pisaría la de verdad
    if (s.empty && s.metadata.fromCache) throw new Error('Sin conexión');
    const d = s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() };
    return { artista: cara === 'musico' ? d as Artist | null : null, proveedor: cara === 'tecnico' ? d as ProviderConFoto | null : null, perfil: await perfil.catch(() => null) };
}

/** Firestore no admite `undefined`: dentro de lo que se guarda, la clave se quita */
const limpio = (v: unknown): unknown => Array.isArray(v) ? v.map(limpio)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, limpio(x)])) : v;

/** Guarda solo lo que ha cambiado. `papeles` es la ficha como queda, por si hay que crearla */
export async function guardarMiFicha(uid: string, cara: Cara, existe: boolean, papeles: Papeles, parche: Parche): Promise<void> {
    if (cara === 'sala') await userService.updateProfile(uid, limpio(parche) as Partial<User>);
    else if (existe) {
        const id = (cara === 'musico' ? papeles.artista : papeles.proveedor)!.id;
        const cambio = Object.fromEntries(Object.entries(parche).map(([k, v]) => [k, v === undefined ? deleteField() : limpio(v)]));
        await updateDoc(doc(db, DONDE[cara], id), cara === 'musico' ? { ...cambio, updatedAt: new Date().toISOString() } : cambio);
    } else {
        const nueva = cara === 'musico' ? { ...artistaNuevo(uid, papeles.artista ?? {}), slug: papeles.artista?.slug || generateSlug(papeles.artista?.artistName || 'artista') } : proveedorNuevo(uid, papeles.proveedor ?? {});
        await setDoc(doc(db, DONDE[cara], nueva.id), limpio(nueva) as Record<string, unknown>);
    }
    haCambiado();
}
