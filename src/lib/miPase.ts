// Tu pase: lo primero que se hace en Musikeeo. Se rellena una frase («Me llamo Nuria y soy bajista en
// Girona») y sale el pase que luego cuelga el día del bolo. Aquí, qué se pregunta a cada uno, qué dice
// el pase y a dónde se va después. Sin React ni Firebase (scripts/entrar/miPase.test.ts).
import type { PropuestaPerfil } from './leerPerfil';
import type { UserMode } from '../types';

export type Rol = 'musico' | 'tecnico' | 'sala' | 'tienda' | 'cliente';
export interface Palabra {
    /** Como va en la frase: «bajista», «un bar con música» */
    dice: string;
    /** Lo que se guarda en la ficha: por esta palabra se le encuentra en el muro y en el mapa */
    guarda: string;
    /** Como va en el pase */
    pase: string;
    figura?: string;
}
export interface DatosRol {
    id: Rol;
    /** «Toco»: así se elige */
    eligo: string;
    bajada: string;
    modo: UserMode;
    /** Lo primero que le sirve */
    destino: string;
    /** Lo que pone en la banda negra del pase */
    banda: string;
    figura: string;
    /** El papel de detrás de la figura */
    fondo: string;
    /** Lo que une los huecos: el nombre, lo que hace y la ciudad */
    une: [string, string, string];
    /** Lo mismo cuando son varios */
    unen?: [string, string, string];
    ejemplo: string;
    palabras: Palabra[];
    /** Se puede escribir otra que no esté */
    otra?: string;
}

const p = (dice: string, figura?: string, guarda = dice.charAt(0).toUpperCase() + dice.slice(1), pase = guarda): Palabra => ({ dice, guarda, pase, figura });

export const ROLES: DatosRol[] = [
    { id: 'musico', eligo: 'Toco', bajada: 'Solo, en una banda o pinchando', modo: 'musician', destino: '/ruta', banda: 'Artista', figura: 'guitarrista', fondo: '#FDE7A0',
      une: ['Me llamo', 'y soy', 'en'], unen: ['Somos', 'y somos', 'en'], ejemplo: 'Nuria Soler', otra: 'otra cosa',
      palabras: [p('cantante', 'cantante'), p('guitarrista', 'guitarrista'), p('bajista', 'bajista'), p('batería', 'baterista'), p('teclista', 'teclista'), p('percusionista', 'cajon'), p('violinista', 'violinista'), p('saxofonista', 'saxofonista'), p('trompetista', 'trompetista'), p('DJ', 'dj'), p('una banda', 'banda', 'Banda')] },
    { id: 'tecnico', eligo: 'Hago sonido o luces', bajada: 'En directo o en el estudio', modo: 'provider', destino: '/ruta', banda: 'Técnica', figura: 'tecnico', fondo: '#CEE8FD',
      une: ['Me llamo', 'y hago', 'en'], ejemplo: 'Marc Soler', otra: 'otra cosa',
      palabras: [p('sonido', 'tecnico'), p('luces', 'tecnico'), p('backline', 'altavoz'), p('grabación', 'micro'), p('alquiler de equipo', 'mesa', 'Alquiler de PA', 'Alquiler')] },
    { id: 'sala', eligo: 'Programo en una sala o un bar', bajada: 'Conciertos, festivales, bodas', modo: 'organizer', destino: '/publicar', banda: 'Sala', figura: 'sala', fondo: '#FDD6C8',
      une: ['Programo en', 'que es', 'en'], ejemplo: 'La Fragua',
      palabras: [p('una sala de conciertos', 'sala', 'Sala de conciertos'), p('un bar con música', 'sala', 'Bar con música'), p('una promotora', 'sala', 'Promotor', 'Promotora'), p('un festival', 'sala', 'Festival'), p('un sitio de bodas', 'novios', 'Bodas y eventos', 'Bodas')] },
    { id: 'tienda', eligo: 'Vendo o alquilo equipo', bajada: 'Tienda, taller o tu propio material', modo: 'provider', destino: '/market/create', banda: 'Tienda', figura: 'guitarra', fondo: '#D8F1DD',
      une: ['Somos', 'y tenemos', 'en'], ejemplo: 'Guitarras Gràcia',
      palabras: [p('guitarras', 'guitarra'), p('teclados', 'piano'), p('baterías', 'bateria', 'Batería', 'Baterías'), p('sonido', 'altavoz'), p('alquiler', 'mesa')] },
    { id: 'cliente', eligo: 'Busco música para una fiesta', bajada: 'Una boda, tu empresa, tu local', modo: 'organizer', destino: '/muro/banda', banda: 'Organización', figura: 'novios', fondo: '#FDDCEC',
      une: ['Me llamo', 'y busco música para', 'en'], ejemplo: 'Laia Ferrer',
      palabras: [p('una boda', 'novios', 'Boda', 'Una boda'), p('una fiesta', 'banda', 'Fiesta privada', 'Una fiesta'), p('mi empresa', 'dj', 'Evento de empresa', 'Un evento de empresa'), p('mi local', 'sala', 'Mi local')] },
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

const palabraDe = (r: DatosRol, guarda: string): Palabra => r.palabras.find(x => x.guarda === guarda) ?? { dice: guarda, guarda, pase: guarda };
/** Son varios: «Somos Rumba Sur» */
export const esBanda = (x: Relleno) => x.rol === 'musico' && x.que.some(q => /^(banda|orquesta|grupo|coro|charanga|d[uú]o|tr[ií]o|cuarteto|quinteto)\b/i.test(q));
export const uneDe = (r: DatosRol, x: Relleno) => (esBanda(x) && r.unen) || r.une;

/** Poner o quitar una palabra. La cuarta quita la primera: siempre se puede cambiar de idea de un toque */
export function alternar(que: string[], palabra: string): string[] {
    if (que.includes(palabra)) return que.filter(x => x !== palabra);
    return [...que, palabra].slice(-MAX_PALABRAS);
}

const lista = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${/^h?i(?!e)/i.test(xs[xs.length - 1]) ? 'e' : 'y'} ${xs[xs.length - 1]}`;
const minus = (s: string) => /^(DJ|PA)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);

/** Lo que va impreso: «Bajista y cantante en Girona» */
export function enElPase(x: Relleno): { figura: string; fondo: string; banda: string; que: string } {
    const r = rolDe(x.rol) ?? ROLES[0], ps = x.que.map(q => palabraDe(r, q)), ciudad = x.ciudad.trim();
    const que = ps.length ? lista(ps.map((q, i) => i ? minus(q.pase) : q.pase)) : '';
    return { figura: ps.find(q => q.figura)?.figura ?? (ps.length && r.id === 'musico' ? 'rumbero' : r.figura), fondo: r.fondo, banda: r.banda, que: [que, ciudad && (que ? `en ${ciudad}` : ciudad)].filter(Boolean).join(' ') };
}

/** Lo que falta por decir para poder guardarlo. La ciudad ayuda, pero no obliga */
export const falta = (x: Relleno): ('nombre' | 'que')[] => [...(x.nombre.trim().length < 2 ? ['nombre' as const] : []), ...(x.que.length ? [] : ['que' as const])];
export const completo = (x: Relleno) => !!rolDe(x.rol) && falta(x).length === 0;

export type Paso = 'rol' | 'datos' | 'cuenta' | 'entrar' | 'olvido' | 'listo';
/** En qué pantalla se está: el pase cuelga en todas menos en la primera */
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
    if (r === '/market/create') return 'Lo que has puesto está guardado. Entra y lo colgamos.';
    if (r === '/publicar') return 'Tu cartel está guardado. Entra y lo colgamos.';
    if (r.startsWith('/eventos/')) return 'Entra y te apuntas al bolo.';
    if (/^\/(market|artist|profile)\/./.test(r)) return 'Entra y se lo preguntas.';
    if (r === '/messages') return 'Entra para ver tus mensajes.';
    if (r.startsWith('/ruta')) return 'Entra y tus fechas estarán en todos tus aparatos.';
    if (r.startsWith('/cancionero')) return 'Entra y tus canciones estarán en todos tus aparatos.';
    if (r === '/muro' || r.startsWith('/muro/') || r.startsWith('/reels')) return 'Entra para guardar lo que te gusta.';
    if (r === '/mapa') return 'Entra para ver quién toca cerca.';
    return '';
}

/** Lo que ha pasado, dicho para quien lo lee. Vacío: no ha pasado nada (cerró la ventana de Google) */
export function errorDe(codigo?: string): string {
    switch (codigo) {
        case 'auth/popup-closed-by-user': case 'auth/cancelled-popup-request': case 'auth/user-cancelled': return '';
        case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/user-not-found': case 'auth/invalid-login-credentials': return 'Ese correo y esa contraseña no van juntos. Míralos y prueba otra vez.';
        case 'auth/invalid-email': return 'Ese correo no está bien escrito.';
        case 'auth/email-already-in-use': return 'Ya hay una cuenta con ese correo.';
        case 'auth/weak-password': return 'La contraseña, de seis letras o más.';
        case 'auth/too-many-requests': return 'Demasiados intentos seguidos. Espera un minuto y prueba otra vez.';
        case 'auth/network-request-failed': return 'No hay conexión. Cuando vuelva, prueba otra vez.';
        case 'auth/popup-blocked': return 'El navegador no ha dejado abrir la ventana de Google. Dale permiso y prueba otra vez.';
        case 'auth/user-disabled': return 'Esa cuenta está cerrada. Escríbenos a hola@musikeeo.com y lo miramos.';
        case 'auth/account-exists-with-different-credential': return 'Con ese correo ya entraste de otra manera. Prueba con tu contraseña.';
        default: return 'No ha podido ser. Prueba otra vez en un momento.';
    }
}
export const correoVale = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
