import { useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Check, Pause, Play } from 'lucide-react';
import { papelDe, type Candidato } from '../../lib/escenario';
import { giroDe, laSuya } from '../../lib/carteles';
import { useMedia } from '../../hooks/useMedia';
import type { Papel } from '../../types/cancionero';
import { Etiqueta, Foto } from '../muro/Foto';
import { AMARILLO, ENLACE } from '../ruta/piezas';

const CUANTOS = ['', '', 'los dos', 'los tres'];
const euros = (n: number) => `${n.toLocaleString('es-ES')} €`;
const primero = (s: string) => s.split(' ')[0];

/** Los que pueden venir, de pie en la balda. En el ordenador, de tres en tres y todos elegidos: se
 *  pregunta a la vez. En el móvil se pasan con el dedo y se pregunta al que está en medio. */
export function Elenco({ papel, gente, alPreguntar }: { papel: Papel; gente: Candidato[]; alPreguntar: (a: Candidato[]) => void }) {
    const grande = useMedia('(min-width: 768px)');
    return grande ? <DeTres papel={papel} gente={gente} alPreguntar={alPreguntar} /> : <DeUno papel={papel} gente={gente} alPreguntar={alPreguntar} />;
}

function Retrato({ c, papel, fuera, alElegir, suena, alSonar }: { c: Candidato; papel: Papel; fuera?: boolean; alElegir?: () => void; suena: boolean; alSonar: () => void }) {
    return (
        <div className={`colgado retrato ${fuera ? 'es-fuera' : ''}`} style={{ '--giro': `${giroDe(c.uid, 3)}deg` } as CSSProperties}>
            <span aria-hidden className="colgado-sombra" />
            <Link to={c.a} aria-label={`${c.nombre}, ver su ficha`} draggable={false}>
                <Foto src={c.foto} dibujo={laSuya(`/images/figuras/m/${papelDe(papel).figuras[0].n}.webp`, c.uid)} nombre={primero(c.nombre)} hueco="4 / 5">
                    {suena && c.clip && <video src={c.clip} autoPlay playsInline loop />}
                </Foto>
            </Link>
            <Etiqueta cifra={c.precio ? euros(c.precio) : 'A hablar'} nota={c.precio ? 'desde' : undefined} cuelga={giroDe(`${c.uid}e`, 8)} className="-right-[9cqw] top-[37%]" />
            {c.clip && (
                <button type="button" onClick={alSonar} aria-label={suena ? `Parar el vídeo de ${c.nombre}` : `Ver y oír a ${c.nombre}`}
                    className="absolute left-[7cqw] bottom-[24cqw] z-[4] flex h-11 w-11 items-center justify-center rounded-full bg-[#14110D] text-[#FCF9F2] pulsable max-md:hidden">
                    {suena ? <Pause className="h-[18px] w-[18px]" fill="currentColor" strokeWidth={0} /> : <Play className="h-[18px] w-[18px] translate-x-px" fill="currentColor" strokeWidth={0} />}
                </button>
            )}
            {alElegir && (
                <button type="button" role="checkbox" aria-checked={!fuera} aria-label={`Preguntar a ${c.nombre}`} onClick={alElegir} className="absolute -left-2.5 -top-2.5 z-[4] flex h-11 w-11 items-center justify-center">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ring-2 ring-background transition-colors ${fuera ? 'border-foreground/40 bg-background' : 'border-foreground bg-foreground text-background'}`}>{!fuera && <Check className="h-4 w-4" strokeWidth={3} />}</span>
                </button>
            )}
        </div>
    );
}

function DeTres({ papel, gente, alPreguntar }: { papel: Papel; gente: Candidato[]; alPreguntar: (a: Candidato[]) => void }) {
    const [desde, setDesde] = useState(0);
    const [fuera, setFuera] = useState<Set<string>>(new Set());
    const [suena, setSuena] = useState('');
    const tres = gente.slice(desde, desde + 3), elegidos = tres.filter(c => !fuera.has(c.uid));
    const cambia = (uid: string) => setFuera(s => { const n = new Set(s); if (!n.delete(uid)) n.add(uid); return n; });
    return (
        <>
            <div className="elenco pt-4">
                <div className="elenco-fotos justify-center gap-[9%] px-[7%]">
                    {tres.map(c => (
                        <div key={c.uid} className="w-[27%] min-w-0">
                            <Retrato c={c} papel={papel} fuera={fuera.has(c.uid)} alElegir={tres.length > 1 ? () => cambia(c.uid) : undefined} suena={suena === c.uid} alSonar={() => setSuena(s => s === c.uid ? '' : c.uid)} />
                        </div>
                    ))}
                </div>
                <div aria-hidden className="balda" />
                <ul className="mt-4 flex justify-center gap-[9%] px-[7%]">
                    {tres.map(c => <li key={c.uid} className="w-[27%] min-w-0 text-center text-[15px] leading-snug text-muted-foreground"><span className="block font-semibold text-foreground">{c.ciudad}</span>{c.estilos}</li>)}
                </ul>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1">
                <button type="button" disabled={!elegidos.length} onClick={() => alPreguntar(elegidos)} className={`${AMARILLO} disabled:opacity-40`}>
                    Preguntar {elegidos.length === 1 ? `a ${primero(elegidos[0].nombre)}` : `a ${CUANTOS[elegidos.length] || 'alguien'}`}
                </button>
                {gente.length > 3 && <button type="button" onClick={() => { setDesde(d => d + 3 < gente.length ? d + 3 : 0); setSuena(''); }} className={ENLACE}>Ver otros</button>}
            </p>
        </>
    );
}

function DeUno({ papel, gente, alPreguntar }: { papel: Papel; gente: Candidato[]; alPreguntar: (a: Candidato[]) => void }) {
    const [cual, setCual] = useState(0);
    const [suena, setSuena] = useState(false);
    const tira = useRef<HTMLDivElement>(null);
    const c = gente[Math.min(cual, gente.length - 1)], tres = gente.slice(0, 3);
    const alPasar = () => {
        const t = tira.current;
        if (!t) return;
        const paso = (t.children[0] as HTMLElement).offsetWidth + 14, n = Math.min(gente.length - 1, Math.max(0, Math.round(t.scrollLeft / paso)));
        if (n !== cual) { setCual(n); setSuena(false); }
    };
    const irA = (i: number) => { const t = tira.current; if (t) t.scrollTo({ left: i * ((t.children[0] as HTMLElement).offsetWidth + 14), behavior: 'smooth' }); };
    return (
        <div className="-mx-5">
            <div className="elenco overflow-x-clip" style={{ '--foto': 'min(41vw, 17.8svh)' } as CSSProperties}>
                <div ref={tira} onScroll={alPasar} className="elenco-fotos">
                    {gente.map((x, i) => (
                        <div key={x.uid} className={i === cual ? '' : 'opacity-75'} onClickCapture={e => { if (i !== cual) { e.preventDefault(); e.stopPropagation(); irA(i); } }}>
                            <Retrato c={x} papel={papel} suena={suena && i === cual} alSonar={() => setSuena(s => !s)} />
                        </div>
                    ))}
                </div>
                <div aria-hidden className="balda" />
            </div>
            <div className="mt-3 px-5 text-center">
                <p className="text-[22px] font-bold leading-tight tracking-[-0.025em] text-foreground">{c.nombre}</p>
                <p className="mt-0.5 text-[16px] text-muted-foreground">{[c.ciudad, c.estilos].filter(Boolean).join(', ')}</p>
                <div className="mt-4 flex justify-center gap-3">
                    {c.clip && (
                        <button type="button" onClick={() => setSuena(s => !s)} aria-label={suena ? 'Parar el vídeo' : `Ver y oír a ${c.nombre}`} className="pulsable flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                            {suena ? <Pause className="h-5 w-5" fill="currentColor" strokeWidth={0} /> : <Play className="h-5 w-5 translate-x-px" fill="currentColor" strokeWidth={0} />}
                        </button>
                    )}
                    <button type="button" onClick={() => alPreguntar([c])} className={`${AMARILLO} min-w-[190px]`}>Preguntar a {primero(c.nombre)}</button>
                </div>
                {tres.length > 1 && <button type="button" onClick={() => alPreguntar(tres)} className={`${ENLACE} mt-1`}>Preguntar a {CUANTOS[tres.length]} a la vez</button>}
            </div>
        </div>
    );
}
