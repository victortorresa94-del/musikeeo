import * as L from 'leaflet';
import { abrirMapa, letraDe, letrerosA, pintaTesela, TESELA, type DatosMapa, type Dibujo, type Lamina, type Laminas } from '../../lib/mapaDibujo';

// El fondo del mapa: nuestro dibujo (lib/mapaDibujo) por trozos, en un canvas. No se pide nada a nadie:
// los datos van con la app y se quedan guardados, así que también se ve sin cobertura.

interface Todo { dibujo: Dibujo; laminas: Laminas }
let viene: Promise<Todo> | null = null;

/** Una imagen a la altura a la que se va a pintar, que reducirla en cada trozo sale caro y feo */
const lamina = (src: string, alto?: number) => new Promise<Lamina | undefined>(ok => {
    const i = new Image();
    i.onerror = () => ok(undefined);
    i.onload = () => {
        const c = document.createElement('canvas'), k = alto ? alto / i.naturalHeight : 1, x = c.getContext('2d');
        c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
        if (!x) { ok(i); return; }
        x.imageSmoothingQuality = 'high';
        x.drawImage(i, 0, 0, c.width, c.height);
        ok(c);
    };
    i.src = src;
});

/** El dibujo, sus láminas y las letras, una sola vez */
export function traerDibujo(): Promise<Todo> {
    return viene ??= Promise.all([
        fetch('/datos/mapa.json').then(r => { if (!r.ok) throw new Error(`mapa.json: ${r.status}`); return r.json() as Promise<DatosMapa>; }),
        lamina('/images/muro/papel.webp'),
        Promise.all(['pino', 'olivo', 'cipres', 'mata'].map(async n => [n, await lamina(`/images/mundo/${n}.webp`, 84)] as const)),
        Promise.allSettled([document.fonts.load(letraDe(20, true), 'Gràcia'), document.fonts.load(letraDe(20, false), 'Málaga')]),
    ]).then(([datos, papel, arboles]) => ({ dibujo: abrirMapa(datos), laminas: { papel, arboles: Object.fromEntries(arboles) } }))
        .catch(e => { viene = null; throw e; });
}

const regla = document.createElement('canvas').getContext('2d');
const mide = (t: string, talla: number, aMano: boolean) => { if (!regla) return t.length * talla * 0.55; regla.font = letraDe(talla, aMano); return regla.measureText(t).width; };

export class CapaPapel extends L.GridLayer {
    private letreros = new Map<number, ReturnType<typeof letrerosA>>();
    private oscuro = false;
    /** De día o de noche */
    pon(oscuro: boolean) { if (oscuro === this.oscuro) return this; this.oscuro = oscuro; return this.redraw(); }
    createTile(sitio: L.Coords, listo: L.DoneCallback): HTMLElement {
        const c = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), oscuro = this.oscuro;
        c.width = c.height = TESELA * dpr;
        traerDibujo().then(({ dibujo, laminas }) => {
            const x = c.getContext('2d'), z = sitio.z;
            if (!x) return;
            if (!this.letreros.has(z)) this.letreros.set(z, letrerosA(dibujo, z, mide));
            pintaTesela(x, dibujo, sitio, this.letreros.get(z)!, { oscuro, dpr, laminas });
            listo(undefined, c);
        }).catch(e => listo(e as Error, c));
        return c;
    }
}
