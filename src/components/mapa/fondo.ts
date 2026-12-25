import * as L from 'leaflet';
import { abrirMapa, letraDe, letrerosA, pintaTesela, TESELA, type DatosMapa, type Dibujo } from '../../lib/mapaDibujo';

// El fondo del mapa: nuestro dibujo (lib/mapaDibujo) por trozos, en un canvas. No se pide nada a nadie:
// los datos van con la app y se quedan guardados, así que también se ve sin cobertura.

let viene: Promise<Dibujo> | null = null;

/** El dibujo y la letra, una sola vez */
export function traerDibujo(): Promise<Dibujo> {
    return viene ??= Promise.all([
        fetch('/datos/mapa.json').then(r => { if (!r.ok) throw new Error(`mapa.json: ${r.status}`); return r.json() as Promise<DatosMapa>; }),
        document.fonts.load(letraDe(16, true), 'Gràcia').catch(() => []),
    ]).then(([datos]) => abrirMapa(datos)).catch(e => { viene = null; throw e; });
}

const regla = document.createElement('canvas').getContext('2d');
const mide = (t: string, talla: number, barrio: boolean) => { if (!regla) return t.length * talla * 0.55; regla.font = letraDe(talla, barrio); return regla.measureText(t).width; };

export class CapaFondo extends L.GridLayer {
    private letreros = new Map<number, ReturnType<typeof letrerosA>>();
    private oscuro = false;
    /** De día o de noche */
    pon(oscuro: boolean) { if (oscuro === this.oscuro) return this; this.oscuro = oscuro; return this.redraw(); }
    createTile(sitio: L.Coords, listo: L.DoneCallback): HTMLElement {
        const c = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), oscuro = this.oscuro;
        c.width = c.height = TESELA * dpr;
        traerDibujo().then(dibujo => {
            const x = c.getContext('2d'), z = sitio.z;
            if (!x) return;
            if (!this.letreros.has(z)) this.letreros.set(z, letrerosA(dibujo, z, mide));
            pintaTesela(x, dibujo, sitio, this.letreros.get(z)!, { oscuro, dpr });
            listo(undefined, c);
        }).catch(e => listo(e as Error, c));
        return c;
    }
}
