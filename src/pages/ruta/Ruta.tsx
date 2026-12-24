import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCancionero } from '../../hooks/useCancionero';
import { useRuta } from '../../hooks/useRuta';
import { useTheme } from '../../hooks/useTheme';
import { esDeNoche, paradaDeHoy, titularDe, type Fecha } from '../../lib/ruta';
import { diasHasta } from '../../lib/portada';
import { Carretera, TiraFechas } from '../../components/ruta/Carretera';
import { NuevaFecha } from '../../components/ruta/NuevaFecha';
import { PanelFecha } from '../../components/ruta/PanelFecha';
import '../../mundo.css';
import '../../muro.css';
import '../../escenario.css';
import '../../ruta.css';

/** «Quedan 3 días», «Tocas a las 21:00» */
function apunte(f: Fecha, hoy: Date): string {
    const n = diasHasta(hoy, f.dia);
    if (f.clase === 'libre') return f.encajan.length ? `${f.encajan.length === 1 ? 'Hay un bolo abierto' : `Hay ${f.encajan.length} bolos abiertos`} para ese día` : 'Todavía no tienes nada';
    if (n === 0) return f.hora ? `Tocas a las ${f.hora}` : 'Es hoy';
    if (n < 0) return n === -1 ? 'Fue ayer' : `Hace ${-n} días`;
    return `${n === 1 ? 'Queda 1 día' : `Quedan ${n} días`}${f.hora ? `, a las ${f.hora}` : ''}`;
}

/** Tu inicio: la furgoneta en la carretera y tus fechas, una detrás de otra. Debajo, todo lo de la
 *  fecha en la que estás parado (dic-2026, sueños «La ruta» y «El escenario»). */
export default function Ruta() {
    const { ruta, hoy } = useRuta();
    const { escenarios } = useCancionero();
    const { isDark } = useTheme();
    const [params, setParams] = useSearchParams();
    const [ahora, setAhora] = useState(() => new Date());
    useEffect(() => { const t = window.setInterval(() => setAhora(new Date()), 300_000); return () => window.clearInterval(t); }, []);
    const esNoche = isDark || esDeNoche(ahora);

    const pedida = ruta.findIndex(f => f.id === params.get('d'));
    const i = pedida >= 0 ? pedida : paradaDeHoy(ruta);
    const f = ruta[i];
    const alElegir = useCallback((x: Fecha) => setParams(p => { const n = new URLSearchParams(p); n.set('d', x.id); return n; }, { replace: true, preventScrollReset: true }), [setParams]);

    // Mientras la escena está arriba del todo, la cabecera del móvil va sin fondo y la barra de estado, del color del cielo
    const escena = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const raiz = document.documentElement, e = escena.current;
        if (!e) return;
        const ojo = new IntersectionObserver(([x]) => { if (x.isIntersecting) raiz.dataset.escena = esNoche ? 'noche' : 'dia'; else delete raiz.dataset.escena; }, { rootMargin: '-90px 0px 0px' });
        ojo.observe(e);
        return () => { ojo.disconnect(); delete raiz.dataset.escena; };
    }, [esNoche]);

    const cerrarNueva = useCallback(() => setParams(p => { const n = new URLSearchParams(p); n.delete('nueva'); n.delete('dia'); return n; }, { replace: true }), [setParams]);
    if (!f) return null;
    const [cuando, que] = [titularDe(f, hoy).split(/, (.*)/s)[0], titularDe(f, hoy).split(/, (.*)/s)[1]];
    return (
        <>
            <div ref={escena} className="max-md:-mt-menu">
                <Carretera ruta={ruta} i={i} hoy={hoy} esNoche={esNoche} escenarios={escenarios} alElegir={alElegir}>
                    <div className="titular-cielo md:hidden">
                        <h1 className="text-[clamp(32px,9.4vw,40px)] font-extrabold leading-[1.02] tracking-[-0.035em] text-balance">{cuando},<br />{que}</h1>
                        <p className="mt-2 text-[17px] font-semibold leading-snug">{apunte(f, hoy)}</p>
                    </div>
                </Carretera>
            </div>
            <TiraFechas ruta={ruta} i={i} hoy={hoy} alElegir={alElegir} />
            <PanelFecha key={f.id} f={f} hoy={hoy} apunte={apunte(f, hoy)} />
            <NuevaFecha abierta={params.get('nueva') === '1'} dia={params.get('dia') ?? (f.clase === 'libre' ? f.dia : undefined)} onCerrar={cerrarNueva} alCrear={id => setParams({ d: `bolo_${id}` }, { replace: true })} />
        </>
    );
}
