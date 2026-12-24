import {
    BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, FrontSide,
    BoxGeometry, BackSide, Group, HemisphereLight, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
    Object3D, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, ShadowMaterial, Shape, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer,
    type Texture,
} from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Color as ColorPlato, Plato } from './platos';

// La cinta de sushi de la portada, en 3D de verdad: el carril y sus lunas de acero, los platos de
// cerámica y, encima, las figuras. Todo se modela aquí (no hay ningún fichero 3D que bajar). Sin
// React: el componente le da un lienzo y escucha a quién tiene delante.

/** El esmalte de cada plato: el pastel de la app, con más cuerpo para que aguante la luz */
const ESMALTE: Record<ColorPlato, string> = {
    mantequilla: '#F7CE58', cielo: '#8CC7F2', menta: '#8DC7B0', lavanda: '#BBA9F3', melocoton: '#F9AE93', rosa: '#F6A6CC',
};

/** El encuadre está dibujado para una pantalla concreta y se comporta como una foto con
 *  object-fit: cover anclada a una esquina: así el póster (la misma imagen, quieta) encaja con el 3D */
interface Encuadre {
    ancho: number; alto: number;
    camara: [number, number, number]; mira: [number, number, number]; angulo: number;
    curva: [number, number][];      // el recorrido visto desde arriba (x, z), del primer plano al fondo
    foco: number;                   // a qué distancia del principio está el plato protagonista
    vista: number;                  // hasta dónde llega la escena por la derecha: el ancho del póster
    baja: number;                   // cuánto se enseña por debajo del encuadre: sitio para la etiqueta
    lado: number;                   // por dónde cuelga la etiqueta: 0, de frente; 1, a la derecha del plato
}
export const ENCUADRES: Record<'ancho' | 'alto', Encuadre> = {
    ancho: {
        ancho: 1600, alto: 900, camara: [-0.6, 4.2, 14.2], mira: [1.35, 1.42, 0], angulo: 30,
        curva: [[-9.4, 13.4], [-7.6, 9.9], [-5.6, 7.1], [-3.0, 4.8], [0.3, 2.6], [4.4, -0.2], [9.0, -3.8], [14.4, -8.0], [20.6, -12.0], [27.6, -14.6], [35, -16]],
        foco: 11.6, vista: 2160, baja: 26, lado: 0.86,
    },
    alto: {
        ancho: 390, alto: 780, camara: [0.2, 7.0, 13.2], mira: [0.75, 1.75, 0], angulo: 34,
        curva: [[-6.6, 13.6], [-5.0, 9.8], [-2.9, 6.4], [-0.6, 3.6], [1.6, 0.6], [3.5, -2.9], [5.4, -7.2], [7.6, -12.4], [10.4, -19]],
        foco: 13.6, vista: 390, baja: 0, lado: 0.62,
    },
};

export interface Cinta {
    /** Arrastrar con el dedo o el ratón: píxeles de pantalla */
    empuja: (dx: number) => void;
    suelta: () => void;
    puntero: (x: number, y: number) => void;
    /** El sitio de la cinta que hay en ese punto del lienzo, si lleva algo. Los sitios pueden ser más
     *  que los platos de la carta: el plato es `sitio % platos.length` */
    platoEn: (x: number, y: number) => number | null;
    encima: (i: number | null) => void;
    /** Coge el plato: la figura desaparece de la escena (vuelve en la siguiente vuelta) */
    coge: (i: number) => void;
    lleva: (i: number) => void;
    /** Sube la escena tantos píxeles: hace sitio a lo que sale por abajo */
    aparta: (px: number) => void;
    /** Dónde está la figura en la pantalla: para que salga volando desde ahí */
    caja: (i: number) => { x: number; y: number; ancho: number; alto: number };
    pausa: (si: boolean) => void;
    /** Un fotograma en un instante concreto (el póster y las pruebas) */
    pinta: (segundos: number) => void;
    destruye: () => void;
}

interface Avisos {
    alEnfocar?: (sitio: number) => void;
    /** Cada fotograma: por dónde cuelga la etiqueta del plato enfocado */
    alMover?: (x: number, y: number, escala: number, balanceo: number) => void;
    alEmpezar?: () => void;
}

const cierra = (v: number, n: number) => ((v % n) + n) % n;
const limita = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Acercarse a un valor igual de rápido a 60 que a 120 imágenes por segundo */
const hacia = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Un perfil barrido a lo largo de la curva: los laterales de la cinta */
function barrido(puntos: { x: number; z: number; nx: number; nz: number }[], perfil: [number, number][]): BufferGeometry {
    const n = perfil.length, pos: number[] = [], uv: number[] = [], ind: number[] = [];
    let metros = 0;
    puntos.forEach((p, i) => {
        if (i) metros += Math.hypot(p.x - puntos[i - 1].x, p.z - puntos[i - 1].z);
        perfil.forEach(([lado, y], k) => { pos.push(p.x + p.nx * lado, y, p.z + p.nz * lado); uv.push(metros * 0.35, k * 0.37 + y * 2.2); });
        if (i === puntos.length - 1) return;
        for (let k = 0; k < n; k++) {
            const a = i * n + k, b = i * n + (k + 1) % n, c = a + n, d = b + n;
            ind.push(a, b, c, b, d, c);
        }
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(ind);
    // Liso donde la chapa se curva y vivo en las aristas: así el brillo corre por su sitio
    const lisa = toCreasedNormals(g, 0.6);
    g.dispose();
    return lisa;
}

/** El estudio de fotos que se refleja en el acero y en el esmalte: paredes claras, cajas de luz y
 *  unas cuantas tiras negras (sin ellas el acero parece plástico gris) */
function estudio(): Scene {
    const s = new Scene();
    const caja = (w: number, h: number, d: number, x: number, y: number, z: number, luz: number, tono = '#ffffff', dentro = false) => {
        const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(tono).multiplyScalar(luz), side: dentro ? BackSide : FrontSide }));
        m.position.set(x, y, z); s.add(m);
    };
    caja(24, 14, 24, 0, 4, 0, 0.62, '#f3f1ed', true);
    caja(9, 0.2, 5, -3, 10.6, 3, 6.5, '#fff6e6');       // la caja de luz grande, arriba
    caja(0.2, 5, 3, -11.6, 5.5, 5, 5, '#fff1da');       // ventana a la izquierda
    caja(0.2, 5, 1.2, 11.6, 5, 2, 3.4);                 // tira a la derecha
    caja(24, 1.7, 0.2, 0, 3.2, -11.6, 1.5, '#fffaf2');  // el fondo iluminado, que es lo que ve el suelo de la cinta
    caja(24, 0.5, 0.2, 0, 1.6, -11.6, 0.12, '#2a2622');
    caja(24, 0.2, 24, 0, -2.6, 0, 0.8, '#f6f2ea');      // el suelo claro, que es lo que ve la chapa de delante
    caja(24, 0.1, 2.4, 0, -2.4, 3.4, 0.22, '#8f8576');
    caja(24, 0.55, 0.2, 0, 1.5, 11.6, 0.02, '#1c1916');
    caja(24, 0.9, 0.2, 0, -0.9, 11.5, 0.16, '#2a2622');
    caja(9, 1.6, 0.2, -5, 4.2, 11.5, 2.6, '#fff8ec');   // el reflejo largo que recorre la chapa
    caja(0.2, 0.8, 24, -11.5, 1.2, 0, 0.03, '#1c1916');
    caja(0.2, 0.8, 24, 11.5, 0.8, 0, 0.03, '#1c1916');
    return s;
}

/** Acero cepillado: rayas finísimas a lo largo de la chapa */
function cepillado(): CanvasTexture {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const x = c.getContext('2d')!;
    x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    let azar = 7;
    const siguiente = () => (azar = (azar * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) {
        const g = Math.round(96 + siguiente() * 64);
        x.fillStyle = `rgba(${g},${g},${g},0.5)`;
        x.fillRect(siguiente() * 256 - 60, siguiente() * 256, 60 + siguiente() * 260, 0.6 + siguiente() * 0.8);
    }
    const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8;
    return t;
}

/** La mancha oscura y blanda que deja algo apoyado: ancla cada plato a la cinta y cada figura al plato */
function mancha(): CanvasTexture {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.72)'); g.addColorStop(0.8, 'rgba(0,0,0,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
}

export function montaCinta(lienzo: HTMLCanvasElement, platos: Plato[], avisos: Avisos = {}, opciones: { alto?: boolean; pixeles?: number; guarda?: boolean; quieta?: boolean } = {}): Cinta {
    const enc = ENCUADRES[opciones.alto ? 'alto' : 'ancho'];
    const pintor = new WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opciones.guarda });
    pintor.outputColorSpace = SRGBColorSpace;
    pintor.toneMapping = NeutralToneMapping;
    pintor.toneMappingExposure = 0.98;
    pintor.shadowMap.enabled = true;
    pintor.shadowMap.type = PCFShadowMap;
    pintor.setClearColor(0x000000, 0);

    const escena = new Scene();
    const fabrica = new PMREMGenerator(pintor);
    const sala = estudio();
    const entorno = fabrica.fromScene(sala, 0.025);
    escena.environment = entorno.texture;
    sala.traverse(o => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as MeshBasicMaterial).dispose(); } });

    const camara = new PerspectiveCamera(enc.angulo, enc.ancho / enc.alto, 0.5, 80);
    const base = new Vector3(...enc.camara), mira = new Vector3(...enc.mira);
    camara.position.copy(base); camara.lookAt(mira);

    escena.add(new HemisphereLight('#ffffff', '#d9cbb2', 0.3));
    const sol = new DirectionalLight('#fff2dd', 1.9);
    sol.position.set(-7, 12, 9); sol.target.position.set(1, 0, 0);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 1024);
    Object.assign(sol.shadow.camera, { left: -13, right: 24, top: 11, bottom: -12, near: 1, far: 40 });
    sol.shadow.radius = 7; sol.shadow.bias = -0.0022; sol.shadow.normalBias = 0.09;
    escena.add(sol, sol.target);

    // ── El recorrido, medido: a tantos metros del principio, este punto y esta dirección ──
    const curva = new CatmullRomCurve3(enc.curva.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal');
    const N = 420;
    const pasos = curva.getSpacedPoints(N);
    const largo = curva.getLength();
    const tramo = pasos.map((p, i) => {
        const a = pasos[Math.max(0, i - 1)], b = pasos[Math.min(N, i + 1)];
        const tx = b.x - a.x, tz = b.z - a.z, m = Math.hypot(tx, tz) || 1;
        return { x: p.x, z: p.z, nx: -tz / m, nz: tx / m, giro: Math.atan2(-tz, tx) };
    });
    const en = (s: number) => {
        const u = limita(s / largo, 0, 1) * N, i = Math.min(N - 1, Math.floor(u)), r = u - i, a = tramo[i], b = tramo[i + 1];
        return { x: a.x + (b.x - a.x) * r, z: a.z + (b.z - a.z) * r, giro: a.giro + (b.giro - a.giro) * r };
    };

    const punto = new Vector3();

    // ── Acero ──
    const rayas = cepillado(), borron = mancha();
    const acero = new MeshStandardMaterial({ color: '#e2e1de', metalness: 1, roughness: 0.24, bumpMap: rayas, bumpScale: 1.1, side: DoubleSide });
    const aceroMate = new MeshStandardMaterial({ color: '#dad8d4', metalness: 1, roughness: 0.28 });
    const sombraDentro = new MeshStandardMaterial({ color: '#4d4842', metalness: 0.5, roughness: 0.7, side: DoubleSide });
    const MEDIO = 1.16;
    // Cada lateral: labio redondeado arriba y una falda de chapa que baja
    const labio = (s: number): [number, number][] => [
        [s * MEDIO, -0.02], [s * MEDIO, 0.1], [s * (MEDIO + 0.02), 0.135], [s * (MEDIO + 0.06), 0.155], [s * (MEDIO + 0.13), 0.155], [s * (MEDIO + 0.17), 0.135],
        [s * (MEDIO + 0.185), 0.1], [s * (MEDIO + 0.185), 0.07],
        // la falda, un poco abombada: refleja del horizonte al suelo y por eso parece metal
        ...Array.from({ length: 9 }, (_, i): [number, number] => [s * (MEDIO + 0.15 + 0.075 * Math.sin((0.12 + i / 8 * 0.76) * Math.PI)), 0.055 - i / 8 * 0.5]),
        [s * (MEDIO + 0.08), -0.46], [s * (MEDIO + 0.08), -0.02],
    ];
    const cuerpo = new Group();
    for (const s of [-1, 1]) {
        const m = new Mesh(barrido(tramo, s > 0 ? labio(s) : labio(s).reverse()), acero);
        m.castShadow = m.receiveShadow = true; cuerpo.add(m);
    }
    const fondo = new Mesh(barrido(tramo, [[-MEDIO, -0.14], [MEDIO, -0.14], [MEDIO, -0.2], [-MEDIO, -0.2]]), sombraDentro);
    fondo.receiveShadow = true; cuerpo.add(fondo);
    const SUELO = -2.35;
    const pata = new CylinderGeometry(0.34, 0.34, -SUELO - 0.4, 40), pie = new CylinderGeometry(0.44, 0.46, 0.06, 40);
    for (let s = 3.2; s < largo; s += 5.6) {
        const p = en(s);
        const a = new Mesh(pata, aceroMate); a.position.set(p.x, (SUELO - 0.4) / 2, p.z);
        const b = new Mesh(pie, aceroMate); b.position.set(p.x, SUELO + 0.03, p.z);
        a.castShadow = b.castShadow = a.receiveShadow = true; cuerpo.add(a, b);
    }
    escena.add(cuerpo);
    const piso = new Mesh(new PlaneGeometry(80, 60), new ShadowMaterial({ opacity: 0.13, color: '#5a3d10' }));
    piso.rotation.x = -Math.PI / 2; piso.position.y = SUELO; piso.receiveShadow = true; escena.add(piso);

    // Las lunas: las chapas en forma de media luna que hacen de suelo de la cinta
    const PASO = 0.74, RADIO = 1.12;
    const luna = new Shape();
    const corte = Math.acos(PASO / (2 * RADIO));                         // donde se cruzan dos círculos seguidos
    luna.absarc(0, 0, RADIO, -(Math.PI - corte), Math.PI - corte, false); // el frente, redondo
    luna.absarc(-PASO + 0.03, 0, RADIO, corte, -corte, true);             // y el mordisco de la anterior, con su rendija
    const chapa = new ExtrudeGeometry(luna, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 28 });
    chapa.rotateX(-Math.PI / 2);
    // Un pelín abombada también (solo la luz, no la forma): cada luna pasa de claro a oscuro
    const nor = chapa.attributes.normal, sitios = chapa.attributes.position;
    for (let i = 0; i < nor.count; i++) {
        if (nor.getY(i) < 0.9) continue;
        punto.set((sitios.getX(i) - 0.62) * 0.34, 1, sitios.getZ(i) * 0.1).normalize();
        nor.setXYZ(i, punto.x, punto.y, punto.z);
    }
    const cuantas = Math.ceil(largo / PASO);
    const pasoLuna = largo / cuantas;
    const lunas = new InstancedMesh(chapa, new MeshStandardMaterial({ color: '#dcdad6', metalness: 0.95, roughness: 0.27 }), cuantas);
    lunas.receiveShadow = true; lunas.frustumCulled = false;
    escena.add(lunas);

    // ── Platos ──
    const perfil = ([[0, 0.055], [0.3, 0.055], [0.36, 0], [0.43, 0], [0.45, 0.05], [0.62, 0.07], [0.8, 0.135], [0.915, 0.222], [0.95, 0.25], [0.966, 0.27],
        [0.966, 0.29], [0.952, 0.306], [0.932, 0.308], [0.912, 0.294], [0.79, 0.19], [0.63, 0.13], [0.615, 0.118], [0.6, 0.124], [0.4, 0.108], [0, 0.104]] as [number, number][]).map(([r, y]) => new Vector2(r, y));
    const loza = new LatheGeometry(perfil, 72);
    const esmaltes = new Map<ColorPlato, MeshPhysicalMaterial>();
    const esmalte = (c: ColorPlato) => {
        let m = esmaltes.get(c);
        if (!m) { m = new MeshPhysicalMaterial({ color: ESMALTE[c], roughness: 0.42, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 0.62, shadowSide: FrontSide }); esmaltes.set(c, m); }
        return m;
    };
    const suelta = new PlaneGeometry(1, 1); suelta.rotateX(-Math.PI / 2);   // una mancha tumbada
    const carga = new TextureLoader();
    const texturas: Texture[] = [];
    // Un plato cada tres metros: si la cinta es más larga que la carta, la carta se repite
    const cuantos = Math.round(largo / 3.15), separa = largo / cuantos;
    const piezas = Array.from({ length: cuantos }, (_, i) => {
        const p = platos[i % platos.length];
        const g = new Group();
        const plato = new Mesh(loza, esmalte(p.color));
        plato.castShadow = true;     // sin recibir sombra: la suya propia le dejaba una raya sucia en el borde
        const t = carga.load(p.figura);
        t.colorSpace = SRGBColorSpace; t.anisotropy = Math.min(8, pintor.capabilities.getMaxAnisotropy());
        texturas.push(t);
        const ancho = p.alto * p.medida[0] / p.medida[1];
        const geo = new PlaneGeometry(ancho, p.alto); geo.translate(0, p.alto / 2, 0);
        geo.translate(0, 0, p.delante ?? 0.16);
        const figura = new Mesh(geo, new MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.03, toneMapped: false, side: DoubleSide }));
        figura.castShadow = true;
        figura.customDepthMaterial = new MeshDepthMaterial({ map: t, alphaTest: 0.5 });
        const pivote = new Group(); pivote.position.y = 0.112; pivote.add(figura);
        const bajoPlato = new Mesh(suelta, new MeshBasicMaterial({ map: borron, transparent: true, opacity: 0.62, depthWrite: false, color: '#1d140a' }));
        bajoPlato.scale.set(2.5, 1, 2.5); bajoPlato.position.set(0.06, 0.012, -0.03);
        const bajoFigura = new Mesh(suelta, new MeshBasicMaterial({ map: borron, transparent: true, opacity: 0.42, depthWrite: false, color: '#1d140a' }));
        bajoFigura.scale.set(Math.min(1.35, ancho * 1.06), 1, 0.62); bajoFigura.position.set(0, 0.006, (p.delante ?? 0.16) - 0.12); pivote.add(bajoFigura);
        g.add(plato, bajoPlato, pivote);
        escena.add(g);
        return { p, g, pivote, figura, ancho, s0: enc.foco + i * separa, alza: 0, sobre: 0, bote: 0, vBote: 0, fuera: false, crece: 1, caja: { x: 0, y: 0, ancho: 0, alto: 0 }, lejos: 0 };
    });

    // ── Movimiento ──
    let corrido = 0, v = 0, arrastrando = false, tirado = 0, foco = -1, sobre: number | null = null, balanceo = 0, vBalanceo = 0;
    let mx = 0, my = 0, smx = 0, smy = 0, W = 1, H = 1, porMetro = 60, hueco = 0, sHueco = 0;
    const PASEO = 0.52;     // metros por segundo cuando nadie la toca
    const aux = new Object3D();

    function mide() {
        const r = lienzo.getBoundingClientRect();
        W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
        const tope = Math.sqrt(4_200_000 / (W * H));     // que una pantalla enorme no la ahogue
        pintor.setPixelRatio(opciones.pixeles ?? Math.min(window.devicePixelRatio || 1, opciones.alto ? 2 : 1.75, tope));
        pintor.setSize(W, H, false);
        camara.aspect = enc.ancho / enc.alto;
        encuadra();
    }
    /** object-fit: cover; object-position: left bottom */
    function encuadra() {
        const k = Math.max(W / enc.vista, H / enc.alto);
        camara.setViewOffset(enc.ancho * k, enc.alto * k, 0, (enc.alto + enc.baja) * k - H + sHueco, W, H);
        camara.updateProjectionMatrix();
    }
    const pantalla = (x: number, y: number, z: number) => { punto.set(x, y, z).project(camara); return [(punto.x + 1) / 2 * W, (1 - punto.y) / 2 * H] as const; };

    function mueve(dt: number) {
        // Con el dedo encima manda el dedo; al soltar, sigue por inercia y vuelve a su paseo
        if (arrastrando) { v = hacia(v, tirado / Math.max(dt, 0.008), 18, dt); corrido += tirado; tirado = 0; }
        else {
            // Delante del protagonista se entretiene un poco: da tiempo a leer
            const cerca = Math.abs(cierra(corrido + separa / 2, separa) - separa / 2) / (separa / 2);
            v = hacia(v, -PASEO * (sobre !== null ? 0.12 : 0.42 + 0.85 * cerca), 2.6, dt);
            corrido += v * dt;
        }
        // La etiqueta cuelga de un hilo: se va hacia atrás cuando la cinta acelera
        vBalanceo += (-balanceo * 46 - vBalanceo * 5.2 + v * 9) * dt; balanceo += vBalanceo * dt;
        smx = hacia(smx, mx, 4, dt); smy = hacia(smy, my, 4, dt);
        if (Math.abs(hueco - sHueco) > 0.3) { sHueco = hacia(sHueco, hueco, 6, dt); encuadra(); }
    }

    function coloca(dt: number) {
        camara.position.set(base.x + smx * 0.5, base.y - smy * 0.28, base.z); camara.lookAt(mira); camara.updateMatrixWorld();
        for (let i = 0; i < cuantas; i++) {
            const p = en(cierra(i * pasoLuna + corrido, largo));
            aux.position.set(p.x, 0, p.z); aux.rotation.set(0, p.giro, -0.02); aux.updateMatrix();
            lunas.setMatrixAt(i, aux.matrix);
        }
        lunas.instanceMatrix.needsUpdate = true;

        let mejor = 0, distancia = Infinity;
        piezas.forEach((z, i) => {
            const s = cierra(z.s0 + corrido, largo), p = en(s);
            const d = Math.abs(cierra(s - enc.foco + largo / 2, largo) - largo / 2);
            if (d < distancia) { distancia = d; mejor = i; }
            if (z.fuera && s > largo - 1.2) z.fuera = false;     // al entrar por el fondo, el plato vuelve lleno
            z.sobre = hacia(z.sobre, sobre === i ? 1 : 0, 14, dt);
            z.vBote += (-z.bote * 190 - z.vBote * 11) * dt; z.bote += z.vBote * dt;
            z.g.position.set(p.x, 0.032 + z.sobre * 0.16, p.z);
            z.g.rotation.y = p.giro * 0.5 + s * 0.12;
            z.crece = z.fuera ? 0 : hacia(z.crece, 1, 7, dt);
            z.pivote.visible = z.crece > 0.02;
            // La figura siempre mira a cámara, un poco recostada para que no se vea achatada desde arriba
            const cara = Math.atan2(camara.position.x - p.x, camara.position.z - p.z);
            z.pivote.rotation.set(0, cara - z.g.rotation.y, 0, 'YXZ');
            z.figura.rotation.x = -0.12;
            z.figura.rotation.z = z.sobre * 0.02 * Math.sin(corrido * 6);
            z.figura.position.y = z.sobre * 0.02;
            z.figura.scale.set(z.crece * (1 + z.bote * 0.5), z.crece * (1 - z.bote), 1);
            const [x0, y0] = pantalla(p.x, 0.14, p.z), [, y1] = pantalla(p.x, 0.14 + z.p.alto, p.z), [x2] = pantalla(p.x + 1, 0.14, p.z);
            const alto = y0 - y1, u = Math.abs(x2 - x0);
            z.caja = { x: x0, y: y1, ancho: z.ancho * u, alto }; z.lejos = camara.position.distanceTo(punto.set(p.x, 0, p.z));
        });
        if (mejor !== foco) { foco = mejor; piezas[foco].vBote = arrastrando ? 0.6 : 1.1; avisos.alEnfocar?.(foco); }

        // Cuánto mide un metro de cinta en la pantalla, donde está el protagonista
        const a = en(enc.foco), b = en(enc.foco + 0.5);
        const [ax, ay] = pantalla(a.x, 0, a.z), [bx, by] = pantalla(b.x, 0, b.z);
        porMetro = Math.max(20, Math.hypot(bx - ax, by - ay) * 2);

        // La etiqueta cuelga del borde del plato, entre el lado que mira a cámara y su derecha
        const g = piezas[foco].g.position, cx = camara.position.x - g.x, cz = camara.position.z - g.z, m = Math.hypot(cx, cz) / 0.93;
        const l = enc.lado, f = Math.sqrt(1 - l * l);
        const [ex, ey] = pantalla(g.x + (cx * f + cz * l) / m, g.y + 0.27, g.z + (cz * f - cx * l) / m);
        avisos.alMover?.(ex, ey, porMetro / 100, balanceo);
    }

    let marco = 0, antes = 0, parada = true, empezada = false;
    const vuelta = (t: number) => {
        marco = requestAnimationFrame(vuelta);
        const dt = Math.min(0.05, (t - antes) / 1000 || 0.016); antes = t;
        mueve(dt); coloca(dt); pintor.render(escena, camara);
        if (!empezada && texturas.every(x => (x.image as HTMLImageElement | undefined)?.complete)) { empezada = true; avisos.alEmpezar?.(); }
    };
    const pausa = (si: boolean) => {
        if (si === parada) return;
        parada = si;
        if (si) cancelAnimationFrame(marco); else { antes = performance.now(); marco = requestAnimationFrame(vuelta); }
    };
    const ojo = new ResizeObserver(() => { mide(); if (parada) { coloca(0); pintor.render(escena, camara); } });
    mide(); ojo.observe(lienzo);
    if (!opciones.quieta) pausa(false);

    return {
        empuja: dx => { arrastrando = true; tirado += dx / porMetro; },
        suelta: () => { arrastrando = false; v = limita(v, -9, 9); },
        puntero: (x, y) => { mx = x / W * 2 - 1; my = y / H * 2 - 1; },
        platoEn: (x, y) => {
            let quien: number | null = null, cerca = Infinity;
            piezas.forEach((z, i) => {
                const c = z.caja, medio = Math.max(c.ancho, c.alto * 0.62) / 2;
                if (z.fuera || Math.abs(x - c.x) > medio || y < c.y || y > c.y + c.alto * 1.16) return;
                if (z.lejos < cerca) { cerca = z.lejos; quien = i; }
            });
            return quien;
        },
        encima: i => { if (i !== sobre && i !== null) piezas[i].vBote = 1.4; sobre = i; },
        coge: i => { piezas[i].fuera = true; piezas[i].vBote = 2; },
        lleva: i => {
            // Por el camino corto, hasta ponerlo delante
            const s = cierra(piezas[i].s0 + corrido, largo), d = cierra(enc.foco - s + largo / 2, largo) - largo / 2;
            v = limita(d * 2.6, -14, 14);
        },
        aparta: px => { hueco = px; },
        caja: i => piezas[i].caja,
        pausa,
        pinta: t => { corrido = -PASEO * t; v = 0; balanceo = 0; coloca(0.016); pintor.render(escena, camara); },
        destruye: () => {
            pausa(true); ojo.disconnect();
            escena.traverse(o => { if (o instanceof Mesh) { o.geometry.dispose(); const m = o.material; (Array.isArray(m) ? m : [m]).forEach(x => x.dispose()); } });
            texturas.forEach(t => t.dispose()); rayas.dispose(); borron.dispose(); entorno.dispose(); fabrica.dispose(); pintor.dispose();
        },
    };
}
