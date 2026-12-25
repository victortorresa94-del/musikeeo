import {
    AdditiveBlending, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshBasicMaterial,
    MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, PMREMGenerator, Quaternion, Euler,
    RepeatWrapping, Scene, ShaderMaterial, ShadowMaterial, Shape, ShapeGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
    type BufferGeometry, type Material, type Object3D, type Texture,
} from 'three';
import guardadas from '../../config/webMovil.json';
import { azar, estudio, hacia, lienzo as nuevoLienzo, limita, mancha, tira } from './taller3d';

// «Un bolo, de martes a sábado»: el móvil de la portada, en 3D. Enseña la app de verdad (las capturas
// las saca scripts/web/pantallas.ts) y cada día se sale de la pantalla lo que toca: la furgoneta, el
// escenario, el trato, el set y el pase. Todo se modela aquí. Sin React: el componente le da un
// lienzo, le dice dónde va el móvil y en qué día está.

type V3 = [number, number, number];
/** [x del centro, y del centro, ancho, alto] en puntos de una pantalla de 390 × 844 */
type Sitio = [number, number, number, number];
const medidas = guardadas as unknown as Record<string, { sin: Sitio; piezas: Record<string, Sitio> }>;
const FOTOS = '/images/web/movil/', FIGURAS = '/images/figuras/', MUNDO = '/images/mundo/';

// ── El móvil, en metros de esta escena ──
const ANCHO = 2.06, ALTO = 4.34, GRUESO = 0.23, RADIO = 0.32;
const PX = 1.918 / 390;                 // lo que mide un punto de la pantalla
const CARA = GRUESO / 2 + 0.004;        // dónde está el cristal
const SUELO = -2.36;

const enX = (x: number) => (x - 195) * PX, enY = (y: number) => (422 - y) * PX;

export const DIAS = 5;
export interface Semana3D {
    dia: (n: number) => void;
    /** De 0 a 1 mientras el bloque llega a la pantalla: el móvil viene de espaldas y se da la vuelta */
    entra: (p: number) => void;
    /** De −1 a 1 desde el centro del lienzo */
    puntero: (x: number, y: number) => void;
    empuja: (dx: number) => void;
    suelta: () => void;
    pausa: (si: boolean) => void;
    /** Un día entero ya colocado, `segundos` después de llegar a él (los pósteres y las pruebas) */
    pinta: (dia: number, segundos?: number) => void;
    destruye: () => void;
}

interface Pose { pos: V3; giro: V3; talla: number }
/** Dos encuadres. `vista` es lo que se ve de alto en el hueco que deja la página y `abre`, lo que hace falta
 *  de ancho. De pie en un móvil no sobra sitio a los lados: el teléfono va más grande y las cosas, encima */
export const ANCHO_ENTERO = { vista: 5.5, abre: 5.1, sube: 0 }, ESTRECHO = { vista: 4.96, abre: 3.7, sube: 0.09 };
/** Cómo está el móvil cada día */
const POSES: Pose[] = [
    { pos: [0.42, 0, -0.55], giro: [0, -0.5, 0], talla: 1 },
    { pos: [-0.62, 0.1, -0.75], giro: [0, 0.3, 0], talla: 0.96 },
    { pos: [0.5, 0, -0.55], giro: [0, -0.3, 0.02], talla: 1 },
    { pos: [-0.67, -0.88, 0], giro: [0, 0.12, 0], talla: 0.59 },
    { pos: [0.98, 0, -0.95], giro: [0, -0.46, 0], talla: 0.96 },
];
const POSES_ESTRECHO: Pose[] = [
    { pos: [0.36, 0, -0.5], giro: [0, -0.44, 0], talla: 1 },
    { pos: [0, 0.16, -1], giro: [0, 0.14, 0], talla: 0.92 },
    { pos: [0.4, 0, -0.55], giro: [0, -0.24, 0.02], talla: 1 },
    { pos: [-0.43, -0.98, 0], giro: [0, 0.1, 0], talla: 0.48 },
    { pos: [0.66, 0, -0.95], giro: [0, -0.42, 0], talla: 1 },
];

const TAU = Math.PI * 2;
const suave = (t: number) => t * t * (3 - 2 * t);
const frena = (t: number) => 1 - Math.pow(1 - t, 3);
/** Se pasa un poco y vuelve: las cosas llegan con peso */
const llega = (t: number, k = 1.25) => 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);

function placa(w: number, h: number, r: number): Shape {
    const s = new Shape(), x = w / 2, y = h / 2;
    s.moveTo(-x + r, -y);
    s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
}
/** Una placa plana con la foto entera de lado a lado */
function lamina(w: number, h: number, r: number): BufferGeometry {
    const g = new ShapeGeometry(placa(w, h, r), 20), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    return g;
}
/** La misma placa con cuerpo y canto redondeado, centrada */
function losa(w: number, h: number, r: number, fondo: number, canto: number): BufferGeometry {
    const g = new ExtrudeGeometry(placa(w - 2 * canto, h - 2 * canto, r - canto), { depth: fondo - 2 * canto, bevelEnabled: true, bevelThickness: canto, bevelSize: canto, bevelSegments: 6, curveSegments: 20 });
    g.translate(0, 0, -fondo / 2 + canto);
    return g;
}

/** Las tablas del escenario, vistas desde arriba */
function madera(): HTMLCanvasElement {
    const N = 1024, [c, x] = nuevoLienzo(N), s = azar(11), T = 11;
    for (let i = 0; i < T; i++) {
        const l = 33 + s() * 7, w = N / T;
        x.fillStyle = `hsl(${13 + s() * 4} ${52 + s() * 6}% ${l}%)`; x.fillRect(i * w, 0, w + 1, N);
        for (let k = 0; k < 90; k++) {
            x.strokeStyle = `rgba(${s() < 0.6 ? '58,22,10' : '205,120,78'},${0.05 + s() * 0.12})`; x.lineWidth = 0.6 + s() * 1.8;
            const a = i * w + s() * w, y = s() * N, h = 80 + s() * 420, d = (s() - 0.5) * 7;
            x.save(); x.beginPath(); x.rect(i * w, 0, w, N); x.clip();
            x.beginPath(); x.moveTo(a, y); x.bezierCurveTo(a + d, y + h / 3, a - d, y + h / 1.5, a + d / 2, y + h); x.stroke(); x.restore();
        }
        x.fillStyle = 'rgba(34,12,6,.75)'; x.fillRect(i * w - 1.4, 0, 2.8, N);
        x.fillStyle = 'rgba(255,190,140,.16)'; x.fillRect(i * w + 1.6, 0, 1.6, N);
        const junta = s() * N; x.fillStyle = 'rgba(34,12,6,.6)'; x.fillRect(i * w, junta, w, 2.4);
    }
    return c;
}

/** El haz del foco: estrecho arriba, ancho abajo y sin canto por los lados */
function rayoDeLuz(): HTMLCanvasElement {
    const W = 96, H = 160, [c, x] = nuevoLienzo(W, H), d = x.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const y = j / H, medio = 0.05 + 0.37 * y, lado = Math.abs(i / W - 0.5) / medio;
        d.data.set([255, 255, 255, 255 * suave(limita((1.12 - lado) / 0.5, 0, 1)) * (0.62 - 0.4 * y) * limita(y * 7, 0, 1)], (j * W + i) * 4);
    }
    x.putImageData(d, 0, 0);
    return c;
}

/** La carretera del cajón, vista desde arriba: asfalto con grano, su raya y las cunetas de tierra */
function asfalto(): HTMLCanvasElement {
    const W = 940, H = 1024, [c, x] = nuevoLienzo(W, H), s = azar(5);
    const grano = (y0: number, y1: number, n: number, tonos: string[], max: number) => { for (let i = 0; i < n; i++) { x.fillStyle = tonos[Math.floor(s() * tonos.length)]; const r = 0.5 + s() * max; x.beginPath(); x.arc(s() * W, y0 + s() * (y1 - y0), r, 0, TAU); x.fill(); } };
    x.fillStyle = '#C08A55'; x.fillRect(0, 0, W, H);
    grano(0, H, 5200, ['rgba(120,72,34,.35)', 'rgba(240,196,140,.4)', 'rgba(96,112,48,.35)'], 3.4);
    x.fillStyle = '#9C8478'; x.fillRect(0, 150, W, 690);
    grano(152, 838, 9000, ['rgba(60,44,40,.22)', 'rgba(232,206,188,.2)', 'rgba(40,30,30,.16)'], 1.8);
    x.fillStyle = 'rgba(70,46,32,.28)'; x.fillRect(0, 146, W, 7); x.fillRect(0, 836, W, 8);
    x.fillStyle = '#F6DFA4'; for (let i = -1; i < 4; i++) x.fillRect(i * 310 + 60, 486, 176, 19);
    grano(480, 510, 160, ['rgba(120,96,84,.5)'], 1.6);
    return c;
}

/** El corte de la tierra, con sus piedras: el canto del cajón */
function tierraCortada(): HTMLCanvasElement {
    const N = 512, [c, x] = nuevoLienzo(N), s = azar(23);
    x.fillStyle = '#8A5634'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 2600; i++) {
        const r = 1 + s() * (s() < 0.05 ? 11 : 4), px = s() * N, py = s() * N;
        x.fillStyle = ['rgba(92,52,28,.5)', 'rgba(168,112,70,.45)', 'rgba(120,80,52,.5)', 'rgba(196,150,108,.35)'][Math.floor(s() * 4)];
        for (const dx of [0, N, -N]) for (const dy of [0, N, -N]) { x.beginPath(); x.ellipse(px + dx, py + dy, r * 1.3, r, s() * 3, 0, TAU); x.fill(); }
    }
    return c;
}

/** La hora, la isla y la batería: lo que pone el teléfono y no la app */
function barraDeEstado(x: CanvasRenderingContext2D, hora: string, tinta: string) {
    x.fillStyle = tinta; x.strokeStyle = tinta;
    x.font = '700 17px -apple-system, Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(hora, 66, 31);
    for (let i = 0; i < 4; i++) { x.beginPath(); x.roundRect(297 + i * 5.2, 35 - 4 - i * 2.4, 3.4, 4 + i * 2.4, 1); x.fill(); }
    x.lineWidth = 1.1; x.globalAlpha = 0.45; x.beginPath(); x.roundRect(327.5, 24.5, 25, 12.5, 4); x.stroke();
    x.globalAlpha = 1; x.beginPath(); x.roundRect(329.6, 26.6, 17, 8.3, 2.2); x.fill();
    x.globalAlpha = 0.5; x.beginPath(); x.roundRect(354, 28.6, 1.6, 4.4, 0.8); x.fill(); x.globalAlpha = 1;
    x.fillStyle = '#050506'; x.beginPath(); x.roundRect(132, 12, 126, 37, 18.5); x.fill();
}

const foto = (url: string) => new Promise<HTMLImageElement>((bien, mal) => { const i = new Image(); i.onload = () => bien(i); i.onerror = mal; i.src = url; });

export function montaSemana(lienzo: HTMLCanvasElement, hueco: HTMLElement, avisos: { alEmpezar?: () => void } = {}, opciones: { estrecho?: boolean; pixeles?: number; guarda?: boolean; quieta?: boolean } = {}): Semana3D & { lista: Promise<void> } {
    const pintor = new WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opciones.guarda });
    pintor.outputColorSpace = SRGBColorSpace;
    pintor.toneMapping = NeutralToneMapping;
    pintor.toneMappingExposure = 0.98;
    pintor.shadowMap.enabled = true;
    pintor.shadowMap.type = PCFShadowMap;
    pintor.localClippingEnabled = true;
    pintor.setClearColor(0x000000, 0);
    const chico = window.innerWidth < 768, estrecho = !!opciones.estrecho, marca = estrecho ? ESTRECHO : ANCHO_ENTERO, poses = estrecho ? POSES_ESTRECHO : POSES;
    /** Lo que cambia de un encuadre a otro */
    const segun = <T>(ancho: T, movil: T) => (estrecho ? movil : ancho);

    const escena = new Scene(), fabrica = new PMREMGenerator(pintor), sala = estudio(), entorno = fabrica.fromScene(sala, 0.03);
    escena.environment = entorno.texture;
    tira(sala);

    const camara = new PerspectiveCamera(26, 1, 1, 60), base = new Vector3(0, 2.75, 12.6), mira = new Vector3(0, -0.12, 0);
    const lejos = base.distanceTo(mira);

    const cielo = new HemisphereLight('#ffffff', '#d9cbb2', 0.42);
    const sol = new DirectionalLight('#fff3e0', 1.95);
    sol.position.set(-4.4, 9.5, 8.5); sol.target.position.set(0, -0.6, 0.4);
    sol.castShadow = true; sol.shadow.mapSize.set(768, 768);     // pequeño a propósito: así el borde de la sombra es blando
    Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 4.8, bottom: -4.4, near: 2, far: 24 });
    sol.shadow.radius = 6; sol.shadow.bias = -0.002; sol.shadow.normalBias = 0.05;
    escena.add(cielo, sol, sol.target);

    // ── Cosas que hay que soltar al irse ──
    const texturas: Texture[] = [], sueltas = new Set<Material | BufferGeometry>();
    const maxAniso = Math.min(8, pintor.capabilities.getMaxAnisotropy());
    const textura = (de: HTMLImageElement | HTMLCanvasElement, color = true) => {
        const t = new CanvasTexture(de as HTMLCanvasElement); t.anisotropy = maxAniso;
        if (color) t.colorSpace = SRGBColorSpace;
        texturas.push(t); return t;
    };
    const guarda = <T extends Material | BufferGeometry>(x: T): T => { sueltas.add(x); return x; };
    /** Las figuras van sin luz: de noche se apagan a mano */
    const apagables: MeshBasicMaterial[] = [];
    const borron = mancha(), blanco = mancha('255,255,255'); texturas.push(borron, blanco);

    // ── Recortes: figuras y papeles ──
    const hojas = new Map<string, { t: Texture; medida: [number, number] }>();
    const recorte = (url: string, alto: number, o: { papel?: boolean; pie?: boolean; sombra?: boolean; brilla?: boolean; corta?: Plane[] } = {}) => {
        const { t, medida: [w, h] } = hojas.get(url)!, ancho = alto * w / h;
        const g = guarda(new PlaneGeometry(ancho, alto, o.papel ? 10 : 1, o.papel ? 14 : 1));
        if (o.pie) g.translate(0, alto / 2, 0);
        const comun = { map: t, transparent: true, alphaTest: 0.03, side: DoubleSide, clippingPlanes: o.corta ?? null, clipShadows: true } as const;
        const m = o.papel ? new MeshStandardMaterial({ ...comun, color: new Color(1, 1.015, 1.1), roughness: 0.92, metalness: 0, envMapIntensity: 0.86 }) : new MeshBasicMaterial({ ...comun, toneMapped: false });
        guarda(m); if (m instanceof MeshBasicMaterial && !o.brilla) apagables.push(m);
        const malla = new Mesh(g, m);
        if (o.sombra !== false) { malla.castShadow = true; malla.customDepthMaterial = guarda(new MeshDepthMaterial({ map: t, alphaTest: 0.5, side: DoubleSide })); }
        return Object.assign(malla, { ancho, alto });
    };
    const sombraEn = guarda(new PlaneGeometry(1, 1)); sombraEn.rotateX(-Math.PI / 2);
    const pisada = (ancho: number, fondo: number, fuerza = 0.4) => {
        const m = new Mesh(sombraEn, guarda(new MeshBasicMaterial({ map: borron, transparent: true, opacity: fuerza, depthWrite: false, color: '#1d140a' })));
        m.scale.set(ancho, 1, fondo); m.renderOrder = -1;
        return m;
    };
    /** Un papel no está plano: se comba según lo que diga `f` en cada punto */
    const comba = (m: Mesh, f: (x: number, y: number) => number) => {
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, f(p.getX(i), p.getY(i)));
        p.needsUpdate = true; m.geometry.computeVertexNormals();
    };

    // ── El móvil ──
    const cuerpo = guarda(losa(ANCHO, ALTO, RADIO, GRUESO, 0.06)), frente = guarda(lamina(ANCHO - 0.07, ALTO - 0.07, RADIO - 0.035)), cristal = guarda(lamina(390 * PX, 844 * PX, 0.262));
    const amarillo = guarda(new MeshPhysicalMaterial({ color: '#FFD000', roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.72 }));
    const negro = guarda(new MeshStandardMaterial({ color: '#08080a', roughness: 0.3 }));
    // Solo el reflejo: suma luz donde el cristal ve una ventana del estudio
    const reflejo = guarda(new MeshStandardMaterial({ color: '#000000', roughness: 0.16, metalness: 0, transparent: true, blending: AdditiveBlending, depthWrite: false, envMapIntensity: 0.75 }));
    const enSombra = guarda(new ShadowMaterial({ opacity: 0.24, color: '#120a02' }));
    const boton = guarda(losa(0.05, 0.42, 0.024, 0.075, 0.012)), botonCorto = guarda(losa(0.05, 0.22, 0.024, 0.075, 0.012));
    const isla = guarda(losa(0.9, 0.9, 0.25, 0.075, 0.03)), aro = guarda(new CylinderGeometry(0.175, 0.185, 0.07, 40)), lente = guarda(new CylinderGeometry(0.135, 0.135, 0.08, 40));
    const acero = guarda(new MeshStandardMaterial({ color: '#cfc8b8', metalness: 1, roughness: 0.28 })), vidrio = guarda(new MeshPhysicalMaterial({ color: '#0a0b12', roughness: 0.08, clearcoat: 1 }));
    const espalda = guarda(new PlaneGeometry(0.86, 0.86));
    const marcaM = guarda(new MeshBasicMaterial({ transparent: true, color: '#14110D', toneMapped: false }));
    function movil(pantalla: Material) {
        const g = new Group();
        const pon = (geo: BufferGeometry, m: Material, x = 0, y = 0, z = 0) => { const o = new Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
        const c = pon(cuerpo, amarillo); c.castShadow = c.receiveShadow = true;
        pon(frente, negro, 0, 0, GRUESO / 2 + 0.0015);
        pon(cristal, pantalla, 0, 0, CARA);
        const s = pon(cristal, enSombra, 0, 0, CARA + 0.002); s.receiveShadow = true;
        pon(cristal, reflejo, 0, 0, CARA + 0.004).renderOrder = 1;
        pon(boton, amarillo, -ANCHO / 2, 0.72); pon(boton, amarillo, -ANCHO / 2, 0.22); pon(botonCorto, amarillo, -ANCHO / 2, 1.24); pon(boton, amarillo, ANCHO / 2, 0.62).scale.y = 1.5;
        pon(isla, amarillo, 0.46, 1.58, -GRUESO / 2 - 0.02);
        for (const [x, y] of [[0.26, 1.78], [0.66, 1.38]]) {
            const a = pon(aro, acero, x, y, -GRUESO / 2 - 0.07), b = pon(lente, vidrio, x, y, -GRUESO / 2 - 0.075);
            a.rotation.x = b.rotation.x = Math.PI / 2;
        }
        const m = pon(espalda, marcaM, 0, 0.1, -GRUESO / 2 - 0.002); m.rotation.y = Math.PI;
        return g;
    }

    // La pantalla: la de ahora empuja a la de antes, y luego se queda sin lo que se ha salido de ella
    const nada = { value: null as Texture | null };
    const uniformes = { antes: { ...nada }, llena: { ...nada }, sin: { ...nada }, paso: { value: 1 }, fuera: { value: 0 }, sentido: { value: 1 } };
    const pantalla = guarda(new ShaderMaterial({
        uniforms: uniformes, toneMapped: false,
        vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 v; uniform sampler2D antes, llena, sin; uniform float paso, fuera, sentido;
void main(){
    float x = sentido > 0.0 ? v.x : 1.0 - v.x, corte = 1.0 - paso;
    vec2 a = vec2(x + paso * 0.3, v.y), b = vec2(x - corte, v.y);
    if (sentido < 0.0) { a.x = 1.0 - a.x; b.x = 1.0 - b.x; }
    vec3 c = x >= corte ? mix(texture2D(llena, b).rgb, texture2D(sin, b).rgb, fuera) : texture2D(antes, a).rgb * (1.0 - 0.3 * paso - 0.24 * smoothstep(0.12, 0.0, corte - x));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
}`,
    }));
    const principal = movil(pantalla);
    escena.add(principal);

    // El suelo solo se nota por la sombra
    const sueloMate = guarda(new ShadowMaterial({ opacity: 0.12, color: '#3d2606' })), piso = new Mesh(guarda(new PlaneGeometry(40, 24)), sueloMate);
    piso.rotation.x = -Math.PI / 2; piso.position.y = SUELO; piso.receiveShadow = true;
    const bajoMovil = pisada(3, 1.5, 0.34); bajoMovil.position.y = SUELO + 0.004;
    escena.add(piso, bajoMovil);

    // ── Lo que sale cada día ──
    interface Pieza { dia: number; retraso: number; dura: number; t: number; objetos: Object3D[]; pon: (t: number, dt: number) => void }
    const piezas: Pieza[] = [];
    let reloj = 0, tiempo = 0, actual = 0, activa = false, noche = 0;
    const v0 = new Vector3(), v1 = new Vector3(), q0 = new Quaternion();
    const sale = (dia: number, retraso: number, dura: number, objetos: Object3D[], pon: Pieza['pon']) => { objetos.forEach(o => { o.visible = false; }); piezas.push({ dia, retraso, dura, t: 0, objetos, pon }); };
    /** Sale volando de su sitio en la pantalla hasta el suyo de fuera */
    const vuela = (o: Object3D, de: Sitio, anchoAqui: number, a: { pos: V3; giro: V3; talla?: number }, arco = 0.55, fase = 0) => {
        const fin = new Vector3(...a.pos), giro = new Quaternion().setFromEuler(new Euler(...a.giro)), s1 = a.talla ?? 1;
        return (t: number) => {
            const e = llega(t, 0.9), u = limita(e, 0, 1.2);
            principal.localToWorld(v0.set(enX(de[0]), enY(de[1]), CARA + 0.02));
            o.position.lerpVectors(v0, fin, u);
            o.position.z += Math.sin(Math.PI * Math.min(1, t)) * arco;
            o.position.y += Math.sin(tiempo * 0.95 + fase) * 0.028 * e;
            o.quaternion.slerpQuaternions(q0.copy(principal.quaternion), giro, Math.min(1, u));
            o.rotateZ(Math.sin(tiempo * 0.7 + fase * 1.7) * 0.012 * e);
            const s0 = de[2] * PX / anchoAqui * principal.scale.x;
            o.scale.setScalar(s0 + (s1 - s0) * u);
        };
    };
    /** Aparece de pie: crece desde el suelo y rebota */
    const brota = (o: Object3D, talla = 1) => (t: number) => { const e = llega(t, 2.4); o.scale.set(talla * (0.4 + 0.6 * Math.min(1, e)) * (1 + (1 - Math.min(1, t)) * 0.25), talla * Math.max(0.001, e), talla); };

    let pantallas: { llena: Texture; sin: Texture }[] = [];
    const otros: Group[] = [];

    /** Aquí se montan los cinco días, cuando ya están las fotos */
    function monta(grupo: Texture[]) {
        // Martes: la carretera sale de la pantalla como un cajón, con la furgoneta encima
        const corte = new Plane();
        const cajon = new Group(), LARGO = 2.05, HONDO = 1.88, TAPA = enY(520);
        const carretera = textura(asfalto()), barro = textura(tierraCortada()); barro.wrapS = barro.wrapT = RepeatWrapping;
        const tapa = new Mesh(guarda(lamina(HONDO, LARGO, 0.13)), guarda(new MeshStandardMaterial({ map: carretera, roughness: 0.95, envMapIntensity: 0.5, clippingPlanes: [corte] })));
        const tierra = new Mesh(guarda(losa(HONDO, LARGO, 0.14, 0.2, 0.03)), guarda(new MeshStandardMaterial({ map: barro, roughness: 1, envMapIntensity: 0.4, clippingPlanes: [corte], clipShadows: true })));
        tapa.rotation.x = tierra.rotation.x = -Math.PI / 2; tapa.position.y = 0.002; tierra.position.y = -0.1;
        tapa.position.z = tierra.position.z = LARGO / 2; tapa.receiveShadow = true; tierra.castShadow = true;
        const planta = (n: string, alto: number, x: number, z: number) => { const p = recorte(`${MUNDO}${n}.webp`, alto, { pie: true, corta: [corte] }); p.position.set(x, 0, z); const s = pisada(p.ancho * 0.8, 0.22, 0.42); s.position.set(x, 0.006, z); (s.material as Material).clippingPlanes = [corte]; cajon.add(p, s); return p; };
        const plantas = [planta('cipreses', 1.12, -0.7, 0.24), planta('pino', 1.24, 0.6, 0.3), planta('mata-flor', 0.27, 0.62, 1.86), planta('hierba', 0.24, -0.72, 1.9), planta('mata', 0.27, 0.08, 0.2)];
        cajon.add(tapa, tierra); cajon.position.set(0, TAPA, CARA);
        const furgo = new Group(), chapa = recorte(`${MUNDO}furgo.webp`, 0.86, { pie: true }), F = chapa.ancho;
        const llantas = [[0.19182, 0.8731], [0.76168, 0.8765]].map(([x, y]) => {
            const { t } = hojas.get(`${MUNDO}llanta.webp`)!, m = guarda(new MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); apagables.push(m);
            const l = new Mesh(guarda(new CircleGeometry(F * 0.0424, 32)), m);
            l.position.set((x - 0.5) * F, (1 - y) * 0.86, 0.004); return l;
        });
        const bajoFurgo = pisada(F * 1.02, 0.42, 0.62); bajoFurgo.position.set(0.02, 0.012, -0.02);
        furgo.add(chapa, ...llantas, bajoFurgo);
        principal.add(cajon, furgo);
        const f0 = medidas.martes.piezas.furgo, s0 = f0[2] * PX / F, x0 = enX(f0[0]);
        sale(0, 0, 0.95, [cajon], t => {
            const e = frena(t);
            cajon.position.z = CARA - (1 - e) * LARGO;
            v0.set(0, 0, 1).transformDirection(principal.matrixWorld);
            corte.setFromNormalAndCoplanarPoint(v0, principal.localToWorld(v1.set(0, 0, CARA + 0.006)));
        });
        plantas.forEach((p, i) => { const crece = brota(p); sale(0, 0.55 + i * 0.09, 0.6, [p], crece); });
        sale(0, 0.1, 1.75, [furgo], t => {
            const z = suave(limita(t * 1.7, 0, 1)), x = frena(t), giro = x * 0.72;
            furgo.position.set(x0 + giro, TAPA + 0.004, CARA + 0.02 + z * 1.12);
            furgo.scale.setScalar(s0 + (1 - s0) * z);
            // Al frenar clava el morro, y luego vibra al ralentí
            furgo.rotation.z = -0.045 * Math.sin(Math.PI * limita((t - 0.55) / 0.45, 0, 1)) * (t < 1 ? 1 : 0);
            chapa.position.y = t >= 1 ? Math.sin(tiempo * 38) * 0.0018 : 0;
            llantas.forEach(l => { l.rotation.z = -giro / (F * 0.0427) * 0.62; });
        });
        const nota = recorte(`${FOTOS}nota.webp`, 0.5);
        escena.add(nota);
        sale(0, 0.35, 0.95, [nota], vuela(nota, medidas.martes.piezas.nota, nota.ancho * 0.93, segun({ pos: [-1.62, 1.32, 0.95] as V3, giro: [0, 0.05, 0.09] as V3, talla: 1 }, { pos: [-1.02, 0.55, 1.05], giro: [0, 0.05, 0.08], talla: 0.7 }), 0.7));

        // Miércoles: el escenario sale entero, con el hueco del bajo iluminado, y vienen tres
        const tarima = new Group(), suelo = new Group(), ALTURA = 0.15;
        const tablas = textura(madera()); tablas.rotation = -Math.PI / 2; tablas.center.set(0.5, 0.5);
        const encima = guarda(new MeshStandardMaterial({ map: tablas, roughness: 0.62, envMapIntensity: 0.55 })), canto = guarda(new MeshStandardMaterial({ color: '#7c3a20', roughness: 0.6, envMapIntensity: 0.5 }));
        const disco = new Mesh(guarda(new CylinderGeometry(1, 0.985, ALTURA, 90)), [canto, encima, canto]);
        disco.position.y = -ALTURA / 2; disco.castShadow = disco.receiveShadow = true;
        suelo.add(disco);
        const enEscena = (url: string, alto: number, x: number, z: number, ancho = 0.8) => {
            const f = recorte(url, alto, { pie: true }), g = new Group(); g.add(f);
            const s = pisada(f.ancho * ancho, 0.16, 0.55); s.position.set(0, 0.004, -0.01); g.add(s); g.position.set(x, 0, z); f.rotation.x = -0.2; suelo.add(g); return g;
        };
        enEscena(`${FIGURAS}altavoz.webp`, 0.62, -0.76, -0.36); enEscena(`${FIGURAS}altavoz.webp`, 0.62, 0.76, -0.36);
        enEscena(`${FIGURAS}baterista.webp`, 0.68, 0, -0.44);
        enEscena(`${FIGURAS}guitarrista-2.webp`, 0.82, -0.47, 0.04);
        enEscena(`${FIGURAS}cantante.webp`, 0.82, 0.0, 0.42);
        const haz = new Mesh(guarda(new PlaneGeometry(0.74, 1.5)), guarda(new MeshBasicMaterial({ map: textura(rayoDeLuz()), color: '#FFE9A8', transparent: true, opacity: 0.8, depthWrite: false, side: DoubleSide, toneMapped: false })));
        haz.position.set(0.5, 0.74, 0.17); haz.rotation.x = -0.2; haz.renderOrder = 3;
        const charco = new Mesh(sombraEn, guarda(new MeshBasicMaterial({ map: blanco, color: '#FFDC84', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })));
        charco.position.set(0.5, 0.006, 0.16); charco.scale.set(0.78, 1, 0.66);
        const falta = recorte(`${FOTOS}falta.webp`, 0.17); falta.position.set(0.5, 0.3, 0.2); falta.rotation.set(-0.2, 0, 0.07); falta.castShadow = false;
        suelo.add(haz, charco, falta);
        tarima.add(suelo); escena.add(tarima);
        const ESCENARIO = segun<V3>([-0.62, -1.18, 1.5], [0, -1.12, 1.2]);
        const saleTarima = vuela(tarima, medidas.miercoles.piezas.tarima, 2, { pos: ESCENARIO, giro: [0, 0, 0], talla: segun(1.42, 1.3) }, 0.5, 1);
        sale(1, 0, 1.15, [tarima], t => {
            saleTarima(t);
            const e = suave(limita(t * 1.2, 0, 1));
            tarima.scale.z *= 0.05 + 0.95 * e;            // empieza siendo un dibujo y coge cuerpo
            suelo.rotation.x = 0.42 - 0.24 * e; suelo.position.y = -0.2 * (1 - e);
        });
        const bajoTarima = pisada(segun(3.6, 3.2), 1.7, 0.4); bajoTarima.position.set(ESCENARIO[0], SUELO + 0.006, ESCENARIO[2]); escena.add(bajoTarima);
        sale(1, 0.3, 0.8, [bajoTarima], t => { (bajoTarima.material as MeshBasicMaterial).opacity = 0.3 * t; });
        segun<[number, V3, number][]>([[2, [2.2, 0.2, 0.55], -0.13], [3, [1.72, -1.0, 1.35], -0.05], [1, [1.32, 1.12, 1.2], 0.07]], [[2, [0.04, 0.74, 0.5], -0.03], [3, [1.17, 0.6, 0.85], -0.08], [1, [-1.13, 0.62, 0.85], 0.07]]).forEach(([n, pos, giro], i) => {
            const r = recorte(`${FOTOS}retrato-${n}.webp`, 1.92); escena.add(r);
            sale(1, 0.75 + i * 0.13, 0.85, [r], vuela(r, medidas.miercoles.piezas.retrato, r.ancho * 0.69, { pos, giro: [0, segun(-0.1, 0), giro], talla: segun(1, 0.76) }, 0.8, 2 + i));
        });

        // Jueves: la tira de arriba se desenrolla en el trato, y el sello del chat le cae encima
        const trato = new Group(), hoja = recorte(`${FOTOS}trato.webp`, 2.86, { papel: true }); hoja.receiveShadow = true;
        hoja.position.y = -hoja.alto / 2; trato.add(hoja); escena.add(trato);
        const sello = recorte(`${FOTOS}sello.webp`, 0.62, { sombra: false }); sello.renderOrder = 2; trato.add(sello);
        const saleTrato = vuela(trato, medidas.jueves.piezas.tira, hoja.ancho * 0.97, segun({ pos: [-1.02, 1.28, 1.25] as V3, giro: [-0.04, 0.12, 0.05] as V3, talla: 1 }, { pos: [-0.72, 1.02, 1.2], giro: [-0.04, 0.1, 0.05], talla: 0.84 }), 0.5, 3);
        let golpe = 0;
        sale(2, 0, 1.05, [trato], (t, dt) => {
            saleTrato(t);
            const e = frena(limita(t * 1.15, 0, 1)), enrolla = 1 - e;
            trato.scale.y *= 0.1 + 0.9 * e;
            golpe = hacia(golpe, 0, 9, dt);
            comba(hoja, (x, y) => 0.07 * x * x + 0.05 * Math.pow((y + 1.43) / 2.86, 2) + enrolla * 0.35 * Math.sin((y / 2.86 + 0.5) * Math.PI) + Math.sin(tiempo * 1.1 + y * 1.4) * 0.008 - golpe * 0.12 * Math.exp(-((x - 0.38) ** 2 + (y + 0.93) ** 2) * 3));
        });
        const s2 = medidas.jueves.piezas.sello, FIN: V3 = [0.4, -2.36, 0.075];
        sale(2, 1.05, 0.62, [sello], t => {
            // Sube despacio desde el chat y baja de golpe
            const u = t < 0.55 ? 0.62 * frena(t / 0.55) : 0.62 + 0.38 * Math.pow((t - 0.55) / 0.45, 2.6);
            trato.updateMatrixWorld();
            trato.worldToLocal(principal.localToWorld(v0.set(enX(s2[0]), enY(s2[1]), CARA + 0.03)));
            sello.position.lerpVectors(v0, v1.set(...FIN), u); sello.position.z += Math.sin(Math.PI * u) * 1.15;
            sello.rotation.set(0, 0, 0.14 * u); sello.scale.setScalar(0.92 + Math.sin(Math.PI * u) * 0.5);
        });
        const nora = recorte(`${FIGURAS}bajista.webp`, 2.0, { pie: true }); const [xN, tN] = segun([1.95, 1], [1.22, 0.86]); nora.position.set(xN, SUELO, 1.25);
        const bajoNora = pisada(1.05 * tN, 0.42, 0.5); bajoNora.position.set(xN, SUELO + 0.006, 1.23); escena.add(nora, bajoNora);
        sale(2, 0.35, 0.7, [nora, bajoNora], brota(nora, tN));
        const dice = recorte(`${FOTOS}papel-nora.webp`, 0.47); escena.add(dice);
        sale(2, 0.6, 0.85, [dice], vuela(dice, medidas.jueves.piezas.papel, dice.ancho * 0.96, segun({ pos: [1.86, 0.2, 1.4] as V3, giro: [0, -0.1, -0.05] as V3, talla: 1 }, { pos: [0.98, 0.02, 1.5], giro: [0, 0, -0.05], talla: 0.8 }), 0.4, 5));

        // Viernes: el móvil se reparte en cuatro, uno por músico, cada uno con lo suyo
        const D = segun(0.93, 0.6), SITIOS: { x: number; z: number; giro: number }[] = [{ x: -2.12 * D, z: segun(0.42, 0.24), giro: 0.36 }, { x: 0.72 * D, z: 0, giro: -0.12 }, { x: 2.12 * D, z: segun(0.42, 0.24), giro: -0.36 }];
        grupo.forEach((t, i) => {
            const m = movil(guarda(new MeshBasicMaterial({ map: t, toneMapped: false }))), a = SITIOS[i]; otros.push(m); escena.add(m);
            sale(3, 0.12 + (i === 1 ? 0 : 0.12), 0.95, [m], u => {
                const e = llega(u, 0.8);
                m.position.set(principal.position.x + (a.x - principal.position.x) * e, principal.position.y + Math.sin(tiempo * 0.9 + i * 2) * 0.02, principal.position.z - 0.3 * (1 - e) + a.z * e);
                m.rotation.set(0, principal.rotation.y + (a.giro - principal.rotation.y) * e, -0.05 * Math.sin(Math.PI * Math.min(1, u)) * Math.sign(a.x));
                m.scale.setScalar(principal.scale.x * (0.9 + 0.1 * Math.min(1, e)));
            });
        });
        ([['cantante', -2.12, 1.2], ['guitarrista-2', -0.72, 0.85], ['bajista', 0.72, 0.85], ['baterista', 2.12, 1.2]] as [string, number, number][]).forEach(([n, x, z], i) => {
            const f = recorte(`${FIGURAS}${n}.webp`, (n === 'baterista' ? 0.98 : 1.16) * segun(1, 0.86), { pie: true }), s = pisada(f.ancho * 1.05, 0.3, 0.5);
            f.position.set(x * D, SUELO, z); s.position.set(x * D, SUELO + 0.006, z - 0.02); escena.add(f, s);
            sale(3, 0.55 + i * 0.09, 0.6, [f, s], brota(f));
        });
        const set = recorte(`${FOTOS}set.webp`, 2.06, { papel: true }); escena.add(set);
        comba(set, (x, y) => 0.09 * x * x - 0.06 * Math.pow(y / 2.06 - 0.5, 2));
        sale(3, 0.3, 1, [set], vuela(set, [195, 400, 300, 424], set.ancho * 0.92, { pos: [0, segun(1.62, 1.22), 0.35], giro: [-0.06, 0, -0.035], talla: segun(1, 0.98) }, 0.6, 7));

        // Sábado: cae el pase, colgado de su cinta, y se balancea
        const cuelga = new Group(), pase = recorte(`${FOTOS}pase.webp`, 2.92, { brilla: true }), cinta = hojas.get('/images/muro/cinta-pase.webp')!.t;
        const LC = 0.6, HC = LC * 844 / 258, B = 2.1;
        const tela = (alto: number, v: [number, number]) => { const g = guarda(new PlaneGeometry(LC, alto)), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, v[0] + uv.getY(i) * (v[1] - v[0])); const m = new Mesh(g, guarda(new MeshBasicMaterial({ map: cinta, transparent: true, alphaTest: 0.03, toneMapped: false }))); return m; };
        const abajo = tela(HC, [0, 1]), arriba = tela(4, [0.93, 0.999]);
        pase.position.y = -B - 1.42; abajo.position.y = -B + HC / 2 - 0.16; arriba.position.y = -B + HC + 1.83; abajo.position.z = 0.01; arriba.position.z = 0.008;
        const plastico = new Mesh(guarda(lamina(pase.ancho * 0.985, pase.alto * 0.99, 0.13)), reflejo); plastico.position.set(0, pase.position.y, 0.012);
        cuelga.add(pase, abajo, arriba, plastico); escena.add(cuelga);
        let angulo = 0, va = 0, vira = 0, vv = 0;
        sale(4, 0.25, 0.85, [cuelga], (t, dt) => {
            const e = llega(t, 0.7);
            if (t < 0.06) { angulo = 0.34; va = 0; vira = 0.9; vv = 0; }
            va += (-angulo * 12 - va * 1.15) * dt; angulo += va * dt; vv += (-vira * 9 - vv * 1.7) * dt; vira += vv * dt;
            cuelga.position.set(...segun<V3>([-1.05, 3.55, 1.3], [-0.66, 3.04, 1.1])); cuelga.position.y += (1 - e) * 5; cuelga.scale.setScalar(segun(1, 0.84));
            cuelga.rotation.set(0, vira + 0.1 + Math.sin(tiempo * 0.8) * 0.05, angulo + Math.sin(tiempo * 0.9) * 0.012);
        });
        return { golpea: () => { golpe = 1; } };
    }
    let mesa: ReturnType<typeof monta> | null = null;

    // ── Cargar ──
    let fuera = false;
    const LADO = chico ? 585 : 780;
    async function trae(url: string) { const i = await foto(url); if (!hojas.has(url)) hojas.set(url, { t: textura(i), medida: [i.naturalWidth, i.naturalHeight] }); }
    async function pantallaDe(nombre: string, hora: string, tinta: string, conSin = true) {
        const [llena, sin] = await Promise.all([foto(`${FOTOS}${nombre}.webp`), conSin ? foto(`${FOTOS}${nombre}-sin.webp`) : null]);
        const haz = (parche: HTMLImageElement | null) => {
            const [c, x] = nuevoLienzo(LADO, Math.round(LADO * 844 / 390)); x.scale(LADO / 390, LADO / 390);
            x.drawImage(llena, 0, 0, 390, 844);
            if (parche) x.drawImage(parche, ...medidas[nombre].sin);
            barraDeEstado(x, hora, tinta);
            return textura(c);
        };
        const t = haz(null);
        return { llena: t, sin: sin ? haz(sin) : t };
    }
    const lista = (async () => {
        await Promise.allSettled([document.fonts?.load('700 17px Inter')]);
        const recortes = [
            ...['nota', 'falta', 'retrato-1', 'retrato-2', 'retrato-3', 'trato', 'sello', 'papel-nora', 'set', 'pase'].map(n => `${FOTOS}${n}.webp`),
            ...['altavoz', 'baterista', 'guitarrista-2', 'cantante', 'bajista'].map(n => `${FIGURAS}${n}.webp`),
            ...['furgo', 'llanta', 'cipreses', 'pino', 'mata', 'mata-flor', 'hierba'].map(n => `${MUNDO}${n}.webp`), '/images/muro/cinta-pase.webp',
        ];
        const oscuro = '#14110D', claro = '#FCF9F2';
        const [ps, voz, bajo, bateria, logo] = await Promise.all([
            Promise.all([pantallaDe('martes', '12:10', oscuro), pantallaDe('miercoles', '19:20', oscuro), pantallaDe('jueves', '11:14', oscuro), pantallaDe('viernes', '18:40', oscuro, false), pantallaDe('sabado', '17:40', claro)]),
            pantallaDe('viernes-voz', '18:40', claro, false), pantallaDe('viernes-bajo', '18:40', claro, false), pantallaDe('viernes-bateria', '18:40', claro, false),
            foto('/logo-musikeeo.png?v=6'), ...recortes.map(trae),
        ]);
        if (fuera) return;
        pantallas = ps;
        // De la marca, solo la «m»: lo negro se queda y el amarillo se quita
        const [c, x] = nuevoLienzo(256); x.drawImage(logo, 0, 0, 256, 256);
        const d = x.getImageData(0, 0, 256, 256);
        for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = d.data[i + 3] * limita(1 - (d.data[i] - 30) / 170, 0, 1);
        x.putImageData(d, 0, 0); marcaM.map = textura(c); marcaM.needsUpdate = true;
        mesa = monta([voz.llena, bajo.llena, bateria.llena]);
        ponPantalla(actual, true);
        pintor.compile(escena, camara);
    })();

    // ── Moverse ──
    let W = 1, H = 1, mx = 0, my = 0, smx = 0, smy = 0, mano = 0, vMano = 0, cogido = false, entrada = 0, sEntrada = 0, temblor = 0;
    const pose = { pos: new Vector3(...poses[0].pos), giro: new Vector3(...poses[0].giro), talla: 1, vGiro: 0 };

    function ponPantalla(n: number, ya = false) {
        const p = pantallas[n]; if (!p) return;
        uniformes.antes.value = uniformes.sin.value ?? p.llena; uniformes.llena.value = p.llena; uniformes.sin.value = p.sin;
        uniformes.paso.value = ya ? 1 : 0; uniformes.fuera.value = 0;
    }
    function mide() {
        const r = lienzo.getBoundingClientRect(), h = hueco.getBoundingClientRect();
        W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
        const tope = Math.sqrt(4_200_000 / (W * H));
        pintor.setPixelRatio(opciones.pixeles ?? Math.min(window.devicePixelRatio || 1, chico ? 2 : 1.75, tope));
        pintor.setSize(W, H, false);
        // El hueco manda: el móvil cabe en él y su centro es el centro de la escena
        const alto = Math.min(h.height, h.width / marca.abre * marca.vista), cx = h.left + h.width / 2 - r.left, cy = h.top + h.height / 2 - r.top - marca.sube * alto / marca.vista;
        camara.fov = 2 * Math.atan(marca.vista / 2 / lejos * H / alto) * 360 / TAU;
        camara.aspect = W / H;
        camara.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
        camara.updateProjectionMatrix();
    }

    const PASO = 0.42;     // lo que tarda una pantalla en empujar a la otra
    function mueve(dt: number) {
        tiempo += dt;
        if (activa) reloj += dt;
        smx = hacia(smx, mx, 4, dt); smy = hacia(smy, my, 4, dt);
        sEntrada = hacia(sEntrada, entrada, 9, dt);
        if (!cogido) { vMano += (-mano * 34 - vMano * 7.5) * dt; mano += vMano * dt; }
        temblor = hacia(temblor, 0, 8, dt);
        const a = poses[actual], k = 5.2;
        pose.pos.set(hacia(pose.pos.x, a.pos[0], k, dt), hacia(pose.pos.y, a.pos[1], k, dt), hacia(pose.pos.z, a.pos[2], k, dt));
        // El giro lleva muelle: se pasa y vuelve
        pose.vGiro += ((a.giro[1] - pose.giro.y) * 58 - pose.vGiro * 11) * dt; pose.giro.y += pose.vGiro * dt;
        pose.giro.z = hacia(pose.giro.z, a.giro[2], k, dt); pose.talla = hacia(pose.talla, a.talla, k, dt);
        noche = hacia(noche, actual === 4 ? 1 : 0, 3.4, dt);

        uniformes.paso.value = limita(uniformes.paso.value + dt / PASO, 0, 1);
        const listo = reloj - PASO * 0.8;
        uniformes.fuera.value = hacia(uniformes.fuera.value, listo > 0 ? 1 : 0, 26, dt);
        for (const p of piezas) {
            const antes = p.t;
            p.t = limita(p.dia === actual && activa ? (listo > p.retraso ? p.t + dt / p.dura : p.t) : p.t - dt / 0.3, 0, 1);
            if (antes < 1 && p.t === 1 && p.dia === 2 && p.dura === 0.62) { mesa?.golpea(); temblor = 1; }
        }
    }
    const tono = new Color();
    function coloca(dt: number) {
        camara.position.set(base.x + smx * 0.62, base.y - smy * 0.34, base.z); camara.lookAt(mira);
        const vuelta = (1 - suave(sEntrada)) * (Math.PI + 0.35), t = temblor * Math.sin(tiempo * 62);
        principal.position.set(pose.pos.x + t * 0.02, pose.pos.y + Math.sin(tiempo * 0.8) * 0.022 - (1 - sEntrada) * 0.25, pose.pos.z);
        principal.rotation.set(-smy * 0.035 + t * 0.008, pose.giro.y - vuelta + mano + smx * 0.1, pose.giro.z + t * 0.014);
        principal.scale.setScalar(pose.talla);
        principal.updateMatrixWorld();
        bajoMovil.position.x = pose.pos.x; bajoMovil.position.z = pose.pos.z + 0.1; bajoMovil.scale.set(2.7 * pose.talla, 1, 1.3 * pose.talla);
        for (const p of piezas) {
            const si = p.t > 0.0005;
            p.objetos.forEach(o => { o.visible = si; });
            if (si) p.pon(p.t, dt);
        }
        // De noche se apaga la luz: queda la pantalla y lo que cuelga delante
        cielo.intensity = 0.42 - noche * 0.3; sol.intensity = 1.95 - noche * 1.35; escena.environmentIntensity = 1 - noche * 0.55;
        tono.setScalar(1 - noche * 0.35); apagables.forEach(m => m.color.copy(tono));
        sueloMate.opacity = 0.12 * (1 - noche); (bajoMovil.material as MeshBasicMaterial).opacity = 0.34 + noche * 0.3;
    }

    let marco = 0, antes = 0, parada = true, empezada = false;
    const vuelta = (t: number) => {
        marco = requestAnimationFrame(vuelta);
        const dt = Math.min(0.05, (t - antes) / 1000 || 0.016); antes = t;
        if (!mesa) return;
        mueve(dt); coloca(dt); pintor.render(escena, camara);
        if (!empezada) { empezada = true; avisos.alEmpezar?.(); }
    };
    const pausa = (si: boolean) => {
        if (si === parada) return;
        parada = si;
        if (si) cancelAnimationFrame(marco); else { antes = performance.now(); marco = requestAnimationFrame(vuelta); }
    };
    const ojo = new ResizeObserver(() => { mide(); if (parada && mesa) { coloca(0); pintor.render(escena, camara); } });
    mide(); ojo.observe(lienzo); ojo.observe(hueco);
    if (!opciones.quieta) pausa(false);

    const cambia = (n: number) => {
        if (n === actual) return;
        uniformes.sentido.value = n > actual ? 1 : -1;
        actual = n; reloj = 0; ponPantalla(n);
    };
    return {
        lista,
        dia: cambia,
        entra: p => { entrada = p; const si = p > 0.72; if (si !== activa) { activa = si; reloj = 0; if (!si) uniformes.fuera.value = 0; } },
        puntero: (x, y) => { mx = x; my = y; },
        empuja: dx => { cogido = true; const d = dx * 0.0075; mano += d; vMano = d * 45; },
        suelta: () => { cogido = false; vMano = limita(vMano, -9, 9); },
        pausa,
        pinta: (n, segundos = 6) => {
            // De cero y a pasos fijos: siempre sale la misma foto
            actual = n; reloj = 0; tiempo = 0; activa = true; entrada = sEntrada = 1; noche = n === 4 ? 1 : 0; temblor = 0; mano = 0;
            const a = poses[n]; pose.pos.set(...a.pos); pose.giro.set(...a.giro); pose.vGiro = 0; pose.talla = a.talla;
            piezas.forEach(p => { p.t = 0; }); ponPantalla(n, true);
            for (let i = 0; i < Math.round(segundos * 60); i++) { mueve(1 / 60); if (n === 4 || n === 2 || i % 30 === 0) coloca(1 / 60); }
            coloca(0); pintor.render(escena, camara);
        },
        destruye: () => {
            fuera = true; pausa(true); ojo.disconnect();
            sueltas.forEach(x => x.dispose()); texturas.forEach(t => t.dispose());
            entorno.dispose(); fabrica.dispose(); pintor.dispose(); pintor.forceContextLoss();
        },
    };
}
