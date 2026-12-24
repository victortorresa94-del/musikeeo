import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { create } from 'zustand';
import { useAuth } from '../context/AuthContext';
import { claveDe, interaccionService, type Contador, type Objetivo } from '../services/interaccionService';

// Los me gusta y los comentarios, una vez para toda la app: lo que se toca en el muro ya está tocado
// en la ficha, y al revés.

const SIN_CUENTA: Contador = { likes: 0, comentarios: 0 };
interface Estado { cuentas: ReadonlyMap<string, Contador>; gustan: ReadonlySet<string>; de: string | null }
const almacen = create<Estado>(() => ({ cuentas: new Map(), gustan: new Set(), de: null }));

/** Trae las de estas claves y las deja a mano. Devuelve sus cuentas */
export async function traerReacciones(uid: string | null, claves: string[]): Promise<Map<string, Contador>> {
    const [cuentas, gustan] = await Promise.all([
        interaccionService.contadores(claves).catch(() => new Map<string, Contador>()),
        uid ? interaccionService.misMeGusta(uid, claves).catch(() => new Set<string>()) : new Set<string>(),
    ]);
    const nuevas = new Set(claves);
    almacen.setState(e => ({ de: uid, cuentas: new Map([...e.cuentas, ...cuentas]), gustan: new Set([...(e.de === uid ? [...e.gustan].filter(c => !nuevas.has(c)) : []), ...gustan]) }));
    return cuentas;
}

const mueve = (clave: string, campo: keyof Contador, n: number) => almacen.setState(e => {
    const c = e.cuentas.get(clave) ?? SIN_CUENTA;
    return { cuentas: new Map(e.cuentas).set(clave, { ...c, [campo]: Math.max(0, c[campo] + n) }) };
});
const pone = (clave: string, si: boolean) => {
    almacen.setState(e => { const g = new Set(e.gustan); if (si) g.add(clave); else g.delete(clave); return { gustan: g }; });
    mueve(clave, 'likes', si ? 1 : -1);
};

export function useReacciones() {
    const { cuentas, gustan } = almacen();
    const { user } = useAuth(), uid = user?.uid;
    const navigate = useNavigate(), { pathname, search } = useLocation();
    /** Devuelve si se ha podido: sin cuenta, lleva a entrar */
    const meGusta = useCallback(async (o: Objetivo, on: boolean) => {
        if (!uid) { navigate('/login', { state: { from: pathname + search } }); return; }
        const clave = claveDe(o);
        pone(clave, on);
        try { await interaccionService.setMeGusta(o, uid, on); } catch { pone(clave, !on); toast.error('No se ha podido guardar. Prueba otra vez.'); }
    }, [uid, navigate, pathname, search]);
    return {
        meGusta, mueve,
        cuenta: useCallback((clave: string) => cuentas.get(clave) ?? SIN_CUENTA, [cuentas]),
        gusta: useCallback((clave: string) => gustan.has(clave), [gustan]),
    };
}
