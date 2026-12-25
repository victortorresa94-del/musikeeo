import { useId, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { MAX_TEXTO_PEGADO, normalizarEnlace, type FichaPropuesta, type PropuestaPerfil, type RespuestaLeerPerfil } from '../../lib/leerPerfil';
import { leerPerfilRemoto, type EntradaLeerPerfil } from '../../services/leerPerfilService';
import type { RedesArtista } from '../../types';
import { Campo, Casilla } from '../ui/campos';
import { AMARILLO, ENLACE, ENTRADA, MAL } from '../ui/estilos';

// «¿Tienes web o Instagram? Lo rellenamos»: va dentro de una hoja. La página la lee el servidor, aquí
// se enseña lo que pone, línea a línea, y la persona quita lo que no quiere antes de llevarlo a su ficha.

export type CampoPerfil = 'nombre' | 'ciudad' | 'bio' | 'generos' | 'ficha' | 'redes';

interface Props {
    /** Lo marcado */
    onAplicar: (p: PropuestaPerfil) => void;
    /** Los campos que admite esta pantalla (por defecto, todos) */
    campos?: CampoPerfil[];
    /** Lo que ya hay puesto, para avisar de lo que se cambia */
    actual?: { nombre?: string; ciudad?: string; bio?: string };
}

type Fase = 'inicio' | 'leyendo' | 'propuesta';

const ETIQUETA_FICHA: Record<keyof FichaPropuesta, string> = {
    formacion: 'Formación', musicos: 'Músicos', duracion: 'Duración', repertorio: 'Repertorio',
    equipo: 'Equipo', viaja: 'Viaja', idiomas: 'Idiomas', idealPara: 'Ideal para',
};
const ETIQUETA_RED: Record<keyof RedesArtista, string> = {
    web: 'Web', instagram: 'Instagram', youtube: 'YouTube', spotify: 'Spotify',
    soundcloud: 'SoundCloud', bandcamp: 'Bandcamp', tiktok: 'TikTok', facebook: 'Facebook',
};

/** «https://www.instagram.com/rumbasur/» → «@rumbasur»; el resto, sin https ni www */
function enlaceCorto(red: keyof RedesArtista, url: string) {
    const m = url.match(/instagram\.com\/([^/]+)/);
    if (red === 'instagram' && m) return `@${m[1]}`;
    return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

interface Fila { clave: string; etiqueta: string; valor: string; ahora?: string }

function filasDe(p: PropuestaPerfil, campos: CampoPerfil[], actual: Props['actual'] = {}): Fila[] {
    const filas: Fila[] = [];
    const distinto = (a?: string, b?: string) => (a && b && a.trim() !== b.trim() ? `Ahora pone «${a.trim()}»` : undefined);
    if (campos.includes('nombre') && p.nombre) filas.push({ clave: 'nombre', etiqueta: 'Nombre', valor: p.nombre, ahora: distinto(actual.nombre, p.nombre) });
    if (campos.includes('ciudad') && p.ciudad) filas.push({ clave: 'ciudad', etiqueta: 'Ciudad', valor: p.ciudad, ahora: distinto(actual.ciudad, p.ciudad) });
    if (campos.includes('bio') && p.bio) filas.push({ clave: 'bio', etiqueta: 'Presentación', valor: p.bio, ahora: actual.bio?.trim() ? 'Cambia la que tienes' : undefined });
    if (campos.includes('generos') && p.generos?.length) filas.push({ clave: 'generos', etiqueta: 'Estilos', valor: p.generos.join(', ') });
    if (campos.includes('ficha') && p.ficha) {
        for (const k of Object.keys(ETIQUETA_FICHA) as (keyof FichaPropuesta)[]) {
            const v = p.ficha[k];
            if (v === undefined || (Array.isArray(v) && !v.length)) continue;
            filas.push({ clave: `ficha.${k}`, etiqueta: ETIQUETA_FICHA[k], valor: Array.isArray(v) ? v.join(', ') : String(v) });
        }
    }
    if (campos.includes('redes') && p.redes) {
        for (const k of Object.keys(ETIQUETA_RED) as (keyof RedesArtista)[]) {
            const v = p.redes[k];
            if (v) filas.push({ clave: `redes.${k}`, etiqueta: ETIQUETA_RED[k], valor: enlaceCorto(k, v) });
        }
    }
    return filas;
}

/** Solo lo marcado */
function elegido(p: PropuestaPerfil, claves: Set<string>): PropuestaPerfil {
    const out: PropuestaPerfil = {};
    if (claves.has('nombre') && p.nombre) out.nombre = p.nombre;
    if (claves.has('ciudad') && p.ciudad) out.ciudad = p.ciudad;
    if (claves.has('bio') && p.bio) out.bio = p.bio;
    if (claves.has('generos') && p.generos) out.generos = p.generos;
    const ficha: FichaPropuesta = {};
    for (const k of Object.keys(p.ficha || {}) as (keyof FichaPropuesta)[]) {
        if (claves.has(`ficha.${k}`)) Object.assign(ficha, { [k]: p.ficha![k] });
    }
    if (Object.keys(ficha).length) out.ficha = ficha;
    const redes: RedesArtista = {};
    for (const k of Object.keys(p.redes || {}) as (keyof RedesArtista)[]) {
        if (claves.has(`redes.${k}`)) redes[k] = p.redes![k];
    }
    if (Object.keys(redes).length) out.redes = redes;
    return out;
}

export default function RellenarConWeb({ onAplicar, campos = ['nombre', 'ciudad', 'bio', 'generos', 'ficha', 'redes'], actual }: Props) {
    const id = useId();
    const [fase, setFase] = useState<Fase>('inicio');
    const [enlace, setEnlace] = useState('');
    const [texto, setTexto] = useState('');
    const [verTexto, setVerTexto] = useState(false);
    const [leyendo, setLeyendo] = useState<'web' | 'instagram' | 'texto'>('web');
    const [error, setError] = useState('');
    const [resp, setResp] = useState<RespuestaLeerPerfil | null>(null);
    const [marcados, setMarcados] = useState<Set<string>>(new Set());

    const filas = useMemo(() => (resp ? filasDe(resp.propuesta, campos, actual) : []), [resp, campos, actual]);

    const leer = async (entrada: EntradaLeerPerfil) => {
        const anterior = resp;
        setError('');
        const n = 'url' in entrada ? normalizarEnlace(entrada.url) : null;
        setLeyendo(!n ? 'texto' : 'instagram' in n && n.instagram ? 'instagram' : 'web');
        setFase('leyendo');
        const r = await leerPerfilRemoto(entrada);
        if (!r.ok) {
            setError(r.mensaje);
            if (r.pedirTexto) setVerTexto(true);
            setFase(anterior ? 'propuesta' : 'inicio');
            return;
        }
        // Al pegar la bio después de un Instagram que no se pudo leer, se queda su enlace (y su nombre)
        const propuesta: PropuestaPerfil = 'texto' in entrada && anterior
            ? { ...r.propuesta, nombre: r.propuesta.nombre || anterior.propuesta.nombre, redes: { ...anterior.propuesta.redes, ...r.propuesta.redes } }
            : r.propuesta;
        const nueva = { ...r, propuesta, ...('texto' in entrada ? { pedirTexto: false, aviso: undefined } : {}) };
        setResp(nueva);
        setMarcados(new Set(filasDe(propuesta, campos, actual).map(f => f.clave)));
        if (nueva.pedirTexto) setVerTexto(true);
        if ('texto' in entrada) { setVerTexto(false); setTexto(''); }
        setFase('propuesta');
    };

    const leerEnlace = () => {
        const n = normalizarEnlace(enlace);
        if ('error' in n) {
            setError(n.error === 'vacio' ? 'Pega el enlace de tu web o de tu Instagram.' : 'Ese enlace no parece una web. Revísalo o pega tu bio aquí.');
            if (n.error !== 'vacio') setVerTexto(true);
            return;
        }
        setResp(null);
        void leer({ url: enlace.trim() });
    };

    const reiniciar = () => { setFase('inicio'); setResp(null); setError(''); setVerTexto(false); setEnlace(''); setTexto(''); };
    const alternar = (clave: string) => setMarcados(m => { const n = new Set(m); if (n.has(clave)) n.delete(clave); else n.add(clave); return n; });

    const ocupado = fase === 'leyendo', hay = fase === 'propuesta' && !!resp && filas.length > 0, leido = hay && !verTexto;
    const pon = () => { if (resp) onAplicar(elegido(resp.propuesta, marcados)); };
    const origen = resp?.fuente === 'texto' ? 'tu texto' : resp?.fuente === 'instagram' ? 'tu Instagram' : 'tu web';
    return (
        <div className="px-5 pb-7 pt-2">
            {!hay && <form onSubmit={e => { e.preventDefault(); leerEnlace(); }}>
                <Campo que="Tu web o tu Instagram"><input id={`${id}-enlace`} value={enlace} onChange={e => { setEnlace(e.target.value.slice(0, 2048)); setError(''); }} disabled={ocupado}
                    type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" placeholder="tuweb.com o @tuinstagram" className={ENTRADA} /></Campo>
                {!verTexto && <button type="submit" disabled={ocupado || !enlace.trim()} aria-busy={ocupado} className={cn(AMARILLO, 'mt-4 w-full disabled:opacity-45')}>{ocupado ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Leyendo" /> : 'Leerla'}</button>}
            </form>}

            <div aria-live="polite">
                {ocupado && <p className="mt-3 text-[16px] text-muted-foreground">{leyendo === 'instagram' ? 'Leyendo tu Instagram.' : leyendo === 'texto' ? 'Leyendo tu texto.' : 'Leyendo tu web.'}</p>}
                {error && !ocupado && <p className={cn(MAL, 'mt-3')}>{error}</p>}
                {resp?.aviso && fase === 'propuesta' && <p className="mt-3 text-[17px] font-semibold leading-snug text-foreground">{resp.aviso}</p>}
            </div>

            {fase === 'inicio' && !verTexto && <p className="mt-2 text-center"><button type="button" onClick={() => setVerTexto(true)} className={ENLACE}>No tengo, pego un texto</button></p>}
            {verTexto && (
                <div className="mt-5">
                    <Campo que="Tu presentación, o el texto de tu web"><textarea value={texto} onChange={e => setTexto(e.target.value.slice(0, MAX_TEXTO_PEGADO))} rows={5} disabled={ocupado} placeholder="Somos una banda de rumba de Barcelona. Tocamos en bodas y fiestas." className={cn(ENTRADA, 'h-auto resize-none py-3.5 leading-snug')} /></Campo>
                    <button type="button" onClick={() => void leer({ texto })} disabled={ocupado || texto.trim().length < 20} aria-busy={ocupado} className={cn(AMARILLO, 'mt-4 w-full disabled:opacity-45')}>{ocupado ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Leyendo" /> : 'Leerlo'}</button>
                    {hay && <p className="mt-1 text-center"><button type="button" onClick={pon} className={ENLACE}>Poner solo el enlace</button></p>}
                </div>
            )}

            {leido && (
                <>
                    <p className="text-[17px] leading-snug text-muted-foreground">{resp.modo === 'ia' ? `Lo ha redactado una IA con lo que pone ${origen}, así que léelo.` : `Esto pone ${origen}.`} Quita lo que no quieras.</p>
                    <ul className="mt-3 divide-y divide-hairline">
                        {filas.map(f => {
                            const va = marcados.has(f.clave);
                            return (
                                <li key={f.clave} className="py-3.5">
                                    <Casilla puesta={va} alCambiar={() => alternar(f.clave)} className="items-start">
                                        <span className="block text-[15px] text-muted-foreground">{f.etiqueta}</span>
                                        <span className={cn('mt-0.5 block text-[17px] leading-snug [overflow-wrap:anywhere]', va ? 'text-foreground' : 'text-muted-foreground line-through')}>{f.valor}</span>
                                        {f.ahora && <span className="mt-1 block text-[14px] leading-snug">{f.ahora}</span>}
                                    </Casilla>
                                </li>
                            );
                        })}
                    </ul>
                    <button type="button" onClick={pon} disabled={!marcados.size} className={cn(AMARILLO, 'mt-5 w-full disabled:opacity-45')}>Ponerlo en mi ficha</button>
                    <p className="mt-1 text-center"><button type="button" onClick={reiniciar} className={ENLACE}>Leer otra</button></p>
                </>
            )}
        </div>
    );
}
