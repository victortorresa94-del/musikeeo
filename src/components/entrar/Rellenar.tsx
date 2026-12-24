import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { ponPase, useMiPase } from '../../hooks/useMiPase';
import { useMedia } from '../../hooks/useMedia';
import { alternar, falta, MAX_PALABRAS, rolDe, ROLES, uneDe, type Rol } from '../../lib/miPase';
import type { PropuestaPerfil } from '../../lib/leerPerfil';
import { rasgado } from '../../lib/rasgado';
import { cn } from '../../lib/utils';
import { Hoja } from '../cancionero/Hoja';
import { PonerFoto } from '../colgar/Extras';
import { Titular } from '../muro/Descolgado';
import { Redondel } from '../muro/Redondel';
import RellenarConWeb from '../perfil/RellenarConWeb';
import { AMARILLO, ENLACE, GRIS } from '../ruta/piezas';

/** «¿Qué haces tú?»: cinco cosas en su balda. Se toca una y cae el pase */
export function QueHaces({ alElegir }: { alElegir: (r: Rol) => void }) {
    return (
        <>
            <Titular>¿Qué haces tú?</Titular>
            <p className="mt-2 text-[17px] leading-snug text-muted-foreground md:mt-3 md:text-[19px]">Con eso te hacemos tu pase.</p>
            <ul className="roles">
                {ROLES.map(r => (
                    <li key={r.id}>
                        <button type="button" onClick={() => alElegir(r.id)} className="rol">
                            <span className="rol-hueco"><img src={`/images/figuras/${r.figura}.webp`} alt="" draggable={false} /></span>
                            <span className="rol-dice">{r.eligo}</span>
                            <span className="rol-bajada">{r.bajada}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </>
    );
}

const FORMAS = [5, 23].map(s => rasgado(s, { arriba: 5, abajo: 6, izquierda: 7, derecha: 8 }, { ancho: 30, alto: 7 }));
/** Un hueco de la frase en el que se escribe directamente: una tira de papel */
function Tira({ que, corta, valor, ejemplo, forma, giro, ahora, max, primero, autoComplete, alEscribir }: { que: string; corta?: boolean; valor: string; ejemplo: string; forma: number; giro: number; ahora?: boolean; max: number; primero?: boolean; autoComplete: string; alEscribir: (t: string) => void }) {
    return (
        <span className={cn('tira-campo', corta && 'es-corta', ahora && 'es-ahora')} style={{ '--giro': `${giro}deg` } as CSSProperties}>
            <span aria-hidden className="trozo"><span style={{ clipPath: FORMAS[forma] }} /></span>
            <input aria-label={que} value={valor} onChange={e => alEscribir(e.target.value.slice(0, max))} placeholder={ejemplo} autoFocus={primero} autoComplete={autoComplete} autoCorrect="off" spellCheck={false} enterKeyHint="next" />
        </span>
    );
}

const CIUDADES = ['Barcelona', 'Girona', 'Madrid', 'Valencia', 'Sevilla'];
const cuantos = (n: number, uno: string, varios: string) => n === 1 ? uno : `${n} ${varios}`;

/** «Me llamo [Nuria] y soy [bajista] en [Girona]»: según se escribe, se imprime en el pase */
export function RellenarPase({ boton, pie, alSeguir }: { boton: string; pie: ReactNode; alSeguir: () => void }) {
    const x = useMiPase(), r = rolDe(x.rol) ?? ROLES[0], [une, y, en] = uneDe(r, x), grande = useMedia('(min-width: 768px)');
    const [otra, setOtra] = useState<string | null>(null), [web, setWeb] = useState(false), [avisa, setAvisa] = useState(false);
    const faltan = falta(x), propias = x.que.filter(q => !r.palabras.some(p => p.guarda === q));
    const ponOtra = () => { const t = (otra ?? '').trim(); if (t) ponPase({ que: x.que.includes(t) ? x.que : alternar(x.que, t) }); setOtra(null); };
    const sigue = (e: FormEvent) => {
        e.preventDefault();
        if (otra !== null && otra.trim()) { ponOtra(); return; }
        if (!faltan.length) { alSeguir(); return; }
        setAvisa(true);
        (document.querySelector<HTMLElement>(faltan[0] === 'nombre' ? '.tira-campo input' : '.palabra') as HTMLElement | null)?.focus();
    };
    const deLaWeb = (p: PropuestaPerfil) => {
        const resto = { bio: p.bio, generos: p.generos, ficha: p.ficha, redes: p.redes };
        ponPase({ ...(p.nombre ? { nombre: p.nombre.slice(0, 80) } : {}), ...(p.ciudad ? { ciudad: p.ciudad.slice(0, 60) } : {}), web: Object.values(resto).some(Boolean) ? resto : null });
        setWeb(false);
    };
    const traido = x.web && [x.web.bio && 'tu bio', x.web.generos?.length && cuantos(x.web.generos.length, 'un estilo', 'estilos'), x.web.ficha && Object.keys(x.web.ficha).length && 'cómo tocas', x.web.redes && Object.keys(x.web.redes).length && cuantos(Object.keys(x.web.redes).length, 'un enlace', 'enlaces')].filter(Boolean).join(', ');
    return (
        <>
        <form onSubmit={sigue} noValidate>
            <h1 className="font-mano text-[30px] font-normal leading-none text-foreground md:text-[38px]">Rellena tu pase</h1>
            <div className="frase-pase">
                <div className="renglon-pase"><span className="une">{une}</span>
                <Tira que="Tu nombre" valor={x.nombre} ejemplo={r.ejemplo} forma={0} giro={-0.8} ahora={!x.nombre.trim()} max={60} primero={grande} autoComplete={r.id === 'musico' || r.id === 'cliente' ? 'name' : 'organization'} alEscribir={nombre => ponPase({ nombre })} /></div>
                <div role="group" aria-label={`${y}: hasta ${MAX_PALABRAS}`} className={cn('renglon-pase', x.que.length > 0 && 'hay')}><span className="une">{y}</span>
                    {r.palabras.map(p => {
                        const on = x.que.includes(p.guarda);
                        return <button key={p.guarda} type="button" aria-pressed={on} onClick={() => ponPase({ que: alternar(x.que, p.guarda) })} className="palabra">{p.dice}{on && <Redondel />}</button>;
                    })}
                    {propias.map(q => <button key={q} type="button" aria-pressed onClick={() => ponPase({ que: alternar(x.que, q) })} className="palabra">{q}<Redondel /></button>)}
                    {r.otra && (otra === null
                        ? <button type="button" onClick={() => setOtra('')} className="palabra es-otra">{r.otra}</button>
                        : <input autoFocus aria-label="Qué otra cosa" value={otra} onChange={e => setOtra(e.target.value.slice(0, 28))} onBlur={ponOtra} onKeyDown={e => { if (e.key === 'Escape') setOtra(null); }} enterKeyHint="done" placeholder={r.id === 'musico' ? 'gaitero' : 'vídeo'} className="palabra-campo" />)}
                </div>
                <div><div className="renglon-pase"><span className="une">{en}</span>
                    <Tira corta que="Tu ciudad" valor={x.ciudad} ejemplo="Girona" forma={1} giro={0.7} ahora={!!x.nombre.trim() && x.que.length > 0 && !x.ciudad.trim()} max={60} autoComplete="address-level2" alEscribir={ciudad => ponPase({ ciudad })} /></div>
                    <span className="ciudades">{CIUDADES.map(c => <button key={c} type="button" aria-pressed={x.ciudad === c} onClick={() => ponPase({ ciudad: c })}>{c}</button>)}</span>
                </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-7">
                <PonerFoto alElegir={([foto]) => ponPase({ foto })} className={ENLACE}>{x.foto ? 'Cambiar la foto' : 'Poner tu foto'}</PonerFoto>
                {r.id === 'musico' && <button type="button" onClick={() => setWeb(true)} className={ENLACE}>¿Tienes web o Instagram? Lo rellenamos</button>}
            </div>
            {traido && <p className="mt-2 text-[16px] leading-snug text-muted-foreground">De tu web se guarda también {traido}. <button type="button" onClick={() => ponPase({ web: null })} className="font-semibold text-foreground underline underline-offset-4">Quitarlo</button></p>}
            {avisa && faltan.length > 0 && <p role="alert" className="mt-4 text-[17px] font-semibold leading-snug text-destructive">{faltan[0] === 'nombre' ? 'Falta tu nombre.' : r.id === 'cliente' ? 'Falta decir para qué es la música.' : 'Falta rodear lo que haces.'}</p>}
            <div className="entrada-accion">
                <button type="submit" className={cn(faltan.length ? GRIS : AMARILLO, 'min-w-[210px] transition-colors duration-300 max-md:w-full')}>{boton}</button>
                <p className="text-[16px] leading-snug text-muted-foreground max-md:hidden">{pie}</p>
            </div>
        </form>
        {/* Fuera del formulario: dentro hay otro */}
        <Hoja abierta={web} onCerrar={() => setWeb(false)} titulo="Con lo que pone en tu web">
            <div className="px-4 pb-6"><RellenarConWeb onAplicar={deLaWeb} campos={['nombre', 'ciudad', 'bio', 'generos', 'ficha', 'redes']} actual={{ nombre: x.nombre, ciudad: x.ciudad }} className="border-0 bg-transparent p-0 shadow-none" /></div>
        </Hoja>
        </>
    );
}
