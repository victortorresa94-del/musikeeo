import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Caja } from '../../lib/geohash';
import { agrupar, posicionEnMapa, type PuntoMapa } from '../../lib/mapa';
import { TESELA, ZOOM_MAX, ZOOM_MIN } from '../../lib/mapaDibujo';
import type { Posicion } from '../../lib/ubicacion';
import { fotoDOM, furgoDOM, montonDOM } from './chinchetas';
import { CapaPapel } from './papel';
import './mapa.css';

export interface Vista { caja: Caja; zoom: number; centro: Posicion; /** La ha movido la persona, no la lista */ aMano: boolean }
export interface Mando {
    acerca: () => void;
    aleja: () => void;
    /** Llevar el mapa a un sitio */
    ve: (p: Posicion, zoom?: number) => void;
    /** Que se vea a alguien, moviendo lo justo */
    asoma: (p: Posicion) => void;
}

const esOscuro = () => document.documentElement.classList.contains('dark');
const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Hasta donde llega el dibujo */
const HASTA: L.LatLngBoundsLiteral = [[26.5, -19.5], [54.5, 17.5]];

/** La lámina: el mapa dibujado, con las fotos clavadas. Es la única pieza que sabe de Leaflet */
export function Lamina({ ref, inicio, zoom: alAbrir = 13, gente, uid, elegido, yo, alParar, alElegir }: {
    ref: Ref<Mando>;
    inicio: Posicion;
    zoom?: number;
    gente: PuntoMapa[];
    /** La mía */
    uid?: string;
    elegido?: string;
    /** Dónde estás, solo en tu pantalla */
    yo: Posicion | null;
    alParar: (v: Vista) => void;
    alElegir: (uid: string) => void;
}) {
    const caja = useRef<HTMLDivElement>(null), mapa = useRef<L.Map | null>(null), marcas = useRef(new Map<string, { m: L.Marker; firma: string }>());
    const aMano = useRef(true), avisa = useRef({ alParar, alElegir });
    const [zoom, setZoom] = useState(-1);
    useEffect(() => { avisa.current = { alParar, alElegir }; });

    useEffect(() => {
        const el = caja.current, puestas = marcas.current;
        if (!el) return;
        const map = L.map(el, { zoomControl: false, attributionControl: false, minZoom: ZOOM_MIN, maxZoom: ZOOM_MAX, maxBounds: HASTA, maxBoundsViscosity: 0.8, zoomAnimation: !quieto(), fadeAnimation: !quieto() }).setView([inicio.lat, inicio.lng], alAbrir);
        const papel = new CapaPapel({ tileSize: TESELA, minZoom: ZOOM_MIN, maxZoom: ZOOM_MAX, keepBuffer: 1 }).pon(esOscuro()).addTo(map);
        mapa.current = map;
        const para = () => {
            const b = map.getBounds(), c = map.getCenter();
            setZoom(map.getZoom());
            avisa.current.alParar({ caja: { sur: b.getSouth(), oeste: b.getWest(), norte: b.getNorth(), este: b.getEast() }, zoom: map.getZoom(), centro: { lat: c.lat, lng: c.lng }, aMano: aMano.current });
        };
        map.on('moveend', para);
        map.whenReady(para);
        const mano = () => { aMano.current = true; };
        const manos = ['pointerdown', 'wheel', 'keydown'] as const; // con el dedo, el ratón o las flechas
        manos.forEach(e => el.addEventListener(e, mano, { passive: true }));
        const tema = new MutationObserver(() => papel.pon(esOscuro()));
        tema.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        // Leaflet tiene que saber que el hueco cambia (girar el móvil, estrechar la ventana)
        const talla = new ResizeObserver(() => map.invalidateSize({ pan: false }));
        talla.observe(el);
        return () => {
            tema.disconnect(); talla.disconnect();
            manos.forEach(e => el.removeEventListener(e, mano));
            map.remove(); puestas.clear();
            mapa.current = null;
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useImperativeHandle(ref, () => ({
        acerca: () => { aMano.current = true; mapa.current?.zoomIn(); },
        aleja: () => { aMano.current = true; mapa.current?.zoomOut(); },
        ve: (p, z) => {
            const map = mapa.current;
            if (!map) return;
            aMano.current = true;
            if (quieto()) map.setView([p.lat, p.lng], z ?? map.getZoom(), { animate: false }); else map.flyTo([p.lat, p.lng], z ?? map.getZoom(), { duration: 0.7 });
        },
        asoma: p => {
            const map = mapa.current;
            if (!map) return;
            aMano.current = false;
            // Con el papel de abajo y la foto en grande, que cuelga de su chincheta, sin taparla
            const { x, y } = map.getSize(), abajo = caja.current && window.innerWidth < 1024 ? Math.min(350, y * 0.66) : 130;
            map.panInside([p.lat, p.lng], { paddingTopLeft: [x < 700 ? 50 : 90, map.getZoom() < 13 ? 120 : 40], paddingBottomRight: [x < 700 ? 50 : 90, abajo], animate: !quieto() });
        },
    }), []);

    // Las fotos: solo se tocan las que cambian, así que las demás no parpadean
    useEffect(() => {
        const map = mapa.current;
        if (!map || zoom < 0) return;
        const donde = new Map(gente.map(p => [p.uid, { p, ...posicionEnMapa(p) }])), sueltos = [uid, elegido === uid ? undefined : elegido].filter((x): x is string => !!x && donde.has(x));
        const punto = (id: string) => { const s = donde.get(id)!, q = map.project([s.lat, s.lng], zoom); return { id, x: q.x, y: q.y }; };
        const pts = gente.filter(p => !sueltos.includes(p.uid)).map(p => punto(p.uid));
        // Del todo cerca ya no se amontonan: cada uno, en su sitio
        const grupos = [...(zoom >= ZOOM_MAX ? pts.map(q => ({ x: q.x, y: q.y, ids: [q.id] })) : agrupar(pts, 56)), ...sueltos.map(id => { const q = punto(id); return { x: q.x, y: q.y, ids: [id] }; })];
        const van = new Set<string>();
        for (const g of grupos) {
            const uno = g.ids.length === 1 ? donde.get(g.ids[0])! : undefined, clave = uno ? uno.p.uid : `monton ${[...g.ids].sort().join(' ')}`;
            const firma = uno ? [uno.p.nombre, uno.p.foto, uno.p.ahora, uno.p.geohash].join('|') : '';
            van.add(clave);
            let x = marcas.current.get(clave);
            if (x && x.firma !== firma) { x.m.remove(); x = undefined; }
            if (!x) {
                const juntos = g.ids.map(id => donde.get(id)!), nombre = uno ? uno.p.nombre : `${g.ids.length} juntos: acércate`;
                const m = L.marker(uno ? [uno.lat, uno.lng] : map.unproject([g.x, g.y], zoom), {
                    icon: L.divIcon({ html: uno ? fotoDOM(uno.p, { yo: uno.p.uid === uid }) : montonDOM(juntos.map(j => j.p)), className: 'clavada', iconSize: [50, 58], iconAnchor: [25, 3] }), title: nombre, riseOnHover: true,
                }).on('click', () => {
                    if (uno) { avisa.current.alElegir(uno.p.uid); return; }
                    const b = L.latLngBounds(juntos.map(j => [j.lat, j.lng] as [number, number]));
                    aMano.current = true;
                    map.flyTo(b.getCenter(), Math.min(ZOOM_MAX, Math.max(map.getZoom() + 1, map.getBoundsZoom(b, false, L.point(170, 220)))), { duration: 0.55, animate: !quieto() });
                }).addTo(map);
                m.getElement()?.setAttribute('aria-label', nombre);
                x = { m, firma };
                marcas.current.set(clave, x);
            }
            if (uno) {
                const es = uno.p.uid === elegido, foto = x.m.getElement()?.firstElementChild;
                foto?.classList.toggle('es-elegida', es);
                // Si está encima de un montón, se levanta para no taparlo
                foto?.classList.toggle('es-alzada', es && grupos.some(o => o.ids.length > 1 && Math.hypot(o.x - g.x, o.y - g.y) < 84));
                x.m.setZIndexOffset(es ? 4000 : uno.p.uid === uid ? 2000 : 0);
            }
        }
        for (const [k, { m }] of marcas.current) if (!van.has(k)) { m.remove(); marcas.current.delete(k); }
    }, [gente, zoom, uid, elegido]);

    useEffect(() => {
        const map = mapa.current;
        if (!map || !yo) return;
        const m = L.marker([yo.lat, yo.lng], { icon: L.divIcon({ html: furgoDOM(), className: 'clavada', iconSize: [66, 39], iconAnchor: [33, 32] }), interactive: false, keyboard: false, zIndexOffset: 1000 }).addTo(map);
        return () => { m.remove(); };
    }, [yo]);

    return <div ref={caja} role="region" aria-label="Mapa de quién tienes cerca" className="lamina" />;
}
