import { figuraDe, type PuntoMapa } from '../../lib/mapa';

// Los pines del mapa, para Leaflet: la foto redonda de cada uno, los que están juntos con cuántos son y
// el punto de dónde estás. Es DOM a mano, sin HTML: lo que escriben otros nunca se interpreta.

const el = <K extends keyof HTMLElementTagNameMap>(t: K, clase = '', texto = ''): HTMLElementTagNameMap[K] => {
    const e = document.createElement(t);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
};
type Uno = Pick<PuntoMapa, 'uid' | 'nombre' | 'foto' | 'papel' | 'etiquetas' | 'ahora'>;

/** La foto de alguien; sin foto, su figura */
function foto(p: Uno): HTMLElement {
    const marco = el('span', 'pin-foto'), img = el('img');
    const figura = () => { img.className = 'es-figura'; img.onerror = null; img.src = figuraDe(p); };
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.draggable = false;
    img.onerror = figura;
    if (p.foto) img.src = p.foto; else figura();
    marco.append(img);
    return marco;
}

export function pinDOM(p: Uno, yo?: boolean): HTMLElement {
    const pin = el('span', `pin ${yo ? 'es-mio' : ''}`);
    pin.append(foto(p));
    if (p.ahora) pin.append(el('i', 'pin-ahora'));
    if (yo) pin.append(el('b', '', 'Tú'));
    return pin;
}

/** Los que están juntos: dos fotos y cuántos son */
export function grupoDOM(gente: Uno[]): HTMLElement {
    const g = el('span', 'pin es-grupo');
    for (const p of gente.slice(0, 2).reverse()) g.append(foto(p));
    g.append(el('b', '', gente.length.toLocaleString('es-ES')));
    return g;
}

/** Dónde estás tú, solo en tu pantalla */
export const aquiDOM = (): HTMLElement => el('span', 'pin-aqui');
