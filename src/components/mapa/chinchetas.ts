import { giroDe } from '../../lib/carteles';
import { figuraDe, type PuntoMapa } from '../../lib/mapa';

// Lo que se clava en el mapa, para Leaflet: la foto de cada uno, el montón de los que están juntos y tu
// furgoneta. Es DOM a mano, sin HTML: lo que escriben otros nunca se interpreta.

const el = <K extends keyof HTMLElementTagNameMap>(t: K, clase = '', texto = ''): HTMLElementTagNameMap[K] => {
    const e = document.createElement(t);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
};
type Uno = Pick<PuntoMapa, 'uid' | 'nombre' | 'foto' | 'papel' | 'etiquetas' | 'ahora'>;

/** La foto de alguien, en su papel y con su chincheta; sin foto, su figura */
export function fotoDOM(p: Uno, { yo, suelta }: { yo?: boolean; suelta?: boolean } = {}): HTMLElement {
    const papel = el('span', `foto-mapa ${yo ? 'es-mia' : ''}`), img = el('img');
    papel.style.setProperty('--giro', `${giroDe(p.uid, 7)}deg`);
    const figura = () => { img.className = 'es-figura'; img.onerror = null; img.src = figuraDe(p); };
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.draggable = false;
    img.onerror = figura;
    if (p.foto) img.src = p.foto; else figura();
    papel.append(img);
    if (yo) papel.append(el('b', '', 'Tú'));
    if (p.ahora && !suelta) papel.append(el('i', '', 'ahora'));
    return papel;
}

/** Los que están juntos: un montón de fotos y cuántos son */
export function montonDOM(gente: Uno[]): HTMLElement {
    const m = el('span', 'monton-mapa');
    for (const p of gente.slice(0, 3)) m.append(fotoDOM(p, { suelta: true }));
    m.append(el('b', '', gente.length.toLocaleString('es-ES')));
    return m;
}

/** Dónde estás tú, solo en tu pantalla */
export function furgoDOM(): HTMLElement {
    const i = el('img', 'furgo-mapa');
    i.src = '/images/mundo/furgo-mini.webp';
    i.alt = '';
    i.width = 66; i.height = 39;
    i.draggable = false;
    return i;
}
