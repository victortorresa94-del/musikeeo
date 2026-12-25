import { useState, type FormEvent, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { ponPase, useMiPase } from '../../hooks/useMiPase';
import { useMedia } from '../../hooks/useMedia';
import { useAuth } from '../../context/AuthContext';
import { alternar, falta, MAX_PALABRAS, rolDe, ROLES, type Rol } from '../../lib/miPase';
import type { PropuestaPerfil } from '../../lib/leerPerfil';
import { cn } from '../../lib/utils';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { PonerFoto } from '../colgar/Extras';
import { Icono } from '../layout/iconos';
import RellenarConWeb from '../perfil/RellenarConWeb';
import { Avatar } from '../ui/Avatar';
import { Bloque, Campo, Eleccion, Elecciones } from '../ui/campos';
import { AMARILLO, ENLACE, ENTRADA, FOCO, GRIS, MAL, TITULO } from '../ui/estilos';

/** «¿Qué haces tú?»: cinco cosas, y se toca una */
export function QueHaces({ alElegir }: { alElegir: (r: Rol) => void }) {
    return (
        <>
            <h1 className={TITULO}>¿Qué haces tú?</h1>
            <p className="mt-2 text-[17px] leading-snug text-muted-foreground">Así te enseñamos lo que te sirve.</p>
            <ul className="mt-6 space-y-2.5">
                {ROLES.map(r => (
                    <li key={r.id}>
                        <button type="button" onClick={() => alElegir(r.id)} className={cn('pulsable flex w-full items-center gap-4 rounded-[22px] border border-hairline-strong p-2.5 pr-4 text-left hover:border-foreground/40', FOCO)}>
                            <span className={cn('flex h-[68px] w-[68px] shrink-0 items-end justify-center overflow-hidden rounded-[16px] pt-1.5', r.fondo)}><img src={`/images/figuras/m/${r.figura}.webp`} alt="" draggable={false} className="h-full w-full object-contain object-bottom" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[17px] font-bold leading-tight tracking-[-0.01em] text-foreground">{r.eligo}</span>
                                <span className="mt-0.5 block text-[15px] leading-snug text-muted-foreground">{r.bajada}</span>
                            </span>
                            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={2.2} />
                        </button>
                    </li>
                ))}
            </ul>
        </>
    );
}

const CIUDADES = ['Barcelona', 'Girona', 'Madrid', 'Valencia', 'Sevilla'];
const cuantos = (n: number, uno: string, varios: string) => n === 1 ? uno : `${n} ${varios}`;

/** Cómo te llamas, qué haces y dónde */
export function Presentarse({ boton, pie, alSeguir }: { boton: string; pie?: ReactNode; alSeguir: () => void }) {
    const x = useMiPase(), { user } = useAuth(), r = rolDe(x.rol) ?? ROLES[0], grande = useMedia('(min-width: 768px)'), [elNombre, elQue, elSitio] = r.pide;
    const [web, setWeb] = useState(false), [avisa, setAvisa] = useState(false);
    const faltan = falta(x), propias = x.que.filter(q => !r.palabras.some(p => p.guarda === q)), foto = x.foto?.url ?? user?.photoURL ?? undefined;
    const sigue = (e: FormEvent) => {
        e.preventDefault();
        if (!faltan.length) { alSeguir(); return; }
        setAvisa(true);
        document.querySelector<HTMLElement>(faltan[0] === 'nombre' ? '#te-llamas' : '[data-que] button')?.focus();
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
                <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        <h1 className={TITULO}>{r.titulo}</h1>
                        <p className="mt-2 text-[17px] leading-snug text-muted-foreground">{r.id === 'cliente' ? 'Así saben para quién es.' : 'Con esto te encuentran.'}</p>
                    </div>
                    <PonerFoto alElegir={([f]) => ponPase({ foto: f })} className="pulsable relative shrink-0 rounded-full">
                        <span className="sr-only">{foto ? 'Cambiar la foto' : 'Poner tu foto'}</span>
                        <Avatar src={foto} name={x.nombre.trim() || r.ejemplo} className="h-[84px] w-[84px] text-[34px]" />
                        <span aria-hidden className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-background ring-[3px] ring-background"><Icono n="mas" className="h-[18px] w-[18px]" /></span>
                    </PonerFoto>
                </div>
                <div className="mt-6 space-y-6">
                    <Campo que={elNombre}><input id="te-llamas" value={x.nombre} onChange={e => ponPase({ nombre: e.target.value.slice(0, 60) })} placeholder={r.ejemplo} autoFocus={grande} autoComplete={r.id === 'musico' || r.id === 'cliente' ? 'name' : 'organization'} autoCorrect="off" spellCheck={false} enterKeyHint="next" className={ENTRADA} /></Campo>
                    <Bloque que={elQue} nota={`Hasta ${MAX_PALABRAS}`}><div data-que><Elecciones opciones={[...r.palabras, ...propias.map(q => ({ dice: q, guarda: q }))]} puestas={x.que} otra={r.otra} ejemplo={r.id === 'musico' ? 'Gaitero' : 'Vídeo'} alTocar={q => ponPase({ que: alternar(x.que, q) })} /></div></Bloque>
                    <div>
                        <Campo que={elSitio}><input value={x.ciudad} onChange={e => ponPase({ ciudad: e.target.value.slice(0, 60) })} placeholder="Girona" autoComplete="address-level2" autoCorrect="off" spellCheck={false} enterKeyHint="done" className={ENTRADA} /></Campo>
                        {!x.ciudad.trim() && <div className="mt-2.5 flex flex-wrap gap-2">{CIUDADES.map(c => <Eleccion key={c} puesta={false} onClick={() => ponPase({ ciudad: c })} className="h-10 px-4 text-[15px]">{c}</Eleccion>)}</div>}
                    </div>
                </div>
                {r.id === 'musico' && <button type="button" onClick={() => setWeb(true)} className={cn(ENLACE, 'mt-4')}>¿Tienes web o Instagram? Lo rellenamos</button>}
                {traido && <p className="mt-2 text-[16px] leading-snug text-muted-foreground">De tu web se guarda también {traido}. <button type="button" onClick={() => ponPase({ web: null })} className="font-semibold text-foreground underline underline-offset-4">Quitarlo</button></p>}
                {avisa && faltan.length > 0 && <p role="alert" className={cn(MAL, 'mt-4')}>{faltan[0] === 'nombre' ? 'Falta el nombre.' : r.id === 'cliente' ? 'Falta decir para qué es la música.' : 'Falta elegir lo que haces.'}</p>}
                <button type="submit" className={cn(faltan.length ? GRIS : AMARILLO, 'mt-6 w-full')}>{boton}</button>
                {pie}
            </form>
            {/* Fuera del formulario: dentro hay otro */}
            <Hoja abierta={web} onCerrar={() => setWeb(false)} titulo="Con tu web" izquierda={<BotonHoja onClick={() => setWeb(false)}>Cancelar</BotonHoja>}>
                <RellenarConWeb onAplicar={deLaWeb} actual={{ nombre: x.nombre, ciudad: x.ciudad }} />
            </Hoja>
        </>
    );
}
