// La página de quien toca (src/pages/web/Musicos.tsx): qué toca cada uno, los bolos que lo piden y la
// canción del atril. Todo es de ejemplo y la página lo dice. Sin React.
import { detectarTono, leerCancion, nombreTono, usaBemoles } from '../acordes';

export interface Bolo { dia: string; hora: string; que: string; donde: string; paga: string }
export const BOLOS: Bolo[] = [
    { dia: 'Sáb', hora: '21:30', que: 'Rumba en un bar', donde: 'Gràcia', paga: '120 €' },
    { dia: 'Vie', hora: '22:00', que: 'Cubrir una baja', donde: 'Girona', paga: '150 €' },
    { dia: 'Dom', hora: '13:00', que: 'Vermut en la plaza', donde: 'Sitges', paga: '100 €' },
    { dia: 'Sáb', hora: '19:00', que: 'Cóctel de boda', donde: 'Figueres', paga: '200 €' },
    { dia: 'Mar', hora: '19:30', que: 'Grupo busca fijo', donde: 'Sants', paga: 'a hablar' },
    { dia: 'Jue', hora: '21:00', que: 'Cena con música', donde: 'Madrid', paga: '130 €' },
    { dia: 'Sáb', hora: '23:30', que: 'Fiesta mayor', donde: 'Vic', paga: '180 €' },
    { dia: 'Vie', hora: '20:30', que: 'Boda en la playa', donde: 'València', paga: '220 €' },
];

/** `bolos`: los cuatro de BOLOS que le salen. `talla`, lo alta que va la figura (hay quien toca sentado) */
export interface Toca { quien: string; figura: string; medida: [number, number]; talla?: number; bolos: [number, number, number, number] }
export const TOCAS: Toca[] = [
    { quien: 'guitarrista', figura: 'guitarrista', medida: [515, 860], bolos: [0, 1, 3, 4] },
    { quien: 'bajista', figura: 'bajista', medida: [504, 860], bolos: [1, 6, 4, 5] },
    { quien: 'cantante', figura: 'cantante-2', medida: [491, 860], bolos: [7, 2, 5, 0] },
    { quien: 'batería', figura: 'baterista-2', medida: [700, 780], talla: 0.9, bolos: [6, 4, 1, 0] },
    { quien: 'teclista', figura: 'teclista', medida: [549, 860], bolos: [5, 3, 1, 7] },
    { quien: 'violinista', figura: 'violinista', medida: [450, 860], bolos: [7, 5, 3, 2] },
    { quien: 'saxofonista', figura: 'saxofonista', medida: [340, 860], bolos: [3, 2, 5, 6] },
    { quien: 'trompetista', figura: 'trompetista', medida: [458, 860], bolos: [6, 2, 3, 1] },
    { quien: 'DJ', figura: 'dj', medida: [525, 860], bolos: [7, 6, 5, 2] },
];

/** Escrita para la web: no es de nadie más. En la app, las letras las pone cada uno */
export const SALITRE = `[Intro]
Am  G  F  E

[Estrofa]
Am                G
Dejamos la arena dentro del coche,
F                E
las llaves colgando de la pared,
Am              G
bailas con el pelo lleno de noche,
F               E
cantando bajito lo que no sé.

[Estribillo]
F           G
Que sepa a salitre,
C           Am
que suene a verano,
F             G
que no se nos quite
E
la sal de las manos.

[Estrofa]
Am             G
Un perro dormido sobre la barca,
F               E
la radio perdida entre dos canciones,
Am             G
y el pueblo que enciende, cuando descansa,
F                 E
un puñado de luces en los balcones.`;

export const CANCION = leerCancion(SALITRE);
const TONO = detectarTono(CANCION.acordes) ?? { raiz: 9, menor: true };

/** El tono en que suena, y cómo nombrar los acordes ahí (sostenidos o bemoles, como en la app) */
export function enTono(semitonos: number) {
    const bemoles = usaBemoles(TONO, semitonos, 'auto');
    return { nombre: nombreTono(TONO, semitonos, 'americana', bemoles), opciones: { semitonos, notacion: 'original' as const, bemoles } };
}
