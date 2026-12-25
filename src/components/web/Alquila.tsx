import { useCallback, useEffect, useRef, useState } from 'react';
import { menosMovimiento } from '../../lib/web/calma';
import { suma, TRASTOS } from '../../lib/web/tecnicos';
import { figuraLigera } from '../../lib/ligera';

/** «Lo que no usas, que salga a tocar»: tocas lo que tienes parado, salta a la furgoneta y sube lo que
 *  da al día. Tocar el hueco lo trae de vuelta */
export function Alquila() {
    const [salen, setSalen] = useState<string[]>([]), [dentro, setDentro] = useState<string[]>([]);
    const escena = useRef<HTMLDivElement>(null), furgo = useRef<HTMLImageElement>(null), suya = useRef(false);

    const sale = useCallback((id: string) => {
        const caja = escena.current, van = furgo.current, cosa = caja?.querySelector<HTMLElement>(`[data-cosa="${id}"] img`);
        const llega = () => setDentro(d => (d.includes(id) ? d : [...d, id]));
        setSalen(s => (s.includes(id) ? s : [...s, id]));
        if (!caja || !van || !cosa || menosMovimiento()) return llega();
        const c = caja.getBoundingClientRect(), a = cosa.getBoundingClientRect(), b = van.getBoundingClientRect(), vuela = cosa.cloneNode() as HTMLElement;
        Object.assign(vuela.style, { position: 'absolute', zIndex: '4', left: `${a.left - c.left}px`, top: `${a.top - c.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: '0' });
        caja.append(vuela);
        const dx = b.left + b.width * 0.4 - a.left - a.width / 2, dy = b.top + b.height * 0.44 - a.top - a.height / 2, alto = Math.min(dy, 0) - 110;
        vuela.animate([
            { transform: 'none', easing: 'cubic-bezier(0.3, 0, 0.4, 1)' },
            { transform: 'translateY(9px) scale(1.12, 0.86)', offset: 0.14, easing: 'cubic-bezier(0.1, 0.7, 0.5, 1)' },
            { transform: `translate(${dx * 0.55}px, ${alto}px) rotate(14deg)`, offset: 0.6, easing: 'cubic-bezier(0.6, 0, 0.9, 0.6)' },
            { transform: `translate(${dx}px, ${dy}px) rotate(26deg) scale(0.42)`, opacity: 1, offset: 0.98 },
            { transform: `translate(${dx}px, ${dy}px) rotate(26deg) scale(0.4)`, opacity: 0 },
        ], { duration: 780 }).onfinish = () => {
            vuela.remove(); llega();
            van.animate([{ transform: 'none' }, { transform: 'translateY(5px) scale(1.012, 0.975)', offset: 0.3 }, { transform: 'translateY(-3px)', offset: 0.65 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
        };
    }, []);
    const vuelve = (id: string) => { setSalen(s => s.filter(x => x !== id)); setDentro(d => d.filter(x => x !== id)); };

    // Al llegar sale el primero, para que se vea qué pasa
    useEffect(() => {
        const e = escena.current;
        if (!e || menosMovimiento()) return;
        let reloj = 0;
        const ojo = new IntersectionObserver(([x]) => {
            if (!x.isIntersecting) return;
            ojo.disconnect();
            reloj = window.setTimeout(() => { if (!suya.current) sale(TRASTOS[0].id); }, 900);
        }, { threshold: 0.6 });
        ojo.observe(e);
        return () => { ojo.disconnect(); clearTimeout(reloj); };
    }, [sale]);
    const total = suma(dentro);

    return (
        <section aria-labelledby="t-alquila" className="fondo-lavanda overflow-x-clip pt-20 md:pt-28">
            <div className="ancho aq-caja">
                <div className="aq-texto">
                    <h2 id="t-alquila" data-entra className="titular titular-2">Lo que no usas,<br /> que salga a tocar.</h2>
                    <p data-entra className="bajada mt-4 max-w-[27em]">La mesa de repuesto, el altavoz del local. Le pones precio por día y lo alquila quien lo necesita cerca.</p>
                </div>
                <div data-entra className="aq-suma">
                    <p aria-live="polite"><b key={total}>{total} €</b> al día, por ejemplo</p>
                    <a href="/market/create?trato=alquiler" className="boton boton-negro">Alquilar mi equipo</a>
                </div>
                <div ref={escena} className="aq-escena">
                    <ul className="aq-cosas">
                        {TRASTOS.map(t => {
                            const fuera = salen.includes(t.id);
                            return (
                                <li key={t.id}>
                                    <button type="button" data-cosa={t.id} aria-pressed={fuera} onClick={() => { suya.current = true; if (fuera) vuelve(t.id); else sale(t.id); }} className="aq-cosa">
                                        <span className="aq-sitio"><img {...figuraLigera(t.figura)} width={t.medida[0]} height={t.medida[1]} alt="" loading="lazy" draggable={false} style={{ height: `${t.alto}%` }} /></span>
                                        <span className="aq-pie"><b>{t.nombre}</b><span>{fuera ? 'Alquilado' : `${t.dia} € al día`}</span></span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    <img ref={furgo} src="/images/mundo/furgo.webp" width={1120} height={654} alt="" loading="lazy" className="aq-furgo" />
                </div>
            </div>
        </section>
    );
}
