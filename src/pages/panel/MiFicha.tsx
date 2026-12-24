import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useTitulo } from '../../hooks/useTitulo';
import { useMiFicha, type Guardado } from '../../hooks/useMiFicha';
import { cuelgaDe } from '../../lib/carteles';
import { subirFotos, type Foto as FotoPuesta } from '../../lib/fotos';
import { IDEAL_PARA, MAX_BIO, type PropuestaPerfil } from '../../lib/leerPerfil';
import { cartaDe, deComas, desdeDe, loQueFalta, rodear, rolDeCara, type Cara } from '../../lib/miFicha';
import { fichaDe } from '../../lib/persona';
import type { Artist, RedesArtista } from '../../types';
import { precioBolo } from '../../components/bolos/tablon';
import { Hoja } from '../../components/cancionero/Hoja';
import { CAMPO_FILA, Cuartilla, Entre, Filita, Filitas, Fotos, PonerFoto } from '../../components/colgar/Extras';
import { MiCarta } from '../../components/mificha/MiCarta';
import { MisVideos } from '../../components/mificha/MisVideos';
import { Presentacion } from '../../components/mificha/Presentacion';
import { Descolgado, Redondo, Titular, Trazo } from '../../components/muro/Descolgado';
import { Etiqueta, Foto } from '../../components/muro/Foto';
import { Escribiendo, PapelSolo } from '../../components/muro/PapelSolo';
import { Celo } from '../../components/muro/Piezas';
import RellenarConWeb from '../../components/perfil/RellenarConWeb';
import { AMARILLO, ENLACE, GRIS } from '../../components/ruta/piezas';
import { pasar } from '../../lib/pasar';
import '../../mificha.css';

const DICE: Record<Guardado, string> = { quieto: 'Se guarda sola', guardando: 'Guardando…', guardado: 'Guardado', esperando: 'Se guardará cuando haya cobertura', mal: 'No se ha guardado.' };
type Dato = Exclude<keyof NonNullable<Artist['ficha']>, 'musicos' | 'idealPara'>;
const DATOS: { clave: Dato; que: string; ejemplo: string }[] = [
    { clave: 'formacion', que: 'Formación', ejemplo: 'Voz, dos guitarras y cajón' }, { clave: 'duracion', que: 'Cuánto dura', ejemplo: 'Dos pases de 45 minutos' }, { clave: 'repertorio', que: 'Repertorio', ejemplo: 'Rumba, pop y versiones' },
    { clave: 'equipo', que: 'Equipo', ejemplo: 'Sonido para 150 personas' }, { clave: 'viaja', que: 'Hasta dónde', ejemplo: 'Cataluña y alrededores' }, { clave: 'idiomas', que: 'Idiomas', ejemplo: 'Castellano y catalán' },
];
const REDES: { clave: keyof RedesArtista; que: string; ejemplo: string }[] = [
    { clave: 'web', que: 'Web', ejemplo: 'tuweb.com' }, { clave: 'instagram', que: 'Instagram', ejemplo: 'instagram.com/tunombre' }, { clave: 'youtube', que: 'YouTube', ejemplo: 'youtube.com/@tucanal' }, { clave: 'tiktok', que: 'TikTok', ejemplo: 'tiktok.com/@tunombre' },
    { clave: 'soundcloud', que: 'SoundCloud', ejemplo: 'soundcloud.com/tunombre' }, { clave: 'bandcamp', que: 'Bandcamp', ejemplo: 'tunombre.bandcamp.com' }, { clave: 'facebook', que: 'Facebook', ejemplo: 'facebook.com/tunombre' },
];

/** Tu ficha, retocada donde se lee: se toca lo que se quiere cambiar y se guarda sola */
export default function MiFicha({ cara }: { cara: Cara }) {
    const { uid, papeles, estado, cambia, guarda, otraVez } = useMiFicha(cara);
    const [cual, setCual] = useState(0), [subiendo, setSubiendo] = useState<FotoPuesta[] | null>(null), [frase, setFrase] = useState<boolean | null>(null), [web, setWeb] = useState(false), [avisa, setAvisa] = useState(false);
    useTitulo('Tu ficha');

    if (papeles === undefined) return <Descolgado ruta="/panel/perfil" vuelve="/profile" papel={<PapelSolo />} ocupado><Escribiendo /></Descolgado>;
    if (!papeles) return (
        <Descolgado ruta="/panel/perfil" vuelve="/profile" papel={<PapelSolo texto="Sin conexión" />}>
            <Titular>No se ha podido abrir tu ficha.</Titular>
            <p className="mt-4 text-[19px] leading-snug text-foreground/80">Hace falta conexión para cambiarla. Lo que ya tienes puesto sigue igual.</p>
            <button type="button" onClick={otraVez} className={`${AMARILLO} mt-7`}>Probar otra vez</button>
        </Descolgado>
    );

    const a = papeles.artista, t = papeles.proveedor, perfil = papeles.perfil;
    // Con el nombre a medio escribir, la ficha sigue siendo la suya
    const f = fichaDe({ ...papeles, artista: a && { ...a, artistName: a.artistName || 'Tu nombre' }, proveedor: t && { ...t, businessName: t.businessName || 'Tu nombre' } })!;
    const nombre = a?.artistName ?? t?.businessName ?? perfil?.displayName ?? '', bio = a?.bio ?? t?.bio ?? (cara === 'sala' ? perfil?.bio : '') ?? '';
    const que = a?.tags ?? t?.services.filter(s => s !== 'Tienda') ?? perfil?.skills ?? [], publica = cara === 'sala' || (a ? a.isPublic : t!.isPublic !== false);
    const faltan = loQueFalta(f, cara, que, bio), ver = a ? `/artist/${a.slug}` : `/profile/${uid}?vista=publica`, abierta = frase ?? !que.length;
    const ponNombre = (n: string) => cambia(a ? { artistName: n } : t ? { businessName: n } : { displayName: n });

    // ── Las fotos: la primera es la que sale en el muro ──
    const suyas = a ? [...new Set([a.profilePhoto, a.coverPhoto, ...[...(a.multimedia?.photos ?? [])].sort((x, y) => x.order - y.order).map(p => p.url)].filter((x): x is string => !!x))] : f.fotos.slice(0, 1);
    const fotos: FotoPuesta[] = subiendo ?? suyas.map(url => ({ url })), puesta = fotos[Math.min(cual, fotos.length - 1)];
    const guardaFotos = (urls: string[]) => cambia(a ? { profilePhoto: urls[0] ?? '', coverPhoto: undefined, multimedia: { ...a.multimedia, videos: a.multimedia?.videos ?? [], photos: urls.slice(1).map((url, order) => ({ id: `foto_${order}_${url.length}`, url, order })) } } : { photoURL: urls[0] ?? '' });
    const ponFotos = async (fs: FotoPuesta[]) => {
        if (!fs.some(x => x.archivo)) { guardaFotos(fs.map(x => x.url)); return; }
        setSubiendo(fs);
        try { guardaFotos(await subirFotos(fs, `${a ? 'artists' : 'users'}/${uid}/ficha_${Date.now()}`)); }
        catch (e) { console.error('La foto:', e); toast.error('La foto no ha subido. Mira la conexión y prueba otra vez.'); }
        finally { setSubiendo(null); }
    };
    const primera = () => { const n = [fotos[cual], ...fotos.filter((_, i) => i !== cual)]; setCual(0); void ponFotos(n); };

    const vaA = (id: string) => {
        if (id === 'que') { setFrase(true); window.setTimeout(() => document.querySelector<HTMLElement>('.retoca-frase .palabra')?.focus(), 60); return; }
        const e = document.getElementById(id);
        e?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        e?.querySelector<HTMLElement>('input, textarea, button')?.focus({ preventScroll: true });
    };
    const colgar = () => {
        if (nombre.trim().length < 2 || !que.length) { setAvisa(true); if (nombre.trim().length >= 2) vaA('que'); return; }
        setAvisa(false); cambia({ isPublic: true }); guarda();
        toast.success('Tu ficha ya está en el muro');
    };
    const deLaWeb = (p: PropuestaPerfil) => {
        if (!a) return;
        cambia({
            ...(p.nombre ? { artistName: p.nombre.slice(0, 80) } : {}), ...(p.ciudad ? { city: p.ciudad } : {}), ...(p.bio ? { bio: p.bio.slice(0, MAX_BIO) } : {}), ...(p.generos?.length ? { genres: [...new Set([...a.genres, ...p.generos])].slice(0, 6) } : {}),
            ...(p.ficha ? { ficha: { ...a.ficha, ...p.ficha } } : {}), ...(p.redes ? { redes: { ...a.redes, ...p.redes } } : {}),
        });
        setWeb(false);
    };
    const accion = publica ? <Link to={ver} onClick={guarda} className={`${GRIS} max-md:flex-1`}>Ver cómo queda</Link> : <button type="button" onClick={colgar} className={`${AMARILLO} max-md:flex-1`}>Colgarla en el muro</button>;
    const estadoDice = <span role="status" className={estado === 'mal' ? 'font-semibold text-destructive' : ''}>{DICE[estado]}{estado === 'mal' && <button type="button" onClick={guarda} className="ml-2 min-h-[44px] font-semibold underline underline-offset-4">Probar otra vez</button>}</span>;

    return (
        <Descolgado ruta="/panel/perfil" vuelve="/profile"
            papel={<>
                <div id="foto" className="colgado es-ficha retrato-grande" style={cuelgaDe(a ? `artista_${a.id}` : f.uid, 1.8) as CSSProperties}>
                    <span aria-hidden className="colgado-sombra" />
                    <Foto key={puesta?.url} src={puesta?.url} dibujo={f.dibujo} nombre={nombre || 'Tu nombre'} hueco="0.94" prioridad>
                        <PonerFoto alElegir={([x]) => { const n = [...fotos]; n[Math.min(cual, Math.max(0, n.length - 1))] = x; void ponFotos(n); }} className="pon-foto"><span>{subiendo ? 'Subiendo…' : fotos.length ? 'Cambiar foto' : 'Pon una foto'}</span></PonerFoto>
                    </Foto>
                    <Celo clave={f.uid} />
                    {f.precio && <Etiqueta cifra={precioBolo(f.precio)} nota="desde" />}
                </div>
                {a && fotos.length > 0 && <Fotos fotos={fotos} cual={cual} max={7} alElegir={setCual} alCambiar={fs => void ponFotos(fs)} />}
                {cual > 0 && cual < fotos.length && <p className="mt-3 text-center"><button type="button" onClick={primera} className={ENLACE}>Poner esta la primera</button></p>}
            </>}
            arriba={publica ? <Redondo onClick={() => void pasar({ titulo: nombre, texto: f.frase, ruta: ver })} etiqueta="Compartir tu ficha"><Trazo n="compartir" /></Redondo> : undefined}
            barra={accion}>

            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h1 className="font-mano text-[29px] font-normal leading-none text-foreground md:text-[36px]">Tu ficha</h1>
                <p className="text-[15px] text-muted-foreground md:text-[16px]">{estadoDice}</p>
            </div>
            <Nombre valor={nombre} alEscribir={ponNombre} mal={avisa && nombre.trim().length < 2} />
            <button type="button" aria-expanded={abierta} onClick={() => { if (cara === 'sala' && bio && f.frase === bio) vaA('bio'); else setFrase(!abierta); }} className="frase-toca">{f.frase}</button>
            {!abierta && <button type="button" onClick={() => setFrase(true)} className={`${ENLACE} mt-1`}>{cara === 'musico' ? 'Cambiar qué tocas y dónde' : 'Cambiar qué haces y dónde'}</button>}
            {avisa && !que.length && <p role="alert" className="mt-3 text-[17px] font-semibold text-destructive">Antes de colgarla, rodea {cara === 'musico' ? 'lo que tocas' : 'lo que haces'}.</p>}
            {abierta && <div className="mt-6"><Presentacion cara={cara} papeles={papeles} cambia={x => { setFrase(true); cambia(x); }} />{que.length > 0 && <button type="button" onClick={() => setFrase(false)} className={`${ENLACE} mt-3`}>Ya está</button>}</div>}

            <div className="mt-7 md:mt-8">
                {cara !== 'sala' && <p className="text-[21px] font-bold leading-snug tracking-tight text-foreground md:text-[24px]">{publica ? 'La ve todo el mundo.' : 'De momento solo la ves tú.'}</p>}
                {faltan.length > 0 && <p className="mt-1 text-[17px] leading-[1.9] text-foreground/80 md:text-[18px]">Aún falta {faltan.map((x, i) => <span key={x.id}>{i > 0 && (i === faltan.length - 1 ? ' y ' : ', ')}<button type="button" onClick={() => vaA(x.id)} className="font-semibold text-foreground underline decoration-primary decoration-[3px] underline-offset-[6px]">{x.dice}</button></span>)}.</p>}
                <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2">
                    <span className="max-md:hidden">{accion}</span>
                    {cara !== 'sala' && publica && <button type="button" onClick={() => cambia({ isPublic: false })} className={ENLACE}>Quitarla del muro</button>}
                    {a && <button type="button" onClick={() => setWeb(true)} className={ENLACE}>Rellenarla con tu web o tu Instagram</button>}
                </div>
            </div>

            {cara !== 'sala' && <MiCarta carta={cartaDe(a ?? t)} cara={cara} rol={rolDeCara(cara, t?.services)} varios={f.varios} alCambiar={packages => cambia({ packages, priceFrom: desdeDe(packages) })} />}
            <div id="bio" className="mt-12 md:mt-14"><Cuartilla titulo={cara === 'sala' ? 'Cómo es' : f.varios ? 'Quiénes sois' : 'Quién eres'} valor={bio} max={MAX_BIO} ejemplo={cara === 'musico' ? f.varios ? 'De dónde venís, qué pasa en un concierto vuestro y con quién habéis tocado.' : 'De dónde vienes, qué pasa cuando tocas y con quién has tocado.' : cara === 'tecnico' ? 'Con qué mesas trabajas, qué bolos has hecho y cómo llevas una prueba.' : 'Cuánta gente cabe, qué música programáis y qué equipo hay.'} alEscribir={v => cambia({ bio: v })} /></div>

            {a && <div className="mt-12"><Filitas>
                {DATOS.map(d => <Filita key={d.clave} que={d.que}><input value={a.ficha?.[d.clave] ?? ''} maxLength={160} placeholder={d.ejemplo} onChange={e => cambia({ ficha: { ...a.ficha, [d.clave]: e.target.value || undefined } })} className={CAMPO_FILA} /></Filita>)}
                <Filita que="Va bien en" sinCampo><Varias opciones={IDEAL_PARA} puestas={a.ficha?.idealPara ?? []} alTocar={x => cambia({ ficha: { ...a.ficha, idealPara: rodear(a.ficha?.idealPara ?? [], x, 6) } })} /></Filita>
            </Filitas></div>}
            {t && <div className="mt-12"><Filitas>
                <Filita que={rolDeCara('tecnico', t.services) === 'tienda' ? 'Qué tenéis' : 'Qué llevas'}><Comas valor={t.equipmentTypes ?? []} ejemplo="Mesa X32, 4 altavoces, luces" alEscribir={equipmentTypes => cambia({ equipmentTypes })} /></Filita>
                <Filita que="Trabajas" sinCampo><Entre puesta={t.providerType} opciones={[{ valor: 'freelance', pastilla: 'Por libre' }, { valor: 'empresa', pastilla: 'Con empresa' }]} alElegir={v => v && cambia({ providerType: v })} /></Filita>
                <Filita que="Eres tienda" sinCampo><Entre puesta={t.services.includes('Tienda') ? 'si' : 'no'} opciones={[{ valor: 'si', pastilla: 'Sí' }, { valor: 'no', pastilla: 'No' }]} alElegir={v => v && cambia({ services: v === 'si' ? ['Tienda', ...t.services.filter(s => s !== 'Tienda')] : t.services.filter(s => s !== 'Tienda') })} /></Filita>
            </Filitas></div>}

            {a && <MisVideos m={{ ...a.multimedia, videos: a.multimedia?.videos ?? [], photos: a.multimedia?.photos ?? [] }} alCambiar={multimedia => cambia({ multimedia })} />}
            {a && <details className="mis-redes">
                <summary>Tu web y tus redes</summary>
                <p>No salen en tu ficha: la gente te escribe por Musikeeo.</p>
                <Filitas>{REDES.map(r => <Filita key={r.clave} que={r.que}><input value={a.redes?.[r.clave] ?? ''} inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder={r.ejemplo} maxLength={300}
                    onChange={e => cambia({ redes: { ...a.redes, [r.clave]: e.target.value.trim() || undefined } })}
                    onBlur={e => { const v = e.target.value.trim(); if (v && !/^https?:\/\//i.test(v)) cambia({ redes: { ...a.redes, [r.clave]: `https://${v}` } }); }} className={CAMPO_FILA} /></Filita>)}</Filitas>
            </details>}

            <Hoja abierta={web} onCerrar={() => setWeb(false)} titulo="Con lo que pone en tu web">
                <div className="px-4 pb-6"><RellenarConWeb onAplicar={deLaWeb} actual={{ nombre, ciudad: a?.city, bio }} className="border-0 bg-transparent p-0 shadow-none" /></div>
            </Hoja>
        </Descolgado>
    );
}

/** Tu nombre, escrito en grande: se toca y se cambia ahí mismo */
function Nombre({ valor, mal, alEscribir }: { valor: string; mal: boolean; alEscribir: (t: string) => void }) {
    const campo = useRef<HTMLTextAreaElement>(null);
    useLayoutEffect(() => {
        const c = campo.current, mide = () => { if (c) { c.style.height = 'auto'; c.style.height = `${c.scrollHeight}px`; } };
        mide();
        window.addEventListener('resize', mide);
        return () => window.removeEventListener('resize', mide);
    }, [valor]);
    useEffect(() => { if (mal) campo.current?.focus(); }, [mal]);
    return (
        <>
            <textarea ref={campo} rows={1} aria-label="Tu nombre o el de tu banda" aria-invalid={mal} value={valor} placeholder="Tu nombre" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done"
                onChange={e => alEscribir(e.target.value.replace(/\n/g, ' ').slice(0, 80))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} className="nombre-toca" />
            {mal && <p role="alert" className="mt-2 text-[17px] font-semibold text-destructive">Falta tu nombre.</p>}
        </>
    );
}

const Varias = ({ opciones, puestas, alTocar }: { opciones: string[]; puestas: string[]; alTocar: (x: string) => void }) => (
    <div className="flex flex-wrap gap-1.5 py-2">
        {[...opciones, ...puestas.filter(x => !opciones.includes(x))].map(o => <button key={o} type="button" aria-pressed={puestas.includes(o)} onClick={() => alTocar(o)} className={`pulsable h-10 rounded-full px-4 text-[15px] font-semibold ${puestas.includes(o) ? 'bg-foreground text-background' : 'bg-fill text-foreground'}`}>{o}</button>)}
    </div>
);

/** Una lista escrita seguida. Mientras se escribe manda lo escrito: la coma recién puesta no desaparece */
function Comas({ valor, ejemplo, alEscribir }: { valor: string[]; ejemplo: string; alEscribir: (xs: string[]) => void }) {
    const [t, setT] = useState(() => valor.join(', '));
    return <input value={t} maxLength={240} placeholder={ejemplo} onChange={e => { setT(e.target.value); alEscribir(deComas(e.target.value)); }} onBlur={() => setT(deComas(t).join(', '))} className={CAMPO_FILA} />;
}
