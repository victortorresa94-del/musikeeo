// Qué figura de barro le toca a cada persona cuando no tiene foto: siempre la misma, y no salen
// todas iguales. Sin React ni Firebase.
import { azar } from './azar';

// Las que hay de varias maneras
const FAMILIAS = { cantante: ['cantante', 'cantante-2'], guitarrista: ['guitarrista', 'guitarrista-2', 'rumbero'], bajista: ['bajista', 'bajista-2', 'bajista-3'], baterista: ['baterista', 'baterista-2'] };

const semillaDe = (id: string) => [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);
/** Cuál de `n` le toca a esta persona */
export const cualToca = (clave: string, n: number) => Math.floor(azar(semillaDe(clave))() * n);
export const laSuya = (dibujo: string, uid: string) => dibujo.replace(/\/(cantante|guitarrista|bajista|baterista)\.webp$/, (_, f: keyof typeof FAMILIAS) => `/${FAMILIAS[f][cualToca(uid, FAMILIAS[f].length)]}.webp`);
