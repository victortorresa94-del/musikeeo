// Lo que necesita quien canta: el tono en que SUENA la canción (para dárselo antes de entrar),
// el tempo marcado a toques y la velocidad para que la hoja baje lo que dura la canción.
// Sin React: solo cuentas sobre el motor de acordes.

import { leerCancion, tonoDeLeida, nombreAcorde, nombreTono, usaBemoles, type Acorde, type CancionLeida } from './acordes';
import { octavaDeCantar } from './sonido';
import type { AjustesCancion } from '../types/cancionero';

// ---------- El tono ----------

export interface AcordeQueSuena {
    raiz: number;              // 0 = Do … 11 = Si, como suena
    intervalos: number[];      // semitonos sobre la raíz: [0, 4, 7] = mayor
    bajo: number | null;       // Re/Fa# → el Fa#
    nombre: string;            // como lo escribe esta persona (Do Re Mi o C D E)
}

export interface TonoQueSuena {
    tonica: AcordeQueSuena;                      // el acorde del tono
    primero: AcordeQueSuena;                     // el primero de la canción
    nota: { midi: number; nombre: string };      // la de arranque: la raíz del primer acorde
}

const mod12 = (n: number) => ((n % 12) + 12) % 12;

// Las notas del acorde que hay que tocar según cómo se escribe (Am7 → [0, 3, 7, 10])
export function intervalosDe(calidad: string): number[] {
    if (/^5$/.test(calidad)) return [0, 7];                  // quinta sola (power chord)
    const semi = /^(ø|m7b5|m7♭5|m7\(b5\))/.test(calidad);
    const dis = !semi && /^(dim|°|º)/.test(calidad);
    const menor = semi || /^(m(?!aj)|min|-)/.test(calidad);
    let tercera = menor || dis ? 3 : 4;
    if (/sus2/.test(calidad)) tercera = 2;
    else if (/sus/.test(calidad)) tercera = 5;
    const quinta = dis || semi ? 6 : /aug|\+|#5|♯5/.test(calidad) ? 8 : 7;
    const notas = [0, tercera, quinta];
    if (/maj7|Maj7|M7|Δ/.test(calidad)) notas.push(11);
    else if (dis && /7/.test(calidad)) notas.push(9);
    else if (semi || /7/.test(calidad)) notas.push(10);
    return notas;
}

// El tono y el primer acorde tal como SUENAN: con el cambio de tono y la cejilla que traía el
// texto. La cejilla que pone quien toca no cambia lo que suena (solo las posturas), igual que
// tonoSuena en useMusicaCancion, de donde sale «leida» (la misma lectura que se ve en la hoja).
// Los nombres siguen las mismas reglas: el del tono es exactamente tonoSuena.
export function tonoQueSuena(leida: CancionLeida, ajustes: AjustesCancion): TonoQueSuena | null {
    const tono = tonoDeLeida(leida);
    if (!tono) return null;
    // Sin acordes escritos (solo letra, con el tono en la ficha): el primero es el del tono
    const primero: Acorde = leida.acordes[0]
        ?? { raiz: tono.raiz, calidad: tono.menor ? 'm' : '', bajo: null, latina: false, mayusculas: false, bemol: false };
    const suena = (leida.meta.cejilla ?? 0) + ajustes.semitonos + (leida.meta.sonido ?? 0);
    const latino = ajustes.notacion === 'latina'
        || (ajustes.notacion === 'original' && leida.acordes.filter(a => a.latina).length > leida.acordes.length / 2);
    const sinMover = ajustes.alteraciones === 'auto' && suena === 0;
    const bemolesTono = sinMover ? leida.acordes.find(a => a.raiz === tono.raiz)?.bemol ?? false : usaBemoles(tono, suena, ajustes.alteraciones);
    const o = { semitonos: suena, notacion: ajustes.notacion, bemoles: sinMover ? null : usaBemoles(tono, suena, ajustes.alteraciones) };
    const raiz = mod12(primero.raiz + suena);
    return {
        tonica: {
            raiz: mod12(tono.raiz + suena),
            intervalos: [0, tono.menor ? 3 : 4, 7],
            bajo: null,
            nombre: nombreTono(tono, suena, latino ? 'latina' : 'americana', bemolesTono),
        },
        primero: {
            raiz,
            intervalos: intervalosDe(primero.calidad),
            bajo: primero.bajo === null ? null : mod12(primero.bajo + suena),
            nombre: nombreAcorde(primero, o),
        },
        // Para cantar, cerca del Do central
        nota: { midi: octavaDeCantar(raiz), nombre: nombreAcorde({ ...primero, calidad: '', bajo: null }, o) },
    };
}

// Todos los acordes de la canción en orden, tal como SUENAN (mismo cambio de tono que «Dame el
// tono»), para oír la progresión entera. Vacío si no hay acordes escritos
export function acordesQueSuenan(leida: CancionLeida, ajustes: AjustesCancion): AcordeQueSuena[] {
    if (!leida.acordes.length) return [];
    const tono = tonoDeLeida(leida) ?? { raiz: leida.acordes[0].raiz, menor: /^m(?!aj)/.test(leida.acordes[0].calidad) };
    const suena = (leida.meta.cejilla ?? 0) + ajustes.semitonos + (leida.meta.sonido ?? 0);
    const sinMover = ajustes.alteraciones === 'auto' && suena === 0;
    const o = { semitonos: suena, notacion: ajustes.notacion, bemoles: sinMover ? null : usaBemoles(tono, suena, ajustes.alteraciones) };
    return leida.acordes.map(a => ({
        raiz: mod12(a.raiz + suena),
        intervalos: intervalosDe(a.calidad),
        bajo: a.bajo === null ? null : mod12(a.bajo + suena),
        nombre: nombreAcorde(a, o),
    }));
}

export const TEMPO_ACORDES = 100;    // sin tempo en la ficha
export const PULSOS_POR_ACORDE = 2;  // medio compás de 4/4: se oye la rueda sin hacerse eterna

// Segundos que suena cada acorde al tocar la progresión
export const segundosPorAcorde = (bpm?: number) =>
    (PULSOS_POR_ACORDE * 60) / Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, bpm || TEMPO_ACORDES));

// Si la canción empieza en el acorde del tono (lo más normal), suena una sola vez
export const mismoAcorde = (a: AcordeQueSuena, b: AcordeQueSuena) =>
    a.raiz === b.raiz && a.bajo === b.bajo && a.intervalos.join() === b.intervalos.join();

// ---------- El tempo ----------

export const TEMPO_MIN = 40;
export const TEMPO_MAX = 240;
export const PAUSA_TOQUES = 2000;    // ms sin tocar: se empieza a contar de nuevo

// Tempo a toques: con 4 o más, la media de los intervalos de los últimos 8
export function bpmDeToques(toques: number[]): number | null {
    const ultimos = toques.slice(-8);
    if (ultimos.length < 4) return null;
    const media = (ultimos[ultimos.length - 1] - ultimos[0]) / (ultimos.length - 1);
    if (media <= 0) return null;
    return Math.round(Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, 60000 / media)));
}

// ---------- La hoja al ritmo de la canción ----------

export const INTRO = 10;             // segundos que suena antes de cantar

// Segundos en que la hoja tiene que bajar entera, o null si va a mano
export function segundosAlRitmo(duracion: number | undefined, ajustes: AjustesCancion): number | null {
    if (!ajustes.alRitmo || !duracion || duracion <= 0) return null;
    return Math.max(15, duracion - (ajustes.intro ?? INTRO));
}

// px por segundo para recorrer «recorrido» px en esos segundos
export const velocidadAlRitmo = (recorrido: number, segundos: number) =>
    Math.min(200, Math.max(1, recorrido / segundos));

// ---------- Modo auto (Tocar): la hoja baja sola al ritmo de cada canción ----------

export const PULSOS_POR_VERSO = 8;   // un verso suele durar dos compases de 4/4
export const RITMO_MIN = 0.5, RITMO_MAX = 2;

// Los versos que se cantan (las líneas de acordes sueltas solo cuentan si no hay letra)
export function versosDe(texto: string): number {
    const lineas = leerCancion(texto).lineas;
    const letra = lineas.filter(l => l.tipo === 'letra' || l.tipo === 'mixta').length;
    return letra || lineas.filter(l => l.tipo === 'acordes').length;
}

// Segundos en que la hoja baja entera en modo auto: lo que dura la canción (menos la intro) o, si
// no se sabe, lo que se tarda en cantar sus versos a su tempo (más rápido cuanto más bpm). null:
// no hay con qué calcularlo. El ajuste a mano de esa canción (ritmo: 1,2 = un 20 % más rápido) va aparte
export function segundosAuto(c: { duracion?: number; bpm?: number; ajustes: AjustesCancion }, versos: number): number | null {
    if (c.duracion && c.duracion > 0) return Math.max(15, c.duracion - (c.ajustes.intro ?? INTRO));
    if (c.bpm && c.bpm > 0 && versos > 0) return Math.max(15, (versos * PULSOS_POR_VERSO * 60) / c.bpm);
    return null;
}

export interface OpcionesAuto { versos: number }

// La velocidad del desplazamiento automático: la de los ajustes o, al ritmo de la canción (o en
// modo auto), la que baja todo lo que se puede bajar en lo que dura (menos la intro)
export function velocidadAlDesplazar(cancion: { duracion?: number; bpm?: number; ajustes: AjustesCancion }, el: HTMLElement | null, auto?: OpcionesAuto): number {
    const segundos = auto ? segundosAuto(cancion, auto.versos) : segundosAlRitmo(cancion.duracion, cancion.ajustes);
    const factor = auto ? cancion.ajustes.ritmo ?? 1 : 1;
    if (!segundos || !el) return cancion.ajustes.velocidad * factor;
    return velocidadAlRitmo(el.scrollHeight - el.clientHeight, segundos) * factor;
}

// Al ritmo de la canción y desde el principio de la hoja, se espera la intro antes de bajar
// (como el retardo de OnSong): se le da a ▶ cuando empieza a sonar y la hoja arranca cuando
// se canta. Si ya se había bajado (se para y se sigue), arranca en el momento.
// Segundos de espera (0: sin espera)
export function esperaDeIntro(cancion: { duracion?: number; bpm?: number; ajustes: AjustesCancion }, el: HTMLElement | null, auto?: OpcionesAuto): number {
    const segundos = auto ? segundosAuto(cancion, auto.versos) : segundosAlRitmo(cancion.duracion, cancion.ajustes);
    if (!el || segundos === null) return 0;
    if (el.scrollTop > el.clientHeight * 0.25) return 0;
    return Math.max(0, cancion.ajustes.intro ?? INTRO);
}

// «3:42», «3.42», «3'42», «4» (minutos) → segundos; null si no se entiende (o fuera de 0:10…30:00)
export function leerDuracion(texto: string): number | null {
    const t = texto.trim();
    const m = /^(\d{1,2})(?:\s*[:.,'’´]\s*(\d{1,2}))?$/.exec(t);
    if (!m) return null;
    const s = Number(m[1]) * 60 + (m[2] ? Number(m[2].padEnd(2, '0')) : 0);
    if (m[2] && Number(m[2].padEnd(2, '0')) >= 60) return null;
    return s >= 10 && s <= 1800 ? s : null;
}

// 222 → «3:42»
export function minutos(segundos: number): string {
    const s = Math.max(0, Math.round(segundos));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
