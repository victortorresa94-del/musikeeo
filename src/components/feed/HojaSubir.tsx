import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHayRed, useMedia } from '../../hooks/useMedia';
import { dejarlo, subir, subirOtraVez, type Subida } from '../../lib/subida';
import { cn } from '../../lib/utils';
import { POST_LIMITS, isVideoFile, videoPoster } from '../../services/postService';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { Campo, Texto } from '../ui/campos';
import { AMARILLO, GRIS, MAL } from '../ui/estilos';

const FOTOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], VIDEOS = ['video/mp4', 'video/quicktime', 'video/webm'];
const QUE_ENSENA = { musician: 'Que te vean tocando', provider: 'Que vean cómo trabajas', organizer: 'Enseña cómo suena tu sitio' };
interface Elegido { archivo: File; url: string; video: boolean; mini: Blob | null }

const dura = (s: number) => s < 120 ? `${Math.round(s)} segundos` : `${Math.floor(s / 60)} min${Math.round(s % 60) ? ` y ${Math.round(s % 60)} s` : ''}`;
/** El archivo, listo para verlo, o por qué no vale */
async function leer(f: File): Promise<Elegido | string> {
    const video = isVideoFile(f), mega = f.size / 1024 / 1024, max = video ? POST_LIMITS.videoMB : f.type === 'image/gif' ? 10 : POST_LIMITS.imageMB;
    if (!(video ? VIDEOS : FOTOS).includes(f.type)) return video ? 'Ese vídeo no se puede poner. Tiene que ser MP4 o MOV.' : 'Eso no se puede poner. Elige una foto o un vídeo.';
    if (mega > max) return `Pesa ${Math.round(mega)} MB y caben ${max}. ${video ? 'Recórtalo en el móvil' : 'Hazla más pequeña'} y prueba otra vez.`;
    const { blob, duration } = video ? await videoPoster(f) : { blob: null, duration: 0 };
    if (duration > POST_LIMITS.videoSeconds + 1) return `Dura ${dura(duration)} y caben ${POST_LIMITS.videoSeconds} segundos. Recórtalo en el móvil y prueba otra vez.`;
    return { archivo: f, url: URL.createObjectURL(f), video, mini: blob };
}

/** Subir un vídeo o una foto: se elige, se cuenta y se publica. Lo elegido y lo escrito se quedan si se cierra sin querer */
export function HojaSubir({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
    const { user, userProfile } = useAuth(), dedo = useMedia('(pointer: coarse)'), galeria = useRef<HTMLInputElement>(null), camara = useRef<HTMLInputElement>(null);
    const [x, setX] = useState<Elegido | null>(null), [texto, setTexto] = useState(''), [fallo, setFallo] = useState(''), [leyendo, setLeyendo] = useState(false), [encima, setEncima] = useState(false);
    const elige = async (f?: File) => {
        if (!f) return;
        setFallo(''); setLeyendo(true);
        const r = await leer(f);
        setLeyendo(false);
        if (typeof r === 'string') { setFallo(r); return; }
        if (x) URL.revokeObjectURL(x.url);
        setX(r);
    };
    const suelta = (e: DragEvent) => { e.preventDefault(); setEncima(false); void elige(e.dataTransfer.files[0]); };
    const publicar = () => {
        if (!x || !user) return;
        subir({
            file: x.archivo, caption: texto, poster: x.mini,
            author: { uid: user.uid, name: userProfile?.displayName || user.displayName || 'Alguien de Musikeeo', photo: userProfile?.photoURL || user.photoURL || undefined, role: userProfile?.primaryMode, genres: userProfile?.genres, location: userProfile?.location },
        }, x.mini ? URL.createObjectURL(x.mini) : x.url);
        setX(null); setTexto(''); onCerrar(); window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const cerrar = useCallback(() => { setFallo(''); onCerrar(); }, [onCerrar]);
    const entrada = (ref: typeof galeria, accept: string, capture?: 'environment') => <input ref={ref} type="file" hidden accept={accept} capture={capture} onChange={e => { void elige(e.target.files?.[0]); e.target.value = ''; }} />;
    return (
        <Hoja abierta={abierta} onCerrar={cerrar} titulo="Subir al feed" izquierda={<BotonHoja onClick={cerrar}>Cancelar</BotonHoja>}
            pie={x && <button type="button" onClick={publicar} className={cn(AMARILLO, 'w-full')}>Publicar</button>}>
            <div className="px-4 pb-5 pt-2" onDragOver={e => { e.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)} onDrop={suelta}>
                {entrada(galeria, [...FOTOS, ...VIDEOS].join(','))}{entrada(camara, 'video/*', 'environment')}
                {x ? <>
                    <div className="relative mx-auto aspect-[4/5] h-[min(44dvh,430px)] overflow-hidden rounded-[20px] bg-fill">
                        {x.video ? <video src={x.url} autoPlay muted loop playsInline className="h-full w-full object-cover" /> : <img src={x.url} alt="Lo que vas a publicar" className="h-full w-full object-cover" />}
                        <button type="button" onClick={() => galeria.current?.click()} className="pulsable absolute bottom-3 right-3 h-10 rounded-full bg-white px-4 text-[15px] font-semibold text-[#0E0E11] shadow-e2">Cambiar</button>
                    </div>
                    {fallo && <p role="alert" className={cn(MAL, 'mt-4')}>{fallo}</p>}
                    <Campo que="Cuéntalo" className="mt-5"><Texto valor={texto} max={POST_LIMITS.caption} filas={2} ejemplo={x.video ? 'Qué suena, dónde fue y quién toca' : 'Dónde fue y quién sale'} alEscribir={setTexto} /></Campo>
                </> : <>
                    <button type="button" onClick={() => galeria.current?.click()} aria-busy={leyendo} className={cn('flex h-[min(38dvh,330px)] w-full flex-col items-center justify-center rounded-[22px] bg-pastel-melocoton px-6 text-center', encima && 'ring-2 ring-inset ring-foreground')}>
                        <img src="/images/3d/video.webp" alt="" className={cn('h-[52%] w-auto object-contain', leyendo && 'animate-pulse')} />
                        <span className="mt-4 block text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-foreground text-balance">{QUE_ENSENA[userProfile?.primaryMode ?? 'musician']}</span>
                        <span className="mt-1.5 block text-[16px] leading-snug text-foreground/70 text-balance">Un vídeo de hasta {POST_LIMITS.videoSeconds} segundos o una foto</span>
                    </button>
                    {fallo && <p role="alert" className={cn(MAL, 'mt-4 text-center')}>{fallo}</p>}
                    <button type="button" onClick={() => galeria.current?.click()} disabled={leyendo} className={cn(AMARILLO, 'mt-4 w-full')}>{leyendo ? 'Un segundo…' : dedo ? 'Elegir del móvil' : 'Elegir un archivo'}</button>
                    {dedo && <button type="button" onClick={() => camara.current?.click()} disabled={leyendo} className={cn(GRIS, 'mt-2.5 w-full')}>Grabar ahora</button>}
                </>}
                <p className="mt-4 text-center text-[14px] leading-snug text-muted-foreground text-balance">Solo lo que sea tuyo o tengas permiso para compartir.</p>
            </div>
        </Hoja>
    );
}

/** Lo que se está subiendo, arriba del Feed: cuánto le falta o qué hacer si no ha salido */
export function FilaSubida({ s }: { s: Subida }) {
    const falla = s.estado === 'falla', red = useHayRed(), cien = Math.round(s.va * 100), ref = useRef<HTMLDivElement>(null);
    useEffect(() => { ref.current?.style.setProperty('--va', String(s.va)); }, [s.va]);
    return (
        <div ref={ref} role="status" className="flex items-center gap-3.5 rounded-[20px] bg-fill p-2.5 pr-3.5">
            <img src={s.mini} alt="" className="h-14 w-14 shrink-0 rounded-[13px] object-cover" />
            <div className="min-w-0 flex-1">
                <p className="text-[16px] font-semibold leading-snug text-foreground">{falla ? 'No se ha subido' : !red ? 'Sin cobertura. Sigue en cuanto vuelva' : cien >= 100 ? 'Un segundo más…' : `Subiendo ${s.video ? 'tu vídeo' : 'tu foto'}`}</p>
                {falla ? <p className="text-[15px] leading-snug text-muted-foreground">Mira si tienes cobertura.</p>
                    : <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-fill-strong"><span className="block h-full origin-left scale-x-[max(0.03,var(--va))] rounded-full bg-foreground transition-transform duration-300" /></span>}
            </div>
            {falla && <>
                <button type="button" onClick={subirOtraVez} className="pulsable h-10 shrink-0 rounded-full bg-foreground px-4 text-[15px] font-semibold text-background">Reintentar</button>
                <button type="button" onClick={dejarlo} aria-label="Dejarlo" className="pulsable -mr-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground"><X className="h-5 w-5" strokeWidth={2.4} /></button>
            </>}
        </div>
    );
}
