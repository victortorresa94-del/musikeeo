import { useEffect, useRef, useState } from 'react';
import '../../escenario.css';
import './contratar.css';
import { ligera } from '../../lib/ligera';
import { menosMovimiento } from '../../lib/web/calma';
import { publicarFecha, MUSICAS, OCASIONES, verQuienToca } from '../../lib/web/contratar';
import { Tarima } from '../escenario/Tarima';
import { Pausa, Seguir } from './Iconos';
import { Elige } from './Elige';

/** Lo que va sonando solo hasta que alguien toca algo */
const DEMO = [1, 2, 3, 0];

/** «¿Qué suena en tu boda?»: eliges un disco y se suben al escenario los que lo tocan */
export function QueSuena() {
    const [o, setO] = useState(0);
    const [m, setM] = useState<{ ahora: number; antes: number | null }>({ ahora: 0, antes: null });
    const [suya, setSuya] = useState(false), [quieta, setQuieta] = useState(false), [seMueve, setSeMueve] = useState(true);
    const seccion = useRef<HTMLElement>(null), reloj = useRef(0);
    const ocasion = OCASIONES[o], musica = MUSICAS[m.ahora];
    const pone = (n: number) => {
        setM(a => (a.ahora === n ? a : { ahora: n, antes: a.ahora }));
        clearTimeout(reloj.current);
        reloj.current = window.setTimeout(() => setM(a => ({ ...a, antes: null })), 300);
    };
    useEffect(() => { queueMicrotask(() => setSeMueve(!menosMovimiento())); return () => clearTimeout(reloj.current); }, []);

    // De noche, la cabecera pasa a letra clara, como en la portada
    useEffect(() => {
        document.documentElement.classList.toggle('portada-noche', !!ocasion.noche);
        return () => document.documentElement.classList.remove('portada-noche');
    }, [ocasion.noche]);

    // Una vuelta por los discos, para que se vea que se puede; al tocar cualquier cosa, se para
    useEffect(() => {
        const s = seccion.current;
        if (suya || quieta || !s || menosMovimiento()) return;
        let vuelta = 0, i = 0;
        const ojo = new IntersectionObserver(([e]) => {
            clearInterval(vuelta);
            if (e.isIntersecting) vuelta = window.setInterval(() => { pone(DEMO[i]); if (++i === DEMO.length) clearInterval(vuelta); }, 3600);
        }, { threshold: 0.5 });
        ojo.observe(s);
        return () => { ojo.disconnect(); clearInterval(vuelta); };
    }, [suya, quieta]);

    return (
        <section ref={seccion} aria-labelledby="titular" onPointerDown={() => setSuya(true)} className={`que-suena ${ocasion.noche ? 'es-noche en-oscuro' : ''} ${quieta ? 'esta-quieta' : ''}`}>
            <div className="qs-escena">
                <div aria-hidden className="qs-cielo"><img {...ligera('/images/mundo/cielo', 1400, 2000, '2000px')} width={2000} height={1131} alt="" fetchPriority="high" /><img {...ligera('/images/mundo/cielo-noche', 1400, 2000, '2000px')} width={2000} height={1131} alt="" loading="lazy" className="qs-noche" /></div>
                <div aria-hidden className="qs-colinas"><i /><i className="qs-noche" /></div>
                <div aria-hidden className="qs-suelo" />
                {OCASIONES.map((x, n) => <img key={x.id} {...(n === o || n < 2 ? ligera(`/images/mundo/${x.sitio}${x.noche ? '-noche' : ''}`, 800, x.medida[0], '50vw') : {})} width={x.medida[0]} height={x.medida[1]} alt="" loading={n ? 'lazy' : undefined} fetchPriority={n ? undefined : 'high'} draggable={false} className={`qs-sitio ${n === o ? 'esta' : ''}`} />)}
                <div className="qs-tarima">
                    <Tarima key={musica.id} puestos={musica.puestos} className="sube-gente" />
                    {m.antes !== null && <Tarima key={`se-van-${MUSICAS[m.antes].id}`} puestos={MUSICAS[m.antes].puestos} className="se-van" />}
                </div>
                <div aria-hidden className="qs-cerca" />

                <div className="ancho qs-texto">
                    <h1 id="titular" className="sr-only">¿Qué suena en tu boda, en tu bar o en tu fiesta?</h1>
                    <div className="titular qs-titular">
                        <span className="block">¿Qué suena en</span>
                        <span className="block whitespace-nowrap"><Elige nombre="Qué celebras" opciones={OCASIONES.map(x => x.texto)} puesta={o} alPoner={setO} className="qs-elige" style={{ '--largo': ocasion.texto.length } as React.CSSProperties} />?</span>
                    </div>
                    <p className="bajada mt-5 max-w-[23em] font-medium max-lg:[text-wrap:balance] lg:max-w-[18em] xl:max-w-[23em]">Elige un disco y mira quién se sube. Publica tu fecha y te escriben los que pueden ir.</p>
                    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                        <a href={publicarFecha(ocasion, musica)} className="boton boton-amarillo">Publicar mi fecha</a>
                        <a href={verQuienToca(musica)} className="py-2 font-semibold underline decoration-2 underline-offset-[5px]">Ver quién toca</a>
                    </div>
                </div>
                {seMueve && (
                    <button type="button" onClick={() => setQuieta(!quieta)} aria-label={quieta ? 'Que sigan tocando' : 'Parar el movimiento'} className="qs-parar">{quieta ? <Seguir /> : <Pausa />}</button>
                )}
            </div>

            {/* Los discos: la funda con quien toca y, en el que suena, el vinilo asomando */}
            <div role="group" aria-label="Qué música" className="qs-discos">
                <div className="ancho qs-fila">
                    {MUSICAS.map((x, n) => (
                        <button key={x.id} type="button" aria-pressed={n === m.ahora} onClick={e => { setSuya(true); pone(n); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: menosMovimiento() ? 'auto' : 'smooth' }); }} className="qs-disco">
                            <span aria-hidden className="disco"><i className="vinilo" /><span className={`funda fondo-${x.color}`}><img src={`/images/figuras/m/${x.figura}.webp`} width={x.medida[0]} height={x.medida[1]} alt="" /></span></span>
                            <span className="qs-nombre">{x.nombre}</span>
                        </button>
                    ))}
                </div>
            </div>
        </section>
    );
}
