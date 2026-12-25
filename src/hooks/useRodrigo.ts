import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ciudadesDe } from '../lib/oferta';
import { conPapel, fraseDe, sinEl, tituloDe, type Turno } from '../lib/rodrigo';
import { loQueHay, preguntarle, SinRespuesta, traer } from '../services/rodrigoService';

// La conversación con Rodrigo. Vive fuera de la pantalla: se puede ir a ver una ficha, o entrar en la
// cuenta para colgar lo que ha dejado escrito, y al volver sigue ahí (mientras dure la pestaña).
interface Conversacion { turnos: Turno[]; pensando: boolean; texto: string; /** Con qué cuenta se habló: al cambiar de cuenta, se empieza de cero */ de: string | null }
const VACIA: Conversacion = { turnos: [], pensando: false, texto: '', de: null };

export const useRodrigo = create<Conversacion>()(persist((): Conversacion => VACIA, {
    name: 'musikeeo-rodrigo',
    storage: createJSONStorage(() => sessionStorage),
    partialize: x => ({ ...x, pensando: false }),
}));
const pon = useRodrigo.setState, id = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const escribirle = (texto: string) => pon({ texto });
let vez = 0;
export const empezarDeNuevo = () => { vez++; pon({ ...VACIA, de: useRodrigo.getState().de }); };
export const cambiarTurno = (cual: string, cambio: Partial<Turno>) => pon(s => ({ turnos: s.turnos.map(t => t.id === cual ? { ...t, ...cambio } : t) }));
/** Quien entra en su cuenta sigue con lo que hablaba; si entra otra persona, no lo ve */
export function esDe(uid: string | null) {
    const { de } = useRodrigo.getState();
    if (de && de !== uid) { vez++; pon({ ...VACIA, de: uid }); } else if (de !== uid) pon({ de: uid });
}

async function contesta(hoy: Date) {
    const esta = ++vez, { turnos } = useRodrigo.getState(), mios = turnos.filter(t => t.mio).map(t => t.texto), dicho = mios[mios.length - 1];
    pon({ pensando: true });
    // Lo que hay colgado se va leyendo a la vez: hace falta para entender los sitios y por si él no contesta
    const hay = loQueHay(), respuesta = preguntarle(dicho, turnos.slice(0, turnos.map(t => t.mio).lastIndexOf(true)), hoy).catch((e: SinRespuesta) => e);
    const [datos, r] = await Promise.all([hay, respuesta]);
    const frase = fraseDe(mios.slice(-6), hoy, ciudadesDe(datos)), sin = r instanceof SinRespuesta;
    const dice = sin ? { ...sinEl(frase, datos, hoy, r.muchas), solo: true } : { ...r, ...(r.preparado ? { preparado: conPapel(r.preparado, turnos) } : {}) }, hallazgos = await traer(dice.hallazgos ?? [], hoy);
    // Se ha empezado de nuevo (o se ha entrado con otra cuenta) mientras contestaba
    if (esta !== vez) return;
    const texto = dice.texto || (hallazgos.length ? 'Mira esto.' : dice.hallazgos?.length ? 'Lo que tenía en mente ya no está colgado. ¿Miro otra cosa?' : r instanceof SinRespuesta || !r.preparado ? '¿Me lo cuentas con otras palabras?' : 'Te lo he dejado escrito.');
    pon(s => ({ pensando: false, turnos: [...s.turnos, { ...dice, id: id(), mio: false, texto, hallazgos, frase, titulo: tituloDe(dicho, frase, hoy) }] }));
}
export function decirle(texto: string, hoy: Date) {
    const t = texto.trim().slice(0, 1000);
    if (!t || useRodrigo.getState().pensando) return;
    pon(s => ({ texto: '', turnos: [...s.turnos, { id: id(), mio: true, texto: t }] }));
    void contesta(hoy);
}
/** Otra vez lo último: no llegó a contestar */
export function otraVez(hoy: Date) {
    pon(s => ({ turnos: s.turnos.slice(0, s.turnos.map(t => t.mio).lastIndexOf(true) + 1) }));
    void contesta(hoy);
}
