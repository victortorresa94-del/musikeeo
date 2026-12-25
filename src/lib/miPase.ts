// Hacerse la cuenta: qué haces, cómo te llamas y con qué entras. Aquí, qué se pregunta a cada uno, en
// qué paso se está y qué se dice cuando algo falla. Sin React ni Firebase (scripts/entrar/miPase.test.ts).
import type { PropuestaPerfil } from './leerPerfil';
import type { UserMode } from '../types';

export type Rol = 'musico' | 'tecnico' | 'sala' | 'tienda' | 'cliente';
export interface Palabra {
    /** Como se ofrece: «bajista», «un bar con música» */
    dice: string;
    /** Lo que se guarda en la ficha: por esta palabra se le encuentra */
    guarda: string;
}
export interface DatosRol {
    id: Rol;
    /** «Toco»: así se elige */
    eligo: string;
    bajada: string;
    modo: UserMode;
    figura: string;
    /** El color de detrás de la figura */
    fondo: string;
    titulo: string;
    /** Cómo se le pide el nombre, lo que hace y dónde */
    pide: [string, string, string];
    ejemplo: string;
    palabras: Palabra[];
    /** Se puede escribir otra que no esté */
    otra?: string;
}

const p = (dice: string, guarda = dice.charAt(0).toUpperCase() + dice.slice(1)): Palabra => ({ dice, guarda });

export const ROLES: DatosRol[] = [
    { id: 'musico', eligo: 'Toco', bajada: 'Solo, en una banda o pinchando', modo: 'musician', figura: 'guitarrista', fondo: 'bg-pastel-mantequilla',
      titulo: 'Preséntate', pide: ['Tu nombre o el de tu banda', 'Qué tocas', 'Tu ciudad'], ejemplo: 'Nuria Soler', otra: 'otra cosa',
      palabras: [p('cantante'), p('guitarrista'), p('bajista'), p('batería'), p('teclista'), p('percusionista'), p('violinista'), p('saxofonista'), p('trompetista'), p('DJ'), p('una banda', 'Banda')] },
    { id: 'tecnico', eligo: 'Hago sonido o luces', bajada: 'En directo o en el estudio', modo: 'provider', figura: 'tecnico', fondo: 'bg-pastel-cielo',
      titulo: 'Preséntate', pide: ['Tu nombre o el de tu empresa', 'Qué haces', 'Tu ciudad'], ejemplo: 'Marc Soler', otra: 'otra cosa',
      palabras: [p('sonido'), p('luces'), p('backline'), p('grabación'), p('alquiler de equipo', 'Alquiler de PA')] },
    { id: 'sala', eligo: 'Programo en una sala o un bar', bajada: 'Conciertos, festivales, bodas', modo: 'organizer', figura: 'sala', fondo: 'bg-pastel-lavanda',
      titulo: 'Presenta tu sitio', pide: ['Cómo se llama', 'Qué es', 'Dónde está'], ejemplo: 'La Fragua',
      palabras: [p('una sala de conciertos', 'Sala de conciertos'), p('un bar con música', 'Bar con música'), p('una promotora', 'Promotor'), p('un festival', 'Festival'), p('un sitio de bodas', 'Bodas y eventos')] },
    { id: 'tienda', eligo: 'Vendo o alquilo equipo', bajada: 'Tienda, taller o tu propio material', modo: 'provider', figura: 'guitarra', fondo: 'bg-pastel-menta',
      titulo: 'Presenta tu tienda', pide: ['Cómo se llama', 'Qué tenéis', 'Dónde está'], ejemplo: 'Guitarras Gràcia',
      palabras: [p('guitarras'), p('teclados'), p('baterías', 'Batería'), p('sonido'), p('alquiler')] },
    { id: 'cliente', eligo: 'Busco música para una fiesta', bajada: 'Una boda, tu empresa, tu local', modo: 'organizer', figura: 'novios', fondo: 'bg-pastel-rosa',
      titulo: 'Preséntate', pide: ['Tu nombre', 'Para qué buscas música', 'Tu ciudad'], ejemplo: 'Laia Ferrer',
      palabras: [p('una boda', 'Boda'), p('una fiesta', 'Fiesta privada'), p('mi empresa', 'Evento de empresa'), p('mi local')] },
];
export const rolDe = (id?: string | null) => ROLES.find(r => r.id === id);

export type DeLaWeb = Pick<PropuestaPerfil, 'bio' | 'generos' | 'ficha' | 'redes'>;
export interface Relleno {
    rol: Rol | null;
    nombre: string;
    ciudad: string;
    /** Las palabras elegidas (su `guarda`), en el orden en que se eligieron */
    que: string[];
    /** Lo que se ha aceptado de su web */
    web: DeLaWeb | null;
    /** Terminado: falta solo guardarlo en una cuenta */
    listo: boolean;
}
export const EN_BLANCO: Relleno = { rol: null, nombre: '', ciudad: '', que: [], web: null, listo: false };
export const MAX_PALABRAS = 3;

/** Son varios: «Somos Rumba Sur» */
export const esBanda = (x: Relleno) => x.rol === 'musico' && x.que.some(q => /^(banda|orquesta|grupo|coro|charanga|d[uú]o|tr[ií]o|cuarteto|quinteto)\b/i.test(q));

/** Poner o quitar una palabra. La cuarta quita la primera: siempre se puede cambiar de idea de un toque */
export function alternar(que: string[], palabra: string): string[] {
    if (que.includes(palabra)) return que.filter(x => x !== palabra);
    return [...que, palabra].slice(-MAX_PALABRAS);
}

/** Lo que falta por decir para poder guardarlo. La ciudad ayuda, pero no obliga */
export const falta = (x: Relleno): ('nombre' | 'que')[] => [...(x.nombre.trim().length < 2 ? ['nombre' as const] : []), ...(x.que.length ? [] : ['que' as const])];
export const completo = (x: Relleno) => !!rolDe(x.rol) && falta(x).length === 0;

export type Paso = 'rol' | 'datos' | 'cuenta' | 'entrar' | 'olvido' | 'listo';
/** En qué pantalla se está */
export function pasoDe(ruta: string, busca: string, x: Relleno): Paso {
    if (ruta === '/login') return 'entrar';
    if (ruta === '/forgot-password') return 'olvido';
    const pide = new URLSearchParams(busca).get('paso');
    if (ruta === '/onboarding') return x.listo && completo(x) ? 'listo' : x.rol && pide !== 'rol' ? 'datos' : 'rol';
    if (pide === 'cuenta' && completo(x)) return 'cuenta';
    return pide && pide !== 'rol' && x.rol ? 'datos' : 'rol';
}

/** Por qué se le pide entrar: lo que estaba haciendo no se ha perdido */
export function razonDe(from?: string): string {
    const r = (from ?? '').split('?')[0];
    if (r === '/market/create' || r === '/publicar') return 'Lo que has puesto está guardado. Entra y lo publicamos.';
    if (r.startsWith('/eventos/')) return 'Entra y te apuntas al bolo.';
    if (/^\/(artist|profile)\/./.test(r)) return 'Entra y se lo pides.';
    if (/^\/market\/./.test(r)) return 'Entra y se lo preguntas.';
    if (r === '/messages') return 'Entra para ver tus mensajes.';
    if (r.startsWith('/mis-bolos')) return 'Entra y tus bolos estarán en todos tus aparatos.';
    if (r.startsWith('/cancionero')) return 'Entra y tus canciones estarán en todos tus aparatos.';
    if (r === '/feed' || r.startsWith('/reels')) return 'Entra para guardar lo que te gusta.';
    if (r === '/mapa') return 'Entra para ver quién toca cerca.';
    return '';
}

/** Lo que ha pasado, dicho para quien lo lee. Vacío: no ha pasado nada (cerró la ventana de Google) */
export function errorDe(codigo?: string): string {
    switch (codigo) {
        case 'auth/popup-closed-by-user': case 'auth/cancelled-popup-request': case 'auth/user-cancelled': return '';
        case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/user-not-found': case 'auth/invalid-login-credentials': return 'Ese correo y esa contraseña no van juntos. Si te hiciste la cuenta con Google, entra con Google.';
        case 'auth/invalid-email': return 'Ese correo no está bien escrito.';
        case 'auth/email-already-in-use': return 'Ya hay una cuenta con ese correo.';
        case 'auth/weak-password': return 'La contraseña, de seis letras o más.';
        case 'auth/too-many-requests': return 'Demasiados intentos seguidos. Espera un minuto y prueba otra vez.';
        case 'auth/network-request-failed': return 'No hay conexión. Cuando vuelva, prueba otra vez.';
        case 'auth/popup-blocked': return 'El navegador no ha dejado abrir la ventana de Google. Dale permiso y prueba otra vez.';
        // Los enlaces de prueba (una rama en Vercel) no están en la lista de sitios desde los que Google deja entrar
        case 'auth/unauthorized-domain': return 'Con Google solo se entra en musikeeo.com. Aquí, con tu correo. Si nunca has puesto contraseña, pídela en «No me acuerdo de la contraseña».';
        case 'auth/user-disabled': return 'Esa cuenta está cerrada. Escríbenos a hola@musikeeo.com y lo miramos.';
        case 'auth/account-exists-with-different-credential': return 'Con ese correo ya entraste de otra manera. Prueba con tu contraseña.';
        default: return 'No ha podido ser. Prueba otra vez en un momento.';
    }
}
export const correoVale = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
