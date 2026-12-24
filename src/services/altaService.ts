import type { User as Cuenta } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { subirFotos } from '../lib/fotos';
import { rolDe, type DatosRol } from '../lib/miPase';
import type { PaseAMedias } from '../hooks/useMiPase';
import { createArtist } from './artistService';
import { createOrganizer } from './organizerService';
import { createProvider } from './providerService';
import { userService } from './userService';

// El alta: del pase que se ha rellenado a la cuenta y a la ficha que ven los demás.

const aTiempo = <T>(p: Promise<T>, ms: number): Promise<T> => Promise.race([p, new Promise<never>((_, no) => window.setTimeout(() => no(new Error('Tarda demasiado')), ms))]);

/** Lo que sale en el muro. Quien solo busca música no tiene ficha */
async function ponerFicha(uid: string, r: DatosRol, x: PaseAMedias, foto: string) {
    const nombre = x.nombre.trim(), ciudad = x.ciudad.trim();
    if (r.id === 'musico') {
        await createArtist(uid, {
            artistName: nombre, city: ciudad, profilePhoto: foto || undefined, tags: x.que.map(q => q.toLowerCase()), genres: x.web?.generos ?? [],
            ...(x.web?.bio ? { bio: x.web.bio } : {}), ...(x.web?.ficha ? { ficha: x.web.ficha } : {}), ...(x.web?.redes ? { redes: x.web.redes } : {}),
        });
        await updateDoc(doc(db, 'artists', `artist_${uid}`), { isPublic: true, updatedAt: new Date().toISOString() });
    } else if (r.id === 'tecnico' || r.id === 'tienda') {
        await createProvider(uid, {
            businessName: nombre, providerType: r.id === 'tienda' ? 'empresa' : 'freelance', services: r.id === 'tienda' ? ['Tienda', ...x.que] : x.que, coverageAreas: ciudad ? [ciudad] : [],
            ...(foto ? { photoURL: foto } : {}), ...(ciudad ? { city: ciudad } : {}),
        } as never);
    } else if (r.id === 'sala') {
        await createOrganizer(uid, { displayName: nombre, companyName: nombre });
    }
}

/** Guarda el pase en la cuenta. Sin `conFicha` («Ahora no»), entra sin salir en el muro.
 *  Si la foto no sube, el resto se guarda igual y se dice */
export async function guardarPase(cuenta: Cuenta, x: PaseAMedias, conFicha: boolean): Promise<{ sinFoto: boolean }> {
    const { uid } = cuenta, r = rolDe(x.rol);
    const nombre = (conFicha ? x.nombre.trim() : '') || cuenta.displayName || 'Usuario de Musikeeo', ciudad = conFicha ? x.ciudad.trim() : '';
    let foto = cuenta.photoURL ?? '', sinFoto = false;
    if (conFicha && x.foto) {
        try { [foto] = await aTiempo(subirFotos([x.foto], `users/${uid}/perfil_${Date.now()}`), 25_000); }
        catch (e) { console.warn('La foto no ha subido:', e); sinFoto = true; }
    }
    await userService.createUserProfile(uid, { email: cuenta.email || '', displayName: nombre, photoURL: foto });
    await userService.activateMode(uid, r?.modo ?? 'musician', true);
    await userService.updateProfile(uid, {
        displayName: nombre, ...(foto ? { photoURL: foto } : {}), ...(ciudad ? { location: ciudad } : {}),
        ...(conFicha && x.que.length ? { skills: x.que } : {}), onboardingCompleted: true,
    });
    if (conFicha && r) {
        try { await ponerFicha(uid, r, x, foto); }
        catch (e) { console.warn('La ficha pública queda pendiente:', e); }
    }
    return { sinFoto };
}
