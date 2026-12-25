import { useEffect, useRef, useState } from 'react';
import './lunes.css';
import { menosMovimiento } from '../../lib/web/calma';
import { enOtroTono, HOJA, trozos } from '../../lib/web/tono';
import { Comentar, Corazon, Mandar, Mas, Menos, Pausa, Seguir } from './Iconos';

/** Avisa una vez, cuando se ve lo bastante */
function alVerse(e: Element, umbral: number, f: () => void) {
    const ojo = new IntersectionObserver(([x]) => { if (x.isIntersecting) { ojo.disconnect(); f(); } }, { threshold: umbral });
    ojo.observe(e);
    return () => ojo.disconnect();
}

const Acorde = ({ n, semis }: { n: string; semis: number }) => { const a = enOtroTono(n, semis); return <b key={a} className="lu-acorde">{a}</b>; };

/** Una canción del cancionero: los acordes cambian de tono de verdad */
function Hoja() {
    const [semis, setSemis] = useState(0), [suya, setSuya] = useState(false), hoja = useRef<HTMLDivElement>(null);
    // Sube un tono sola, una vez, para que se vea que se puede
    useEffect(() => {
        if (suya || !hoja.current || menosMovimiento()) return;
        let reloj = 0;
        const deja = alVerse(hoja.current, 0.6, () => { reloj = window.setTimeout(() => setSemis(2), 1500); });
        return () => { deja(); clearTimeout(reloj); };
    }, [suya]);
    const mueve = (d: number) => { setSuya(true); setSemis(s => (s + d + 18) % 12 - 6); };
    return (
        <div ref={hoja} className="lu-hoja">
            <div className="lu-papel">
                <p className="lu-cancion">Salitre</p>
                <p className="lu-canta"><img src="/images/3d/microfono.webp" width={169} height={400} alt="" loading="lazy" />Canta Carla</p>
                {HOJA.map(({ parte, versos }) => (
                    <div key={parte} className={parte === 'Estribillo' ? 'lu-estribillo' : 'lu-estrofa'}>
                        <p className="lu-parte">{parte}</p>
                        {versos.map(v => <p key={v} className="lu-verso">{trozos(v).map(([a, t], i) => <span key={i}><Acorde n={a} semis={semis} />{t}</span>)}</p>)}
                    </div>
                ))}
            </div>
            <div role="group" aria-label="Tono" className="lu-tono">
                <button type="button" onClick={() => mueve(-1)} aria-label="Bajar medio tono"><Menos className="h-6 w-6" /></button>
                <output aria-live="polite"><small>Tono</small><Acorde n="Am" semis={semis} /></output>
                <button type="button" onClick={() => mueve(1)} aria-label="Subir medio tono"><Mas className="h-6 w-6" /></button>
            </div>
        </div>
    );
}

const VIDEOS = [
    { id: 'rumba-sur', nombre: 'Rumba Sur', que: 'Rumba en una boda, al fresco' },
    { id: 'marta-vidal', nombre: 'DJ Marta Vidal', que: 'House y disco en una azotea' },
    { id: 'sara-llop', nombre: 'Sara Llop', que: 'Violín para la ceremonia' },
    { id: 'velvet-jam', nombre: 'The Velvet Jam', que: 'Soul y funk en una sala' },
];

/** El feed en el móvil: los vídeos pasan solos, y al tocarlo pasa el siguiente */
function Movil() {
    const [i, setI] = useState(0), [parado, setParado] = useState(false), [delante, setDelante] = useState(false);
    const caja = useRef<HTMLDivElement>(null), videos = useRef<(HTMLVideoElement | null)[]>([]);
    const n = VIDEOS.length, pasa = () => setI(x => (x + 1) % n);
    // Los vídeos se piden cuando el móvil ya se está viendo, y paran al dejar de verse
    useEffect(() => {
        const red = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        if (menosMovimiento() || red?.saveData) return;
        const ojo = new IntersectionObserver(([e]) => setDelante(e.isIntersecting), { threshold: 0.4 });
        ojo.observe(caja.current!);
        return () => ojo.disconnect();
    }, []);
    useEffect(() => {
        videos.current.forEach((v, k) => {
            if (!v) return;
            if (k !== i || !delante || parado) { v.pause(); return; }
            v.muted = true; v.currentTime = 0;
            v.play().catch(() => {});
        });
        if (delante) { const v = videos.current[(i + 1) % n]; if (v) v.preload = 'auto'; }
    }, [i, delante, parado, n]);
    return (
        <div ref={caja} className="lu-movil">
            <div className="lu-pantalla">
                {VIDEOS.map((v, k) => {
                    const lejos = (k - i + n) % n;
                    return (
                        <div key={v.id} aria-hidden={lejos !== 0} className={`lu-video ${lejos === 0 ? 'ahora' : lejos === n - 1 ? 'antes' : ''}`}>
                            <video ref={e => { videos.current[k] = e; }} src={`/seed/${v.id}.mp4`} poster={`/seed/${v.id}-cartel.webp`} width={540} height={958} muted playsInline preload="none" onEnded={pasa} aria-label={`${v.nombre}: ${v.que}`} />
                            <span aria-hidden className="lu-iconos"><Corazon /><Comentar /><Mandar /></span>
                            <div className="lu-quien">
                                <p><img src={`/seed/${v.id}-avatar.webp`} width={40} height={40} alt="" loading="lazy" />{v.nombre}</p>
                                <p>{v.que}</p>
                                <span aria-hidden className="lu-botones"><i>Pedir presupuesto</i><i>Su ficha</i></span>
                            </div>
                        </div>
                    );
                })}
                <button type="button" onClick={pasa} aria-label="Ver otro vídeo" className="lu-otro" />
                <button type="button" onClick={() => setParado(!parado)} aria-label={parado ? 'Seguir los vídeos' : 'Parar los vídeos'} className="lu-para">{parado ? <Seguir /> : <Pausa />}</button>
            </div>
        </div>
    );
}

/** Lo de cada día en la app: el cancionero y los vídeos */
export function Lunes() {
    return (
        <div className="ancho lunes">
            <section aria-labelledby="t-lunes" data-entra className="lu-baldosa fondo-lavanda">
                <div className="lu-texto">
                    <h2 id="t-lunes" className="titular">Y el lunes, a ensayar.</h2>
                    <p className="bajada">Pega tus canciones, cámbialas de tono y ordena el repertorio. En el bolo las tienes sin cobertura.</p>
                    <a href="/cancionero" className="boton boton-negro">Abrir el cancionero</a>
                </div>
                <Hoja />
            </section>
            <section aria-labelledby="t-feed" data-entra style={{ '--orden': 1 } as React.CSSProperties} className="lu-baldosa fondo-melocoton">
                <div className="lu-texto">
                    <h2 id="t-feed" className="titular">Y entre horas, vídeos.</h2>
                    <p className="bajada">Gente de cerca tocando en una boda, en una sala o en su casa. Si te gusta cómo suena, se lo pides ahí mismo.</p>
                    <a href="/feed" className="boton boton-negro">Ver el feed</a>
                    <p className="lu-ejemplo">Vídeos de ejemplo.</p>
                </div>
                <Movil />
            </section>
        </div>
    );
}
