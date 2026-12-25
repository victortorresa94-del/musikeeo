import {
    AdditiveBlending, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshBasicMaterial,
    MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Euler,
    Scene, ShaderMaterial, ShadowMaterial, Shape, ShapeGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
    type BufferGeometry, type Material, type Object3D, type Texture,
} from 'three';
import guardadas from '../../config/webMovil.json';
import { estudio, hacia, lienzo as nuevoLienzo, limita, mancha, tira } from './taller3d';

// «Un bolo, de martes a sábado»: el móvil de la portada, en 3D. Enseña la app de verdad (las capturas
// las saca scripts/web/pantallas.ts) y cada día se sale de la pantalla lo que toca: las burbujas del
// inicio, los tres bajistas, el trato, el set y la boda con la furgoneta en la puerta. Todo se modela
// aquí. Sin React: el componente le da un lienzo, le dice dónde va el móvil y en qué día está.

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
    { pos: [0.32, 0, -0.7], giro: [0, -0.34, 0], talla: 0.98 },
    { pos: [-1.02, 0.1, -0.75], giro: [0, 0.36, 0], talla: 0.96 },
    { pos: [0.5, 0, -0.55], giro: [0, -0.3, 0.02], talla: 1 },
    { pos: [-0.67, -0.88, 0], giro: [0, 0.12, 0], talla: 0.59 },
    { pos: [1.02, 0, -0.95], giro: [0, -0.36, 0], talla: 0.98 },
];
const POSES_ESTRECHO: Pose[] = [
    { pos: [0, 0, -0.7], giro: [0, -0.2, 0], talla: 0.94 },
    { pos: [-0.3, 0.16, -1], giro: [0, 0.26, 0], talla: 0.92 },
    { pos: [0.4, 0, -0.55], giro: [0, -0.24, 0.02], talla: 1 },
    { pos: [-0.43, -0.98, 0], giro: [0, 0.1, 0], talla: 0.48 },
    { pos: [0.42, 0.1, -0.95], giro: [0, -0.3, 0], talla: 1 },
];
/** Las burbujas, en el orden de la app: nombre, objeto, lo que mide, a qué altura va y [dónde acaba, talla] en cada encuadre */
const OBJETOS = '/images/3d/';
const BURBUJAS: [string, string, number, number, [V3, number], [V3, number]][] = [
    ['Bolos', `${OBJETOS}bolos.webp`, 0.62, 0.13, [[-1.72, 1.2, 0.7], 1.12], [[-0.95, 0.5, 0.7], 0.84]],
    ['Músicos', `${FIGURAS}saxofonista.webp`, 0.76, 0.22, [[-0.98, -0.42, 1.75], 1.5], [[-0.62, -0.72, 1.5], 1.16]],
    ['Bandas', `${OBJETOS}banda.webp`, 0.6, 0.12, [[1.92, 1.0, 0.2], 1.12], [[1, 0.56, 0.6], 0.84]],
    ['Sonido', `${OBJETOS}altavoz.webp`, 0.6, 0.13, [[-2.02, -0.86, 0.9], 0.86], [[-1.22, -1.66, 0.9], 0.62]],
    ['Equipo', `${OBJETOS}guitarra.webp`, 0.7, 0.15, [[0.52, -1.36, 1.8], 1.02], [[0.62, -1.42, 1.4], 0.84]],
    ['Locales', `${OBJETOS}escenario.webp`, 0.5, 0.1, [[1.72, -0.5, 1.15], 1.08], [[1.06, -0.46, 1], 0.8]],
    ['Lo que sea', `${OBJETOS}microfono.webp`, 0.66, 0.14, [[2.24, -1.72, 0.5], 0.8], [[-0.26, -1.98, 1.2], 0.6]],
];
/** Los tres bajistas: su figura y [dónde acaba su ficha, girada, talla] en cada encuadre */
const FICHAS: [string, [V3, V3, number], [V3, V3, number]][] = [
    [`${FIGURAS}bajista-3.webp`, [[0.5, 1.24, 0.5], [0, -0.04, 0.05], 0.84], [[-0.94, 0.88, 0.5], [0, 0.06, 0.05], 0.7]],
    [`${FIGURAS}bajista.webp`, [[1.12, -0.5, 1.6], [0, -0.1, -0.015], 1.14], [[0.02, -0.5, 1.4], [0, 0, -0.015], 0.94]],
    [`${FIGURAS}bajista-2.webp`, [[2.02, 1.06, 0.4], [0, -0.16, -0.05], 0.84], [[1.12, 1, 0.4], [0, -0.1, -0.05], 0.7]],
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

/** Un nombre escrito en un lienzo, con la letra de la app: [el lienzo, lo que mide de ancho por cada uno de alto] */
function rotulo(texto: string, tinta = '#0E0E11', visto = false): [HTMLCanvasElement, number] {
    const letra = '700 72px -apple-system, Inter, sans-serif', mide = nuevoLienzo(8)[1]; mide.font = letra; mide.letterSpacing = '-2px';
    const signo = visto ? 78 : 0, W = Math.ceil(mide.measureText(texto).width) + signo + 12, H = 96, [c, x] = nuevoLienzo(W, H);
    x.font = letra; x.letterSpacing = '-2px'; x.textBaseline = 'middle'; x.fillStyle = x.strokeStyle = tinta;
    if (visto) { x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(12, 49); x.lineTo(31, 67); x.lineTo(60, 30); x.stroke(); }
    x.fillText(texto, signo + 6, 51);
    return [c, W / H];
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
    const borron = mancha(); texturas.push(borron);

    // ── Figuras y objetos recortados ──
    const hojas = new Map<string, { t: Texture; medida: [number, number] }>();
    /** Van sin luz, que ya la traen pintada. `pie`: se planta por abajo */
    const recorte = (url: string, alto: number, o: { pie?: boolean; sombra?: boolean } = {}) => {
        const { t, medida: [w, h] } = hojas.get(url)!, ancho = alto * w / h, g = guarda(new PlaneGeometry(ancho, alto));
        if (o.pie) g.translate(0, alto / 2, 0);
        const malla = new Mesh(g, guarda(new MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.03, side: DoubleSide, toneMapped: false })));
        if (o.sombra !== false) { malla.castShadow = true; malla.customDepthMaterial = guarda(new MeshDepthMaterial({ map: t, alphaTest: 0.5, side: DoubleSide })); }
        return Object.assign(malla, { ancho, alto });
    };
    const sombraEn = guarda(new PlaneGeometry(1, 1)); sombraEn.rotateX(-Math.PI / 2);
    const pisada = (ancho: number, fondo: number, fuerza = 0.4) => {
        const m = new Mesh(sombraEn, guarda(new MeshBasicMaterial({ map: borron, transparent: true, opacity: fuerza, depthWrite: false, color: '#1d140a' })));
        m.scale.set(ancho, 1, fondo); m.renderOrder = -1;
        return m;
    };

    // ── Piezas de la app con cuerpo: tarjetas, burbujas y pastillas ──
    /** Un poco de luz propia, para que el color sea el de la app y no el de la tarde */
    const esmalte = (color: string, tinte: [number, number, number] = [1, 1, 1], luz = 0.16) => { const m = guarda(new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: luz, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.8 })); m.color.multiply(new Color(...tinte)); return m; };
    const blanco = esmalte('#FFFFFF', [0.84, 0.87, 0.95], 0.33), menta = esmalte('#B9EBC8', [0.9, 0.93, 1], 0.2), oro = esmalte('#FFD60A', [0.6, 0.6, 0.6], 0.34);
    oro.toneMapped = false;     // el amarillo de la marca, tal cual
    const enSombra = guarda(new ShadowMaterial({ opacity: 0.24, color: '#120a02' }));
    const encima = (t: Texture, w: number, h: number, z: number) => { const m = new Mesh(guarda(new PlaneGeometry(w, h)), guarda(new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }))); m.position.z = z; return m; };
    const letrero = (texto: string, alto: number, z: number, tinta?: string, visto?: boolean) => { const [c, r] = rotulo(texto, tinta, visto); return encima(textura(c), alto * r, alto, z); };
    /** Una captura encima de una losa. `margen`, lo que la losa sobresale; `radio`, sus esquinas (sin decirlo, una pastilla) */
    const tarjeta = (url: string, ancho: number, o: { margen?: [number, number]; radio?: number; fondo?: number; de?: Material } = {}) => {
        const { t, medida: [w, h] } = hojas.get(url)!, alto = ancho * h / w, [mx, my] = o.margen ?? [0, 0], W = ancho + mx * 2, H = alto + my * 2, F = o.fondo ?? 0.1;
        const g = new Group(), cuerpo = new Mesh(guarda(losa(W, H, o.radio ?? H / 2 - 0.001, F, 0.026)), o.de ?? blanco), sombra = new Mesh(guarda(new PlaneGeometry(W * 0.98, H * 0.98)), enSombra);
        cuerpo.castShadow = true; sombra.receiveShadow = true; sombra.position.z = F / 2 + 0.006;
        g.add(cuerpo, encima(t, ancho, alto, F / 2 + 0.003), sombra);
        return Object.assign(g, { ancho: W, alto: H, cara: F / 2 });
    };

    // ── El móvil ──
    const cuerpo = guarda(losa(ANCHO, ALTO, RADIO, GRUESO, 0.06)), frente = guarda(lamina(ANCHO - 0.07, ALTO - 0.07, RADIO - 0.035)), cristal = guarda(lamina(390 * PX, 844 * PX, 0.262));
    const amarillo = guarda(new MeshPhysicalMaterial({ color: '#FFD000', roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.72 }));
    const negro = guarda(new MeshStandardMaterial({ color: '#08080a', roughness: 0.3 }));
    // Solo el reflejo: suma luz donde el cristal ve una ventana del estudio
    const reflejo = guarda(new MeshStandardMaterial({ color: '#000000', roughness: 0.16, metalness: 0, transparent: true, blending: AdditiveBlending, depthWrite: false, envMapIntensity: 0.75 }));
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
    const piso = new Mesh(guarda(new PlaneGeometry(40, 24)), guarda(new ShadowMaterial({ opacity: 0.12, color: '#3d2606' })));
    piso.rotation.x = -Math.PI / 2; piso.position.y = SUELO; piso.receiveShadow = true;
    const bajoMovil = pisada(3, 1.5, 0.34); bajoMovil.position.y = SUELO + 0.004;
    escena.add(piso, bajoMovil);

    // ── Lo que sale cada día ──
    interface Pieza { dia: number; retraso: number; dura: number; t: number; objetos: Object3D[]; pon: (t: number, dt: number) => void }
    const piezas: Pieza[] = [];
    let reloj = 0, tiempo = 0, actual = 0, activa = false;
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

    /** Aquí se montan los cinco días, cuando ya están las fotos */
    function monta(grupo: Texture[]) {
        // Martes: las burbujas del inicio saltan de la pantalla. La de los músicos, la primera
        const redonda = guarda(losa(1, 1, 0.5, 0.17, 0.055));
        const burbuja = (nombre: string, url: string, alto: number, y: number) => {
            const g = new Group(), c = new Mesh(redonda, blanco), s = new Mesh(guarda(new CircleGeometry(0.49, 48)), enSombra), o = recorte(url, alto), n = letrero(nombre, 0.148, 0.09);
            c.castShadow = true; s.receiveShadow = true; s.position.z = 0.088; o.position.set(0, y, 0.24); n.position.y = -0.3;
            g.add(c, s, o, n); return g;
        };
        BURBUJAS.forEach(([nombre, url, alto, y, ancho, chico], i) => {
            const b = burbuja(nombre, url, alto, y), [pos, talla] = segun(ancho, chico); escena.add(b);
            sale(0, 0.05 + (i === 1 ? 0 : 0.1 + i * 0.05), 1, [b], vuela(b, medidas.martes.piezas[`burbuja${i}`], 1, { pos, giro: [-0.05, pos[0] * -0.06, 0], talla }, 0.8, i * 1.3));
        });

        // Miércoles: los tres bajistas, cada uno asomando de su ficha, y la pregunta que les llega a la vez
        const boton3 = guarda(losa(0.31, 0.31, 0.154, 0.08, 0.03));
        FICHAS.forEach(([url, ancho, chico], i) => {
            const t = tarjeta(`${FOTOS}bajista-${i}.webp`, 1.24, { margen: [0.09, 0.09], radio: 0.21 }), techo = t.alto / 2 - 0.09, f = recorte(url, 1.4, { pie: true });
            f.position.set(0, techo - 1.21, t.cara + 0.13);
            const ok = new Group(), v = letrero('', 0.19, 0.045, '#14110D', true); v.position.x = 0.015; ok.add(new Mesh(boton3, oro), v); ok.children[0].castShadow = true;
            ok.position.set(0.44, techo - 1.06, t.cara + 0.2); t.add(f, ok); escena.add(t);
            const [pos, giro, talla] = segun(ancho, chico);
            sale(1, 0.08 + i * 0.13, 0.95, [t], vuela(t, medidas.miercoles.piezas[`ficha${i}`], t.ancho * 0.94, { pos, giro, talla }, 0.8, 2 + i));
        });
        const pregunta = tarjeta(`${FOTOS}preguntar.webp`, 1.62, { margen: [0.02, 0], fondo: 0.13, de: oro }); escena.add(pregunta);
        sale(1, 0.75, 0.8, [pregunta], vuela(pregunta, medidas.miercoles.piezas.preguntar, pregunta.ancho, segun({ pos: [1.12, -1.82, 2.05] as V3, giro: [-0.06, -0.06, 0] as V3, talla: 1.16 }, { pos: [0.02, -1.72, 1.7], giro: [-0.06, 0, 0], talla: 0.96 }), 0.5, 5));

        // Jueves: el trato sale del chat, y encima le cae el «Trato hecho»
        const trato = new Group(), hoja = tarjeta(`${FOTOS}trato.webp`, 1.92, { radio: 0.19 }); trato.add(hoja); escena.add(trato);
        let golpe = 0;
        const saleTrato = vuela(trato, medidas.jueves.piezas.propuesta, hoja.ancho, segun({ pos: [-1.02, 0.18, 1.2] as V3, giro: [-0.03, 0.16, 0.03] as V3, talla: 1.08 }, { pos: [-0.62, 0.5, 1.2], giro: [-0.03, 0.12, 0.03], talla: 0.9 }), 0.6, 3);
        sale(2, 0, 1.05, [trato], (t, dt) => { saleTrato(t); golpe = hacia(golpe, 0, 7, dt); trato.rotateX(-golpe * 0.07); trato.position.z -= golpe * 0.12; });
        const hecho = new Group(), letras = letrero('Trato hecho', 0.27, 0.075, '#14532D', true), pastilla = new Mesh(guarda(losa(1.74, 0.52, 0.259, 0.14, 0.05)), menta); pastilla.castShadow = true; hecho.add(pastilla, letras); trato.add(hecho);
        const h = medidas.jueves.piezas.hecho, FIN: V3 = [0.42, -hoja.alto / 2 + 0.06, 0.2];
        sale(2, 1.05, 0.62, [hecho], t => {
            // Sube despacio desde el chat y baja de golpe
            const u = t < 0.55 ? 0.62 * frena(t / 0.55) : 0.62 + 0.38 * Math.pow((t - 0.55) / 0.45, 2.6);
            trato.updateMatrixWorld();
            trato.worldToLocal(principal.localToWorld(v0.set(enX(h[0]), enY(h[1]), CARA + 0.03)));
            hecho.position.lerpVectors(v0, v1.set(...FIN), u); hecho.position.z += Math.sin(Math.PI * u) * 1.15;
            hecho.rotation.set(0, 0, 0.05 * u); hecho.scale.setScalar(0.8 + 0.2 * u + Math.sin(Math.PI * u) * 0.45);
        });
        const nora = recorte(`${FIGURAS}bajista.webp`, 2.1, { pie: true }), [xN, tN] = segun([1.95, 1], [1.12, 0.86]), bajoNora = pisada(1.05 * tN, 0.42, 0.5);
        nora.position.set(xN, SUELO, 1.25); bajoNora.position.set(xN, SUELO + 0.006, 1.23); escena.add(nora, bajoNora);
        sale(2, 0.35, 0.7, [nora, bajoNora], brota(nora, tN));
        const dice = tarjeta(`${FOTOS}globo.webp`, 1.5, { margen: [0.02, 0.02], radio: 0.17, fondo: 0.09 }); escena.add(dice);
        sale(2, 0.6, 0.85, [dice], vuela(dice, medidas.jueves.piezas.globo, dice.ancho, segun({ pos: [1.82, 0.28, 1.4] as V3, giro: [0, -0.12, -0.02] as V3, talla: 1 }, { pos: [0.92, -0.28, 1.55], giro: [0, -0.05, -0.02], talla: 0.82 }), 0.4, 5));

        // Viernes: el móvil se reparte en cuatro, uno por músico, cada uno con lo suyo, y detrás la lista
        const D = segun(0.93, 0.6), SITIOS: { x: number; z: number; giro: number }[] = [{ x: -2.12 * D, z: segun(0.42, 0.24), giro: 0.36 }, { x: 0.72 * D, z: 0, giro: -0.12 }, { x: 2.12 * D, z: segun(0.42, 0.24), giro: -0.36 }];
        grupo.forEach((t, i) => {
            const m = movil(guarda(new MeshBasicMaterial({ map: t, toneMapped: false }))), a = SITIOS[i]; escena.add(m);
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
        const set = tarjeta(`${FOTOS}set.webp`, 1.86, { radio: 0.19 }); escena.add(set);
        sale(3, 0.3, 1, [set], vuela(set, [195, 400, 358, 424], set.ancho, segun({ pos: [0, 1.42, 0.1] as V3, giro: [-0.04, 0, 0] as V3, talla: 1.06 }, { pos: [0, 1.12, 0.1], giro: [-0.04, 0, 0], talla: 1.04 }), 0.6, 7));

        // Sábado: la boda sale de la pantalla con su sitio entero, y la furgoneta llega y frena delante
        const boda = recorte(`${MUNDO}boda.webp`, 2.06), SITIO = segun<V3>([-0.74, -0.92, 0.7], [-0.18, -0.98, 0.9]), tB = segun(1.12, 0.92); escena.add(boda);
        sale(4, 0, 1.1, [boda], vuela(boda, medidas.sabado.piezas.sitio, boda.ancho, { pos: SITIO, giro: [0, 0, 0], talla: tB }, 0.7, 1));
        const bajoBoda = pisada(boda.ancho * tB * 1.02, 1.2, 0.5); bajoBoda.position.set(SITIO[0], SUELO + 0.006, SITIO[2]); escena.add(bajoBoda);
        sale(4, 0.45, 0.7, [bajoBoda], t => { (bajoBoda.material as MeshBasicMaterial).opacity = 0.5 * t; });
        const furgo = new Group(), chapa = recorte(`${MUNDO}furgo.webp`, 0.98, { pie: true }), F = chapa.ancho, llanta = guarda(new MeshBasicMaterial({ map: hojas.get(`${MUNDO}llanta.webp`)!.t, transparent: true, toneMapped: false }));
        const llantas = [[0.19182, 0.8731], [0.76168, 0.8765]].map(([x, y]) => { const l = new Mesh(guarda(new CircleGeometry(F * 0.0424, 32)), llanta); l.position.set((x - 0.5) * F, (1 - y) * 0.98, 0.004); return l; });
        const bajoFurgo = pisada(F * 1.02, 0.42, 0.62); bajoFurgo.position.set(0.02, 0.012, -0.02);
        furgo.add(chapa, ...llantas, bajoFurgo); escena.add(furgo);
        const PARA = segun<V3>([-0.95, SUELO + 0.004, 2.1], [-0.52, SUELO + 0.004, 2]), tF = segun(1.16, 0.92);
        sale(4, 0.35, 1.7, [furgo], t => {
            const x = -(1 - frena(t)) * 5;
            furgo.position.set(PARA[0] + x, PARA[1], PARA[2]); furgo.scale.setScalar(tF);
            // Al frenar clava el morro, y luego vibra al ralentí
            furgo.rotation.z = -0.045 * Math.sin(Math.PI * limita((t - 0.55) / 0.45, 0, 1)) * (t < 1 ? 1 : 0);
            chapa.position.y = t >= 1 ? Math.sin(tiempo * 38) * 0.0018 : 0;
            llantas.forEach(l => { l.rotation.z = -x / (F * 0.0427) * 0.62; });
        });
        const falta = tarjeta(`${FOTOS}falta.webp`, 1.72, { margen: [0.05, 0.02], fondo: 0.14, de: menta }); escena.add(falta);
        sale(4, 0.7, 0.85, [falta], vuela(falta, medidas.sabado.piezas.falta, falta.ancho, segun({ pos: [1.36, 0.02, 1.35] as V3, giro: [0, -0.16, 0.02] as V3, talla: 1.14 }, { pos: [0.64, 0.06, 1.25], giro: [0, -0.08, 0.02], talla: 1 }), 0.5, 4));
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
            ...['bajista-0', 'bajista-1', 'bajista-2', 'preguntar', 'trato', 'globo', 'set', 'falta'].map(n => `${FOTOS}${n}.webp`),
            ...BURBUJAS.map(b => b[1]), ...FICHAS.map(f => f[0]), ...['baterista', 'guitarrista-2', 'cantante'].map(n => `${FIGURAS}${n}.webp`),
            ...['boda', 'furgo', 'llanta'].map(n => `${MUNDO}${n}.webp`),
        ];
        const oscuro = '#14110D', claro = '#FCF9F2';
        const [ps, voz, bajo, bateria, logo] = await Promise.all([
            Promise.all([pantallaDe('martes', '12:10', oscuro), pantallaDe('miercoles', '19:20', oscuro), pantallaDe('jueves', '11:14', oscuro), pantallaDe('viernes', '18:40', oscuro, false), pantallaDe('sabado', '17:40', oscuro)]),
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

        uniformes.paso.value = limita(uniformes.paso.value + dt / PASO, 0, 1);
        const listo = reloj - PASO * 0.8;
        uniformes.fuera.value = hacia(uniformes.fuera.value, listo > 0 ? 1 : 0, 26, dt);
        for (const p of piezas) {
            const antes = p.t;
            p.t = limita(p.dia === actual && activa ? (listo > p.retraso ? p.t + dt / p.dura : p.t) : p.t - dt / 0.3, 0, 1);
            if (antes < 1 && p.t === 1 && p.dia === 2 && p.dura === 0.62) { mesa?.golpea(); temblor = 1; }
        }
    }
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
            actual = n; reloj = 0; tiempo = 0; activa = true; entrada = sEntrada = 1; temblor = 0; mano = 0;
            const a = poses[n]; pose.pos.set(...a.pos); pose.giro.set(...a.giro); pose.vGiro = 0; pose.talla = a.talla;
            piezas.forEach(p => { p.t = 0; }); ponPantalla(n, true);
            for (let i = 0; i < Math.round(segundos * 60); i++) { mueve(1 / 60); if (n === 2 || i % 30 === 0) coloca(1 / 60); }
            coloca(0); pintor.render(escena, camara);
        },
        destruye: () => {
            fuera = true; pausa(true); ojo.disconnect();
            sueltas.forEach(x => x.dispose()); texturas.forEach(t => t.dispose());
            entorno.dispose(); fabrica.dispose(); pintor.dispose(); pintor.forceContextLoss();
        },
    };
}
