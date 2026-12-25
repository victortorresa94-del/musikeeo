// La página de quien pone el sonido, el estudio o el equipo (src/pages/web/Tecnicos.tsx). Todo lo que
// se pide aquí son ejemplos. Sin React.

export interface Canal { id: string; cinta: string; figura: string; medida: [number, number]; /** Cuánto mide en la balda, respecto a una persona */ alto: number; busca: string }
export const CANALES: Canal[] = [
    { id: 'tecnico', cinta: 'técnico', figura: 'tecnico', medida: [518, 840], alto: 1, busca: 'Técnico para el sábado, en Girona' },
    { id: 'estudio', cinta: 'estudio', figura: 'micro', medida: [270, 580], alto: 0.9, busca: 'Grabar cinco temas en dos días' },
    { id: 'backline', cinta: 'backline', figura: 'bateria', medida: [669, 580], alto: 0.76, busca: 'Una batería para dos noches' },
    { id: 'alquiler', cinta: 'alquiler', figura: 'altavoz', medida: [336, 640], alto: 0.92, busca: 'Dos altavoces para una plaza' },
    { id: 'tienda', cinta: 'tienda', figura: 'guitarra', medida: [299, 660], alto: 0.96, busca: 'Una correa. Para esta noche' },
];

// ─── Tu ficha, enrackada ─────────────────────────────────────────────────────
export const SERVICIOS = [
    { id: 'directo', pone: 'Directo', dice: 'directo' },
    { id: 'monitores', pone: 'Monitores', dice: 'monitores' },
    { id: 'luces', pone: 'Luces', dice: 'luces' },
    { id: 'graba', pone: 'Grabación', dice: 'grabación' },
    { id: 'backline', pone: 'Backline', dice: 'backline' },
];
/** El dial, como el de una radio antigua: las ciudades, de oeste a este */
export const DIAL = ['Sevilla', 'Málaga', 'Madrid', 'Bilbao', 'Zaragoza', 'València', 'Barcelona', 'Girona'];
export const DIAS = [['L', 'lunes'], ['M', 'martes'], ['X', 'miércoles'], ['J', 'jueves'], ['V', 'viernes'], ['S', 'sábado'], ['D', 'domingo']] as const;
export const PRECIO = { min: 60, max: 600, paso: 10 };

/** «luces, monitores y backline» */
export const junta = (x: string[]) => x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} y ${x[x.length - 1]}`;
export const loQueHace = (ids: string[]) => junta(SERVICIOS.filter(s => ids.includes(s.id)).map(s => s.dice)) || 'aún nada: enciende algo';
/** «de lunes a miércoles y sábado»: tres días seguidos o más se dicen de una vez */
export function cuandoPuede(dias: number[]): string {
    if (dias.length === 7) return 'toda la semana';
    if (!dias.length) return 'esta semana, nada';
    const rachas = [...dias].sort((a, b) => a - b).reduce<number[][]>((r, d) => {
        const u = r[r.length - 1];
        if (u && d === u[u.length - 1] + 1) u.push(d); else r.push([d]);
        return r;
    }, []);
    return junta(rachas.flatMap(r => r.length > 2 ? [`de ${DIAS[r[0]][1]} a ${DIAS[r[r.length - 1]][1]}`] : r.map(i => DIAS[i][1])));
}

// ─── Lo que no usas, que salga a tocar ───────────────────────────────────────
/** `alto`: cuánto mide respecto al más alto, en %. `dia`: lo que se pide por él, de ejemplo */
export interface Trasto { id: string; nombre: string; figura: string; medida: [number, number]; alto: number; dia: number }
export const TRASTOS: Trasto[] = [
    { id: 'altavoz', nombre: 'Altavoz', figura: 'altavoz', medida: [336, 640], alto: 100, dia: 25 },
    { id: 'mesa', nombre: 'Mesa', figura: 'mesa', medida: [515, 440], alto: 52, dia: 30 },
    { id: 'guitarra', nombre: 'Guitarra', figura: 'guitarra', medida: [299, 660], alto: 96, dia: 15 },
    { id: 'micro', nombre: 'Micro', figura: 'micro', medida: [270, 580], alto: 70, dia: 6 },
    { id: 'bateria', nombre: 'Batería', figura: 'bateria', medida: [669, 580], alto: 74, dia: 45 },
];
export const suma = (ids: string[]) => TRASTOS.filter(t => ids.includes(t.id)).reduce((n, t) => n + t.dia, 0);
