// Lo que sabe un bolo, ordenado para su página: los cuatro datos de arriba (día, hora, sitio y
// caché) y las secciones con filas de abajo. Solo sale lo que hay: una fila sin dato no se crea,
// y una sección sin filas tampoco.
import type { Event } from '../../types';
import { FALTAS, faltaDe } from '../../config/faltas';
import { oficioDe, PAPELES, papelDe } from '../../lib/escenario';
import { dia, diaLargo, diasHasta } from '../../lib/portada';
import { PALABRAS_CATEGORIA, ciudadCorta, diaSemana, esUrgente, fechaDe, horaDe, mesCorto, norm, palabras, precioBolo, raiz } from '../bolos/tablon';
import {
    DESPLAZAMIENTO_BOLO, ESPACIO_BOLO, ETIQUETA_NEGOCIABLE, SONIDO_BOLO, TODAS_NECESIDADES, limpiaDetalles, miles,
} from '../../pages/events/publish/opciones';

// El sonido lo pone el organizador si lo dicen las etiquetas o la descripción (los bolos sin `detalles`)
const SONIDO = /sonido (esta |va |ya )?incluid|incluye (el )?(equipo de )?sonido|equipo de sonido incluid|tenemos (el |nuestro )?equipo|\b(pa|backline) incluid/;

// Las etiquetas que dicen a quién se busca (no son estilos): las teselas de Publicar y sus parecidas
const QUIEN = ['banda', 'cantante', 'cantautor', 'dj', 'tecnico', 'solista', 'mariachi', 'orquesta', 'trio', 'cuarteto', 'violin', 'musico', 'grupo'];
const OFICIOS = new Set(PAPELES.flatMap(oficioDe));
const esQuien = (t: string) =>
    TODAS_NECESIDADES.some(n => norm(n) === norm(t)) || palabras(t).some(w => OFICIOS.has(w) || QUIEN.some(q => w.startsWith(q)));

// El tipo solo se enseña cuando dice algo («Bolo» en la ficha de un bolo, no)
const TIPO: Record<string, string> = {
    jam: 'Jam session',
    session: 'Sesión',
    festival: 'Festival',
    'boda / social': 'Boda o evento social',
    'evento privado': 'Evento privado',
    'residencia / bar': 'Residencia en bar',
};

export interface Fila { etiqueta: string; valor: string }
export interface Dato { id: 'dia' | 'hora' | 'sitio' | 'cache'; que: string; valor: string; nota?: string }
export interface Seccion { id: 'buscan' | 'logistica' | 'dinero'; titulo: string; filas: Fila[]; parrafo?: string }
export interface Sitio { principal: string; lineas: string[]; mapa: string }

export interface Ficha {
    datos: Dato[];
    secciones: Seccion[];
    sitio: Sitio | null;
    plazo: Plazo | null;
    urgente: boolean;
}

export interface Plazo { cerrado: boolean; texto: string }

/** «Cierra en 4 días», «Cierra mañana», «Cierra hoy» o «Plazo cerrado». `cierra` es el último día */
export function plazoDe(cierra?: string): Plazo | null {
    if (!cierra || !/^\d{4}-\d{2}-\d{2}$/.test(cierra)) return null;
    const [a, m, d] = cierra.split('-').map(Number);
    const hoy = new Date();
    // En días de calendario, a mediodía: el cambio de hora no descuadra la cuenta
    const dias = Math.round((new Date(a, m - 1, d, 12).getTime() - new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 12).getTime()) / 86_400_000);
    if (dias < 0) return { cerrado: true, texto: 'Plazo cerrado' };
    if (dias === 0) return { cerrado: false, texto: 'Cierra hoy' };
    if (dias === 1) return { cerrado: false, texto: 'Cierra mañana' };
    return { cerrado: false, texto: `Cierra en ${dias} días` };
}

const conMayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fila = (etiqueta: string, valor?: string): Fila[] => (valor ? [{ etiqueta, valor }] : []);

/** «Hoy», «Mañana», «En 5 días», «En 3 semanas», «En 2 meses» o «Ya pasó» */
export function faltan(hoy: Date, fecha: string): string {
    const n = diasHasta(hoy, fecha);
    if (n < 0) return 'Ya pasó';
    if (n < 2) return n === 0 ? 'Hoy' : 'Mañana';
    if (n < 14) return `En ${n} días`;
    if (n < 60) return `En ${Math.round(n / 7)} semanas`;
    return `En ${Math.round(n / 30)} meses`;
}

export function fichaDe(e: Event, hoy = new Date()): Ficha {
    const d = limpiaDetalles(e.detalles) ?? {};
    const tags = e.tags || [];
    const negociable = tags.some(t => norm(t) === norm(ETIQUETA_NEGOCIABLE));

    // A quién buscan y los estilos, de las etiquetas. Fuera lo que ya dicen los chips (Bodas, Salas…),
    // «Negociable», «Urgente» y «Sonido incluido»
    const quien = tags.find(t => esQuien(t) && norm(t) !== 'otro');
    const estilos = tags.filter(t => {
        const n = norm(t);
        if (esQuien(t) || n === norm(ETIQUETA_NEGOCIABLE) || n === 'urgente' || SONIDO.test(n) || n.includes('incluid')) return false;
        return !palabras(t).map(raiz).some(w => PALABRAS_CATEGORIA.has(w));
    });
    const sonido = SONIDO_BOLO.find(o => o.valor === d.sonido)?.texto
        ?? (SONIDO.test(norm([...tags, e.description || ''].join(' '))) ? 'Incluido' : undefined);
    const desplazamiento = DESPLAZAMIENTO_BOLO.find(o => o.valor === d.desplazamiento);

    // Invitados en una boda o una fiesta; en una sala o un bar, aforo
    const deFiesta = /boda|social|privad/.test(norm(e.type || ''));
    const gente = d.invitados ? (deFiesta ? `${miles(d.invitados)} invitados` : `Aforo de ${miles(d.invitados)}`) : undefined;
    const espacio = ESPACIO_BOLO.find(o => o.valor === d.espacio)?.texto;

    // ── Arriba: cuándo, a qué hora, dónde y cuánto, cada uno con su línea ──
    const f = fechaDe(e.date);
    const anyo = f && Math.abs(diasHasta(hoy, e.date)) > 300 ? ` ${f.d.getFullYear()}` : '';
    const location = (e.location || '').trim();
    const [primero, ...resto] = location.split(',').map(x => x.trim()).filter(Boolean);
    const precio = precioBolo(e.price);
    const datos: Dato[] = [
        { id: 'dia', que: 'Día', valor: f ? `${conMayuscula(diaSemana(f.d))} ${f.d.getDate()} ${mesCorto(f.d)}${anyo}` : 'Por fijar', nota: f ? faltan(hoy, e.date) : 'La fecha se acuerda' },
        { id: 'hora', que: 'Hora', valor: horaDe(f) || 'Por fijar', nota: d.duracion },
        { id: 'sitio', que: 'Sitio', valor: primero || 'Por fijar', nota: d.lugar && norm(d.lugar) !== norm(primero || '') ? d.lugar : resto.join(', ') || undefined },
        { id: 'cache', que: 'Caché', valor: precio, nota: precio !== 'A convenir' && negociable ? 'Negociable' : desplazamiento?.valor === 'incluido' ? 'Con desplazamiento' : desplazamiento?.valor === 'aparte' ? 'Más desplazamiento' : undefined },
    ];

    // ── Abajo: secciones con filas ──
    const secciones: Seccion[] = ([
        {
            id: 'buscan', titulo: 'Lo que buscan',
            filas: [
                ...fila('Formato', d.formato || quien),
                ...fila('Estilos', estilos.join(', ')),
                ...fila('Repertorio', d.repertorio),
                ...fila('Evento', TIPO[norm(e.type || '')]),
            ],
            parrafo: e.description?.trim() || undefined,
        },
        {
            id: 'logistica', titulo: 'Logística',
            filas: [
                ...fila('Llegada y prueba', d.llegada),
                ...fila('Sonido', sonido),
                ...fila('Escenario', d.escenario),
                ...fila('Espacio', [espacio, gente].filter(Boolean).join(', ')),
                ...fila('Parking y carga', d.parking),
                ...fila('Comida', d.comida),
            ],
        },
        {
            id: 'dinero', titulo: 'El pago',
            filas: [...fila('Cómo se paga', d.pago), ...fila('Desplazamiento', desplazamiento?.texto)],
        },
    ] satisfies Seccion[]).filter(s => s.filas.length > 0 || !!s.parrafo);

    const principal = d.lugar || location;
    const sitio: Sitio | null = principal
        ? {
            principal,
            lineas: d.lugar && location ? [location] : [],
            mapa: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([d.lugar, location].filter(Boolean).join(', '))}`,
        }
        : null;

    return { datos, secciones, sitio, plazo: plazoDe(d.cierra), urgente: esUrgente(e) };
}

// ─── Contado en una frase, para el titular de su página ──────────────────────

const PIDE = FALTAS.filter(f => f.tipo === 'gente' && f.id !== 'musico').map(f => ({ id: f.id, claves: [...(f.papel ? oficioDe(papelDe(f.papel)) : []), ...(f.palabras || [])].map(raiz) }));
/** A quién se busca: el id de config/faltas (el muro se abre con él puesto). Manda el título; si no lo
 *  dice, las etiquetas. El que busca para su grupo no busca un grupo */
export function queBusca(e: Event): string | undefined {
    if (faltaDe(e.falta)) return e.falta;
    const pide = e.para === 'grupo' ? PIDE.filter(f => f.id !== 'banda') : PIDE;
    for (const textos of [[e.title], [e.detalles?.formato, ...(e.tags || []).filter(t => !norm(t).includes('incluid'))]]) {
        const bolsa = new Set(palabras(textos.filter(Boolean).join(' ')).map(raiz)), f = pide.find(x => x.claves.some(c => bolsa.has(c)));
        if (f) return f.id;
    }
}

/** «el sábado 2 de enero», con el año si no es de aquí a diez meses */
const elDia = (e: Event, hoy: Date) => {
    const d = dia(e.date);
    return `el ${diaLargo(d).replace(/^./, l => l.toLowerCase())}${Math.abs(diasHasta(hoy, e.date)) > 300 ? ` de ${d.getFullYear()}` : ''}`;
};

/** «Nau 9 busca una banda para el sábado 2 de enero.» Lo que ya pasó, en pasado; lo tuyo, de tú */
export function titularDe(e: Event, { mio = false, hoy = new Date() }: { mio?: boolean; hoy?: Date } = {}): string {
    const quien = (e.organizerName || '').trim(), falta = faltaDe(queBusca(e)), cuando = e.sinDia || !e.date ? '' : elDia(e, hoy);
    const paso = !!cuando && diasHasta(hoy, e.date) < 0, grupo = e.para === 'grupo';
    // «Los del Puerto buscan»: hay nombres que son varios
    const varios = /^(los|las|els|les|the)\s/i.test(quien);
    const di = (tu: string, el: string, ellos: string, se: string) => mio ? tu : quien ? `${quien} ${varios ? ellos : el}` : se;
    const cierra = (...trozos: (string | false)[]) => `${trozos.filter(Boolean).join(' ')}.`;

    if (!falta && !e.pide && /\bjam\b/.test(norm(`${e.type} ${e.title}`)))
        return cierra(paso ? di('Montaste', 'montó', 'montaron', 'Hubo') : di('Montas', 'monta', 'montan', 'Hay'), 'una jam', cuando || 'con fecha por fijar');

    const que = e.pide || falta?.nombre || 'músicos', suelto = que.replace(/^(un|una) /, ''), uno = !!e.pide || !!falta;
    // «para una boda», «para su grupo de rumba»: de «mi grupo» a «tu grupo» o «su grupo»
    const motivo = (e.motivo || (grupo ? 'mi grupo' : '')).replace(/^(mi|mis) /, (_, m: string) => `${mio ? 'tu' : 'su'}${m.slice(2)} `);
    if (e.cubierto && !paso) return cierra(di('Ya tienes', 'ya tiene', 'ya tienen', 'Ya hay'), suelto, cuando && `para ${cuando}`);
    // «para esta noche» ya dice cuándo
    const yaDice = /noche$|^hoy|^mañana/.test(motivo);
    return cierra(paso ? di('Buscabas', 'buscaba', 'buscaban', uno ? 'Se buscaba' : 'Se buscaban') : di('Buscas', 'busca', 'buscan', uno ? 'Se busca' : 'Se buscan'), que,
        motivo && `para ${motivo}${cuando && !yaDice && !grupo ? ',' : ''}`, cuando && !yaDice && (motivo ? cuando : `para ${cuando}`));
}

/** Cómo se contesta: quien toca se apunta; una cosa se tiene. «Tengo una», para una correa */
export function contestar(e: Pick<Event, 'falta' | 'pide'>): { tira: string; boton: string; hecho: string; cosa: boolean } {
    const f = faltaDe(e.falta);
    if (!f || (f.tipo === 'gente' && f.id !== 'estudio') || f.tipo === 'bolo') return { tira: 'Me apunto', boton: 'Apuntarme', hecho: 'Te has apuntado', cosa: false };
    const pide = e.pide || f.nombre, tengo = /^una /.test(pide) ? 'Tengo una' : /^un /.test(pide) ? 'Tengo uno' : 'Yo tengo';
    return { tira: tengo, boton: tengo, hecho: 'Ya sabe que lo tienes', cosa: true };
}

/** Lo demás que se mira antes de decidir: «A las 21:00 en Calafell. Pagan 900 €, negociable. Quedan 9 días.» */
export function resumenDe(e: Event, { mio = false, hoy = new Date() }: { mio?: boolean; hoy?: Date } = {}): string {
    const d = limpiaDetalles(e.detalles) ?? {}, f = e.sinDia ? null : fechaDe(e.date), hora = horaDe(f), ciudad = ciudadCorta(e.location);
    const sitio = d.lugar && norm(d.lugar) !== norm(ciudad) ? `${d.lugar}${ciudad && !norm(d.lugar).includes(norm(ciudad)) ? `, ${ciudad}` : ''}` : ciudad;
    const n = f ? diasHasta(hoy, e.date) : NaN, negociable = (e.tags || []).some(t => norm(t) === norm(ETIQUETA_NEGOCIABLE));
    return [
        hora && sitio ? `A las ${hora} en ${sitio}.` : hora ? `A las ${hora}.` : sitio ? `En ${sitio}.` : '',
        e.price ? `${n < 0 ? (mio ? 'Pagabas' : 'Pagaban') : mio ? 'Pagas' : 'Pagan'} ${precioBolo(e.price)}${negociable ? ', negociable' : ''}.` : n < 0 ? '' : 'El caché se habla.',
        !f ? 'Sin fecha fija.' : n === 0 ? 'Es hoy.' : n === 1 ? 'Es mañana.' : n > 1 && n <= 60 ? `Quedan ${n} días.` : '',
    ].filter(Boolean).join(' ');
}

/** Lo que falta por saber, en filas: sin repetir lo que ya dicen el titular y el resumen */
export function filasDe(e: Event, hoy = new Date()): Fila[] {
    const f = fichaDe(e, hoy), falta = faltaDe(queBusca(e)), dura = limpiaDetalles(e.detalles)?.duracion;
    // Lo que ya dice la frase («una banda de rumba para una boda») no se repite
    const frase = norm(`${e.pide ?? falta?.nombre ?? ''} ${e.motivo ?? ''}`), dicha = (x: Fila) => x.valor.split(', ').every(v => frase.includes(norm(v)));
    return [
        ...fila('Dura', dura),
        ...f.secciones.flatMap(s => s.filas).filter(x => !(x.etiqueta === 'Evento' ? e.motivo : /^(Formato|Estilos)$/.test(x.etiqueta) && dicha(x))),
        ...fila('Plazo', f.plazo && !f.plazo.cerrado ? f.plazo.texto : undefined),
    ];
}
