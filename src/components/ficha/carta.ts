import { enChico } from '../../lib/ligera';
import { norm } from '../bolos/tablon';

// El objeto de cada cosa de la carta, por lo que dice su nombre
const POR_NOMBRE: [RegExp, string][] = [
    [/\bluces|ilumina/, '3d/escenario'], [/sonido|\bpa\b|altavo|equipo|backline|monitor/, '3d/altavoz'], [/\bmesa\b|mezcla|master|graba|estudio/, '3d/mesa'], [/\bdj\b|pincha|sesion|fiesta/, '3d/tocadiscos'],
    [/ceremonia|iglesia|cuarteto|cuerda|violin/, '3d/violinista'], [/boda|banquete/, '3d/boda'], [/acustic|duo|guitarra|trio|coctel|aperitivo|vermut/, '3d/guitarra'], [/solo|voz|cantante|solista/, '3d/cantante'], [/completo|banda|grupo|concierto|directo|formacion/, '3d/banda'],
];
export const objetoDePlato = (nombre: string, si = '/images/3d/bolos.webp') => { const n = norm(nombre), va = POR_NOMBRE.find(([re]) => re.test(n))?.[1]; return enChico(va ? `/images/${va}.webp` : si); };
export const FONDOS_CARTA = ['bg-pastel-mantequilla', 'bg-pastel-cielo', 'bg-pastel-rosa', 'bg-pastel-menta', 'bg-pastel-lavanda', 'bg-pastel-melocoton'];
