import { Link } from 'react-router-dom';
import { INICIO } from '../components/layout/destinos';
import { PapelSolo } from '../components/muro/PapelSolo';
import { ParedDeFondo } from '../components/muro/ParedDeFondo';
import { AMARILLO, ENLACE } from '../components/ruta/piezas';
import { useTitulo } from '../hooks/useTitulo';
import { azar } from '../lib/rasgado';

// Un enlace que ya no lleva a ningún sitio: el cartel, arrancado a medias de la pared

/** Por dónde se ha roto: los dos trozos comparten la línea, así que encajan */
const ROTO = (() => {
    const r = azar(11);
    return Array.from({ length: 31 }, (_, i) => ({ x: +(i / 30 * 100).toFixed(1), y: 55 - i / 30 * 9 + Math.sin(i / 3.1) * 1.4 + r() * 1.9 }));
})();
const linea = (mas: number) => ROTO.map(p => `${p.x}% ${(p.y + mas).toFixed(2)}%`);
const ARRIBA = `polygon(-20% -20%, 120% -20%, ${[...linea(0)].reverse().join(', ')}, -20% ${ROTO[0].y}%)`;
const ABAJO = `polygon(${linea(0).join(', ')}, 120% ${ROTO[30].y}%, 120% 120%, -20% 120%)`;

/** La tira por la que asoma la fibra, a caballo del desgarro */
const FIBRA = (de: number, a: number) => `polygon(${[...linea(de), ...[...linea(a)].reverse()].join(', ')})`;

const Trozo = ({ corte, clase = '' }: { corte: string; clase?: string }) => (
    <div className={`arrancado-trozo ${clase}`}>
        <span className="arrancado-fibra" style={{ clipPath: clase ? FIBRA(-0.9, 2) : FIBRA(-2, 0.9) }} />
        <div style={{ clipPath: corte }}><PapelSolo texto="SE FUE DE GIRA" /></div>
    </div>
);

export default function NotFound() {
    useTitulo('Aquí no hay nada colgado');
    return (
        <div className="lado grid min-h-[calc(100dvh-var(--menu)-var(--pie)-24px)] content-center items-center gap-x-[7vw] gap-y-12 overflow-x-clip py-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
            <ParedDeFondo />
            <div aria-hidden className="arrancado mx-auto w-[min(56vw,240px)] md:mr-0 md:w-[min(28vw,380px)]"><Trozo corte={ARRIBA} /><Trozo corte={ABAJO} clase="cuelga" /></div>
            <div className="max-w-[31rem]">
                <h1 className="text-[clamp(32px,4.4vw,60px)] font-bold leading-[1.04] tracking-[-0.035em] text-foreground">Aquí ya no hay nada colgado</h1>
                <p className="mt-4 text-[18px] leading-snug text-foreground/75 md:text-[20px]">Lo han descolgado, o el enlace está mal escrito. En el muro hay más.</p>
                <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
                    <Link to="/muro" className={AMARILLO}>Ver el muro</Link>
                    <Link to={INICIO} className={ENLACE}>Ir a tu ruta</Link>
                </div>
            </div>
        </div>
    );
}
