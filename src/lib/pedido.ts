import { FRASE_VACIA, type Frase } from './frase';

// Lo último que se pidió en el muro («un bajista para el sábado en Girona»): al abrir una ficha desde
// allí, el día ya viene rodeado y la pregunta, escrita
let pedido: Frase = FRASE_VACIA;
export const recuerdaPedido = (f: Frase) => { pedido = f; };
export const loPedido = (): Frase => pedido;
