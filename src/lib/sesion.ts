// «Aquí hay una sesión abierta»: una marca en el móvil para que la web (web.html) sepa al momento si
// quien llega ya usa la app. Firebase Auth tarda en contestar y no se carga en la web. No es la
// sesión ni da permiso para nada: solo decide si «/» enseña la portada o pasa a la app.
const CLAVE = 'musikeeo-sesion';

export function marcarSesion(hay: boolean) {
    try {
        if (hay) localStorage.setItem(CLAVE, '1');
        else localStorage.removeItem(CLAVE);
    } catch { /* sin almacenamiento: verá la portada */ }
}
