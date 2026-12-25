// La página de quien programa (src/pages/web/Salas.tsx): el calendario de la pared del bar, la pizarra
// de la puerta y lo que hay encima del escenario. Todo lo de aquí son ejemplos. Sin React.
import { mesesDesde, type Mes } from '../miCalendario';
import type { ColorPapel } from '../carteles';
import { enlaceColgar } from './cartel';

export interface CartelDia { que: string; hora: string; figura: string; papel: Exclude<ColorPapel, 'amarillo'> }
/** El amarillo no lo lleva ninguno: es del que falta */
const NOCHES: CartelDia[] = [
    { que: 'Rumba', hora: '22:00', figura: 'rumbero', papel: 'coral' },
    { que: 'DJ', hora: '23:00', figura: 'dj', papel: 'azul' },
    { que: 'Jazz', hora: '21:00', figura: 'saxofonista', papel: 'crema' },
    { que: 'Flamenco', hora: '22:00', figura: 'cajon', papel: 'rosa' },
    { que: 'Soul', hora: '22:00', figura: 'cantante-2', papel: 'verde' },
    { que: 'Rock', hora: '22:30', figura: 'guitarrista-2', papel: 'coral' },
    { que: 'Boleros', hora: '21:30', figura: 'violinista', papel: 'azul' },
    { que: 'Versiones', hora: '22:00', figura: 'guitarrista', papel: 'rosa' },
    { que: 'Salsa', hora: '23:00', figura: 'trompetista', papel: 'verde' },
];
const VERMUT: CartelDia = { que: 'Vermut', hora: '13:00', figura: 'cantante', papel: 'crema' };

const [VIERNES, SABADO, DOMINGO] = [4, 5, 6];
export interface Hueco { fecha: string; n: number; columna: number }
export interface MesDeSala { mes: Mes; carteles: ReadonlyMap<string, CartelDia>; /** El viernes que está sin cubrir */ falta: string }

/** El mes «2027-02» con todo puesto, menos un viernes */
export function mesDeSala(clave: string): MesDeSala {
    const [a, m] = clave.split('-').map(Number), mes = mesesDesde(new Date(a, m - 1, 1, 12), 1)[0];
    const dias = mes.dias.map((d, i) => ({ fecha: d.fecha, columna: (mes.empieza + i) % 7 }));
    const viernes = dias.filter(d => d.columna === VIERNES), falta = viernes[Math.min(2, viernes.length - 2)].fecha;
    const carteles = new Map<string, CartelDia>();
    let k = m, d = 0;                                    // cada mes empieza por otro, para que al pasar la hoja no salga el mismo
    for (const { fecha, columna } of dias) {
        if (fecha === falta) continue;
        if (columna === VIERNES || columna === SABADO) carteles.set(fecha, NOCHES[k++ % NOCHES.length]);
        else if (columna === DOMINGO && d++ % 2 === 0) carteles.set(fecha, VERMUT);
    }
    return { mes, carteles, falta };
}

export const claveDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
/** El mes que se programa ahora: el que viene */
export const mesQueViene = (hoy: Date) => sumaMeses(claveDe(hoy), 1);
export function sumaMeses(clave: string, n: number): string {
    const [a, m] = clave.split('-').map(Number);
    return claveDe(new Date(a, m - 1 + n, 1, 12));
}
/** El del HTML escrito: cuatro semanas justas. Al abrir la página se pone el de verdad */
export const MES_ESCRITO = '2027-02';

/** «viernes 22» y «viernes 22 de enero» */
export const seDice = (fecha: string, conMes = false) => {
    const d = new Date(`${fecha}T12:00:00`);
    return `${d.toLocaleDateString('es-ES', { weekday: 'long' })} ${d.getDate()}${conMes ? ` de ${d.toLocaleDateString('es-ES', { month: 'long' })}` : ''}`;
};
export const colgarDia = (fecha?: string) => enlaceColgar({ falta: 'banda', pide: 'un grupo', motivo: 'mi bar', dia: fecha });

export interface SeApunta { id: string; nombre: string; linea: string; precio: string; figura: string; medida: [number, number]; dice: string; pizarra: string; fallo: string }
export const SE_APUNTAN: SeApunta[] = [
    { id: 'candela', nombre: 'Candela y Teo', linea: 'voz y guitarra', precio: '250 €', figura: 'cantante', medida: [414, 860], dice: 'Hora y media de rumba y bossa. El equipo lo llevamos nosotros.', pizarra: 'rumba y bossa', fallo: 'Candela está sin voz. Lo sentimos mucho.' },
    { id: 'omar', nombre: 'El trío de Omar', linea: 'jazz', precio: '320 €', figura: 'saxofonista', medida: [340, 860], dice: 'Tocamos bajito al principio, que la gente pueda cenar.', pizarra: 'jazz para cenar', fallo: 'Se nos ha quedado la furgoneta tirada.' },
    { id: 'fondo', nombre: 'Los del Fondo', linea: 'versiones', precio: '400 €', figura: 'guitarrista-2', medida: [492, 860], dice: 'Somos cuatro. Con dos enchufes y un rincón nos apañamos.', pizarra: 'versiones de siempre', fallo: 'Al batería le han cambiado el turno. No llegamos.' },
];

export interface Letrero { texto: string; destino: string; /** Lo que señala en el dibujo del bar, y dónde va la cinta, en % del dibujo */ a: [number, number]; en: [number, number]; giro: number }
export const LETREROS: Letrero[] = [
    { texto: 'Unos altavoces', destino: '/muro/altavoces', a: [30.5, 55], en: [-9, 47], giro: -3 },
    { texto: 'Una batería', destino: '/muro/bateria', a: [47.5, 47], en: [28, -9], giro: 2 },
    { texto: 'Un técnico', destino: '/muro/tecnico', a: [89, 64], en: [87, 17], giro: -2 },
    { texto: 'Tu sala, a la vista', destino: '/muro/sala', a: [76, 80], en: [66, 101], giro: 2.4 },
];
/** Quien sube al escenario al encenderse la luz: dónde pisa y cuánto mide, en % */
export const EN_EL_BAR: { figura: string; medida: [number, number]; x: number; suelo: number; alto: number }[] = [
    { figura: 'guitarrista', medida: [515, 860], x: 35, suelo: 63.6, alto: 25 },
    { figura: 'cantante-2', medida: [491, 860], x: 43.6, suelo: 64.4, alto: 25.5 },
    { figura: 'bajista-3', medida: [499, 860], x: 58.6, suelo: 63.8, alto: 25 },
    { figura: 'tecnico', medida: [518, 840], x: 88.6, suelo: 88, alto: 31 },
];
