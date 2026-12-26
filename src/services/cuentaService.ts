import { deleteUser, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, type User as Cuenta } from 'firebase/auth';
import { collection, doc, getDocs, query, where, writeBatch, type DocumentReference, type QueryDocumentSnapshot } from 'firebase/firestore';
import { deleteObject, listAll, ref, type StorageReference } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { marcarSesion } from '../lib/sesion';
import type { Bolo, Repertorio } from '../types/cancionero';
import { borrarAvisos, misAvisos } from './avisosService';
import { interaccionService } from './interaccionService';
import { userService } from './userService';

// Todo lo que hay de una persona: para descargarlo y para borrarlo. Lo que no se pueda borrar para el
// borrado ANTES de cerrar la cuenta: nadie se queda sin entrada y con su ficha todavía publicada.

/** Lo que va a su nombre en las colecciones de todos, y con qué campo se encuentra */
const A_SU_NOMBRE = { listings: 'userId', events: 'organizerId', posts: 'authorId', artists: 'userId', providers: 'userId', organizers: 'userId', applications: 'applicantId' } as const;
/** Lo que cuelga de su cuenta y dónde está su copia en el aparato, si la tiene */
const DENTRO: Record<string, string | null> = {
    canciones: 'musikeeo-cancionero-v1', repertorios: 'musikeeo-repertorios-v1', bolos: 'musikeeo-bolos-v1', listas: 'musikeeo-listas-v1', tareas: 'musikeeo-tareas-v1', escenarios: 'musikeeo-escenarios-v1', catalogo: null, gustos: null,
};
const CARPETAS = ['users', 'artists', 'listings', 'events', 'posts'];

type Papel = { id: string; actualizadaEn?: string } & Record<string, unknown>;
const suyos = (uid: string, c: keyof typeof A_SU_NOMBRE) => getDocs(query(collection(db, c), where(A_SU_NOMBRE[c], '==', uid)));
/** Lo de una de sus carpetas. Si las reglas aún no la conocen, no puede haber nada dentro */
const loDe = async (uid: string, c: string): Promise<QueryDocumentSnapshot[]> => {
    try { return (await getDocs(collection(db, 'users', uid, c))).docs; }
    catch (e) { if ((e as { code?: string }).code === 'permission-denied') return []; throw e; }
};
function enElAparato(uid: string, clave: string | null): Papel[] {
    if (!clave) return [];
    try { const v = JSON.parse(localStorage.getItem(`${clave}:${uid}`) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

// ─── Una copia ───────────────────────────────────────────────────────────────
/** Todo lo suyo, en un fichero. Las canciones salen aunque aún no hayan subido a la cuenta. Si algo no
 *  se puede leer, el fichero lo dice: una copia a medias no se hace pasar por entera */
export async function descargarMisDatos({ uid, email }: Cuenta): Promise<void> {
    const copia: Record<string, unknown> = { fecha: new Date().toISOString(), correo: email }, sinLeer: string[] = [];
    const pon = async (que: string, lee: () => Promise<unknown>) => { try { copia[que] = await lee(); } catch (e) { console.warn('No se ha podido leer', que, e); sinLeer.push(que); } };
    await Promise.all([
        pon('cuenta', () => userService.getUserProfile(uid)),
        pon('avisos', async () => misAvisos() ?? undefined),
        ...(Object.keys(A_SU_NOMBRE) as (keyof typeof A_SU_NOMBRE)[]).map(c => pon(c, async () => (await suyos(uid, c)).docs.map(d => ({ id: d.id, ...d.data() })))),
        ...Object.entries(DENTRO).map(([c, clave]) => pon(c, async () => {
            const juntas = new Map(enElAparato(uid, clave).map(x => [x.id, x]));
            for (const d of await loDe(uid, c)) {
                const x = { id: d.id, ...d.data() } as Papel, aqui = juntas.get(d.id);
                if (!aqui || (x.actualizadaEn ?? '') >= (aqui.actualizadaEn ?? '')) juntas.set(d.id, x);
            }
            return [...juntas.values()];
        })),
    ]);
    if (sinLeer.length > Object.keys(DENTRO).length) throw new Error('Sin conexión');
    if (sinLeer.length) copia.sinLeer = sinLeer;
    // Las fechas de Firestore, en el mismo formato que las demás
    const texto = JSON.stringify(copia, function (this: Record<string, unknown>, k, v) { const x = this[k] as { toDate?: () => Date } | null; return typeof x?.toDate === 'function' ? x.toDate().toISOString() : v; }, 2);
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' })), a = document.createElement('a');
    a.href = url; a.download = `musikeeo-mis-datos-${new Date().toLocaleDateString('sv-SE')}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ─── Borrar la cuenta ────────────────────────────────────────────────────────
/** Con qué se entra: antes de borrarla hay que volver a decirlo */
export const entraCon = (c: Cuenta): 'clave' | 'google' => c.providerData.some(p => p.providerId === 'password') ? 'clave' : 'google';

async function borra(refs: DocumentReference[]) {
    for (let i = 0; i < refs.length; i += 400) {
        const tanda = writeBatch(db);
        refs.slice(i, i + 400).forEach(r => tanda.delete(r));
        await tanda.commit();
    }
}
/** Lo que ayuda pero no puede dejar a nadie sin borrar su cuenta */
const siSePuede = async (que: string, hace: () => Promise<unknown>) => { try { await hace(); } catch (e) { console.warn('Se queda sin borrar:', que, e); } };
async function vacia(carpeta: StorageReference): Promise<void> {
    const { items, prefixes } = await listAll(carpeta);
    await Promise.all([...items.map(f => deleteObject(f)), ...prefixes.map(vacia)]);
}

/** Borra la cuenta y todo lo suyo. Primero se comprueba quién es: si eso falla, no se ha tocado nada.
 *  Lo escrito en las conversaciones se queda: también es de la otra persona */
export async function borrarCuenta(cuenta: Cuenta, clave = ''): Promise<void> {
    const { uid } = cuenta;
    if (entraCon(cuenta) === 'clave') await reauthenticateWithCredential(cuenta, EmailAuthProvider.credential(cuenta.email ?? '', clave));
    else await reauthenticateWithPopup(cuenta, new GoogleAuthProvider());

    // Los enlaces del grupo no se pueden buscar: su dirección está apuntada en cada repertorio y en cada bolo
    const dentro = await Promise.all(Object.keys(DENTRO).map(async c => ({ c, docs: await loDe(uid, c) })));
    const enlaces = dentro.filter(x => x.c === 'repertorios' || x.c === 'bolos').flatMap(x => x.docs.flatMap(d => Object.values((d.data() as Repertorio | Bolo).compartido ?? {}).filter((id): id is string => typeof id === 'string')));
    await siSePuede('enlaces del grupo', () => borra([...new Set(enlaces)].map(id => doc(db, 'compartidos', id))));
    await siSePuede('me gusta y comentarios', () => interaccionService.olvidar(uid));
    await siSePuede('a lo que se apuntó', async () => borra((await suyos(uid, 'applications')).docs.map(d => d.ref)));
    await siSePuede('el mapa', () => borra([doc(db, 'mapa', uid)]));
    await siSePuede('los avisos', borrarAvisos);
    await siSePuede('fotos y vídeos', () => Promise.all(CARPETAS.map(c => vacia(ref(storage, `${c}/${uid}`)))));

    const suyo = await Promise.all((['listings', 'events', 'posts', 'artists', 'providers', 'organizers'] as const).map(c => suyos(uid, c)));
    await borra([...suyo.flatMap(s => s.docs.map(d => d.ref)), ...dentro.flatMap(x => x.docs.map(d => d.ref))]);
    await borra([doc(db, 'publicProfiles', uid), doc(db, 'users', uid)]);
    await deleteUser(cuenta);

    marcarSesion(false);
    try { for (const k of Object.keys(localStorage)) if (k.endsWith(uid) || k === 'musikeeo-cancionero-ultimo') localStorage.removeItem(k); } catch { /* sin almacenamiento */ }
}
