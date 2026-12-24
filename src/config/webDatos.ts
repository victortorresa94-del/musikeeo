import { DOMINIO, PAGINAS_WEB } from './web';

// Las preguntas de cada página de la web y lo que se le cuenta a Google (datos estructurados).
// Solo lo que hoy es verdad: si algo cambia en la app, se cambia aquí.

export interface Pregunta { p: string; r: string }

const CUESTA: Pregunta = { p: '¿Cuánto cuesta?', r: 'Nada. Buscar, escribir, colgar un bolo, tener tu ficha y usar el cancionero es gratis, y no nos quedamos con ninguna parte de lo que se pague.' };
const PAGO: Pregunta = { p: '¿Cómo se paga al músico?', r: 'Directamente entre vosotros, como siempre: transferencia, efectivo o lo que acordéis, con su factura si toca. Musikeeo pone en contacto; no cobra ni guarda dinero de nadie.' };
const CUENTA: Pregunta = { p: '¿Hace falta cuenta para mirar?', r: 'No. Se puede mirar todo sin cuenta: artistas, bolos, equipo y vídeos. La cuenta solo hace falta para escribir a alguien o colgar algo.' };

export const PREGUNTAS: Record<string, Pregunta[]> = {
    '/': [
        { p: '¿Qué se puede pedir?', r: 'Lo que el directo necesita: una banda, un DJ, un músico para tu grupo, un bolo donde tocar, una sala, un técnico, un estudio o equipo de segunda mano y de alquiler. Y si lo que te falta es una correa para esta noche, también.' },
        CUESTA,
        CUENTA,
        PAGO,
        { p: '¿Es solo para profesionales?', r: 'No. Caben la orquesta que toca cada sábado y quien se estrena en el bar de abajo. Cada ficha cuenta quién es, qué toca y qué pide.' },
        { p: '¿Funciona en mi ciudad?', r: 'Se puede colgar algo desde cualquier ciudad de España. Empezamos en Barcelona, así que hoy es donde más hay: si en la tuya faltas tú, falta uno.' },
    ],
    '/contratar': [
        { p: '¿Puedo escucharlos antes de escribir?', r: 'Sí. Cada ficha lleva sus vídeos y su música, los estilos que toca, de dónde es y, si lo ha puesto, desde qué precio trabaja.' },
        { p: 'No sé qué necesito. ¿Me ayudáis?', r: 'Cuelga la fecha y cuenta qué celebras: quien pueda ir te escribe con su propuesta. O pregúntale a Rodrigo, el asistente de la app, y te enseña opciones.' },
        PAGO,
        { p: '¿Quién lleva el sonido?', r: 'Pregúntaselo al músico: muchos van con su equipo. Si no, en Musikeeo hay técnicos con equipo y altavoces de alquiler.' },
        { p: '¿Y si se cae a última hora?', r: 'Vuelve a colgar la fecha y escribe a los que ya te gustaron. En el muro, lo de estos días sale lo primero.' },
        CUESTA,
    ],
    '/musicos': [
        { p: '¿Os quedáis comisión de mis bolos?', r: 'No. El caché es entero tuyo y lo cobras tú, directamente de quien te contrata.' },
        { p: '¿Cómo me encuentran?', r: 'Con tu ficha: vídeos, música, estilos, ciudad y precio. Sale en el muro cuando alguien busca lo que tocas, y la puedes mandar por WhatsApp como si fuera tu web.' },
        { p: 'Nos falta alguien para el sábado. ¿Y ahora?', r: 'Cuelgas «Me falta un bajista para el sábado en Girona» y quien pueda se apunta. O abres la fecha, tocas el hueco que falta en el escenario y preguntas a varios a la vez.' },
        { p: '¿El cancionero funciona sin cobertura?', r: 'Sí. Las canciones se guardan en tu móvil: letra, acordes, tono y repertorios se abren igual en un sótano sin rayitas.' },
        { p: '¿De dónde salen las letras y los acordes?', r: 'Los pones tú: pegas la canción de donde la tengas y Musikeeo la limpia y la ordena. Son privadas, solo las ves tú y con quien compartas el repertorio.' },
        { p: '¿Puedo usar el cancionero sin cuenta?', r: 'Sí. Sin cuenta se guarda en ese móvil. Con cuenta, además, lo tienes en todos.' },
        { p: 'Toco en dos grupos. ¿Cómo lo llevo?', r: 'Cada canción lleva sus grupos, y cada repertorio y cada bolo van aparte. Le mandas el enlace a los músicos y lo ven sin instalar nada.' },
    ],
    '/salas': [
        { p: '¿Tengo que buscar yo a los grupos?', r: 'Como prefieras. Puedes escribir a los que te gusten o colgar la fecha y esperar a que se apunten los que pueden ir.' },
        { p: '¿Qué veo de cada grupo que se apunta?', r: 'Su ficha con vídeos y música, y el mensaje que te escribe. Aceptas, contestas o descartas desde el mismo sitio.' },
        { p: '¿Puedo poner el presupuesto?', r: 'Sí, y ayuda: con el caché a la vista se apunta quien de verdad encaja. También puedes dejarlo en «a hablar».' },
        { p: '¿Y si ya tengo grupo?', r: 'Marca el bolo como cubierto con un toque y deja de recibir mensajes.' },
        PAGO,
        CUESTA,
    ],
    '/tecnicos': [
        { p: 'Soy técnico, no músico. ¿Qué hago aquí?', r: 'Tener tu ficha de servicios: sonido, luces o backline, tu zona y tu equipo. Sales cuando alguien busca un técnico, y en el muro hay bolos que piden uno.' },
        { p: '¿Puedo alquilar mi equipo cuando no lo uso?', r: 'Sí. Publicas un anuncio con fotos, el precio por día o por semana y tu ciudad. Tú decides a quién se lo dejas y en qué condiciones.' },
        { p: 'Tengo una tienda. ¿Me sirve?', r: 'Sí. Publicas instrumentos nuevos, usados o de alquiler y quien los ve te escribe directo por el chat.' },
        { p: '¿Hacéis el envío o el cobro?', r: 'No. Musikeeo pone en contacto: el pago, la entrega y la garantía las acordáis entre vosotros.' },
        CUESTA,
    ],
};

/** Todas, por grupos y sin repetir: la página de preguntas */
export const GRUPOS_PREGUNTAS: { titulo: string; ruta: string; preguntas: Pregunta[] }[] = (() => {
    const vistas = new Set<string>();
    return [['Para todos', '/'], ['Si contratas', '/contratar'], ['Si tocas', '/musicos'], ['Si tienes una sala', '/salas'], ['Si pones el sonido o el equipo', '/tecnicos']]
        .map(([titulo, ruta]) => ({
            titulo, ruta,
            preguntas: PREGUNTAS[ruta].filter(q => !vistas.has(q.p) && !!vistas.add(q.p)),
        }));
})();

type Dato = Record<string, unknown>;

const paginaDePreguntas = (preguntas: Pregunta[]): Dato => ({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: preguntas.map(({ p, r }) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })),
});

export function datosDe(ruta: string): Dato[] {
    const pagina = PAGINAS_WEB.find(p => p.ruta === ruta);
    if (!pagina) return [];
    const salida: Dato[] = [];
    if (ruta === '/') {
        salida.push(
            { '@context': 'https://schema.org', '@type': 'Organization', name: 'Musikeeo', url: `${DOMINIO}/`, logo: `${DOMINIO}/logo-musikeeo.png`, email: 'hola@musikeeo.com', sameAs: ['https://instagram.com/musikeeo'] },
            { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Musikeeo', url: `${DOMINIO}/`, inLanguage: 'es',
                potentialAction: { '@type': 'SearchAction', target: `${DOMINIO}/muro?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
            { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Musikeeo', url: `${DOMINIO}/`, applicationCategory: 'MusicApplication', operatingSystem: 'Web, iOS, Android',
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, description: pagina.descripcion },
        );
    } else {
        salida.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Musikeeo', item: `${DOMINIO}/` },
            { '@type': 'ListItem', position: 2, name: pagina.menu || pagina.titulo.split(/[|:]/)[0].trim(), item: `${DOMINIO}${ruta}` },
        ] });
    }
    if (ruta === '/preguntas') salida.push(paginaDePreguntas(GRUPOS_PREGUNTAS.flatMap(g => g.preguntas)));
    else if (PREGUNTAS[ruta]) salida.push(paginaDePreguntas(PREGUNTAS[ruta]));
    return salida;
}
