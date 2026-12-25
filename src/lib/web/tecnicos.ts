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
