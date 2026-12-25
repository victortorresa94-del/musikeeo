// «Y el domingo, al mercado» (src/components/web/Domingo.tsx): cinco puestos con dos caras, lo que se
// vende y lo que se alquila. Son anuncios de ejemplo, y la página lo dice. Sin React.
import { conFiltros } from '../../config/faltas';
import type { Color } from './platos';

/** Un objeto en su baldosa: dónde se apoya y cuánto mide, en % de ella */
export interface Objeto { foto: string; medida: [number, number]; x: number; y: number; alto: number; giro?: number; /** No se apoya en nada: sin sombra en el suelo */ suelto?: boolean }
export interface Puesto { nombre: string; precio: string; donde: string; color: Color; destino: string; objetos: Objeto[] }
export type Modo = 'comprar' | 'alquilar';

const figura = (n: string) => `/images/figuras/${n}.webp`, objeto = (n: string) => `/images/3d/${n}.webp`;
const vende = (cat: string) => conFiltros('/market', new URLSearchParams({ cat }));
const alquila = (cat: string) => conFiltros('/market', new URLSearchParams({ modo: 'alquiler', cat }));

/** El primero es el grande */
export const PUESTOS: Record<Modo, Puesto>[] = [
    {
        comprar: { nombre: 'Batería completa', precio: '380 €', donde: 'Barcelona', color: 'cielo', destino: vende('bateria'), objetos: [{ foto: figura('bateria'), medida: [669, 580], x: 50, y: 9, alto: 83 }] },
        alquilar: {
            nombre: 'Sonido para una plaza', precio: '90 € al día', donde: 'Sitges', color: 'mantequilla', destino: alquila('altavoces'),
            objetos: [
                { foto: figura('altavoz'), medida: [336, 640], x: 24, y: 13, alto: 80 },
                { foto: figura('altavoz'), medida: [336, 640], x: 76, y: 13, alto: 80 },
                { foto: figura('mesa'), medida: [515, 440], x: 50, y: 6, alto: 47 },
            ],
        },
    },
    {
        comprar: { nombre: 'Guitarra acústica', precio: '120 €', donde: 'Girona', color: 'rosa', destino: vende('guitarra'), objetos: [{ foto: figura('guitarra'), medida: [299, 660], x: 50, y: 6, alto: 91 }] },
        alquilar: { nombre: 'Teclado con soporte', precio: '25 € al día', donde: 'Madrid', color: 'cielo', destino: alquila('teclado'), objetos: [{ foto: figura('piano'), medida: [739, 520], x: 50, y: 12, alto: 70 }] },
    },
    {
        comprar: { nombre: 'Mesa de 12 canales', precio: '150 €', donde: 'Madrid', color: 'menta', destino: vende('altavoces'), objetos: [{ foto: figura('mesa'), medida: [515, 440], x: 50, y: 14, alto: 70 }] },
        alquilar: { nombre: 'Guitarra y micro', precio: '30 € al día', donde: 'Valencia', color: 'rosa', destino: alquila('guitarra'), objetos: [{ foto: objeto('flightcase'), medida: [353, 400], x: 50, y: 8, alto: 82 }] },
    },
    {
        comprar: { nombre: 'Un micro con años', precio: '65 €', donde: 'Valencia', color: 'melocoton', destino: vende('altavoces'), objetos: [{ foto: figura('micro'), medida: [270, 580], x: 50, y: 7, alto: 88 }] },
        alquilar: { nombre: 'Un monitor', precio: '15 € al día', donde: 'Girona', color: 'menta', destino: alquila('altavoces'), objetos: [{ foto: objeto('altavoz'), medida: [281, 400], x: 50, y: 9, alto: 80 }] },
    },
    {
        comprar: { nombre: 'Plato para vinilos', precio: '210 €', donde: 'Sevilla', color: 'lavanda', destino: vende('altavoces'), objetos: [{ foto: objeto('tocadiscos'), medida: [400, 293], x: 50, y: 17, alto: 66 }] },
        alquilar: { nombre: 'Un cable, por hoy', precio: 'Prestado', donde: 'Barcelona', color: 'melocoton', destino: alquila('cables'), objetos: [{ foto: figura('cable'), medida: [455, 520], x: 50, y: 13, alto: 74, suelto: true }] },
    },
];
