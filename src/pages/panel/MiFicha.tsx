import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Share } from 'lucide-react';
import { toast } from 'sonner';
import { useMiFicha, type Guardado } from '../../hooks/useMiFicha';
import { useTitulo } from '../../hooks/useTitulo';
import { subirFotos, type Foto as FotoPuesta } from '../../lib/fotos';
import { IDEAL_PARA, MAX_BIO, type PropuestaPerfil } from '../../lib/leerPerfil';
import { cartaDe, deComas, desdeDe, loQueFalta, rodear, rolDeCara, type Cara } from '../../lib/miFicha';
import { personaDe, personaDeTecnico } from '../../lib/oferta';
import { pasar } from '../../lib/pasar';
import { fichaDe } from '../../lib/persona';
import { mayuscula } from '../../lib/texto';
import { cn } from '../../lib/utils';
import type { Artist, RedesArtista } from '../../types';
import { BotonHoja, Hoja } from '../../components/cancionero/Hoja';
import { Entre, Fotos, PonerFoto } from '../../components/colgar/Extras';
import { MiCarta } from '../../components/mificha/MiCarta';
import { MisVideos } from '../../components/mificha/MisVideos';
import { Presentacion } from '../../components/mificha/Presentacion';
import RellenarConWeb from '../../components/perfil/RellenarConWeb';
import { Vacio } from '../../components/tarjetas/Controles';
import { TarjetaGente, TarjetaSala } from '../../components/tarjetas/Tarjetas';
import { Bloque, Campo, Elecciones, Texto } from '../../components/ui/campos';
import { Escribir } from '../../components/ui/Escribir';
import { AMARILLO, ENLACE, ENTRADA, GRIS, MAL } from '../../components/ui/estilos';
import { CAMPO_FILA, FilaBoton, Filita, Filitas } from '../../components/ui/filitas';

const DICE: Record<Guardado, string> = { quieto: 'Se guarda sola', guardando: 'Guardando…', guardado: 'Guardado', esperando: 'Esperando conexión', mal: 'Sin guardar.' };
type Dato = Exclude<keyof NonNullable<Artist['ficha']>, 'musicos' | 'idealPara'>;
const DATOS: { clave: Dato; que: string; ejemplo: string }[] = [
    { clave: 'formacion', que: 'Formación', ejemplo: 'Voz, dos guitarras y cajón' }, { clave: 'duracion', que: 'Duración', ejemplo: 'Dos pases de 45 minutos' }, { clave: 'repertorio', que: 'Repertorio', ejemplo: 'Rumba, pop y versiones' },
    { clave: 'equipo', que: 'Equipo', ejemplo: 'Sonido para 150 personas' }, { clave: 'viaja', que: 'Hasta dónde', ejemplo: 'Cataluña y alrededores' }, { clave: 'idiomas', que: 'Idiomas', ejemplo: 'Castellano y catalán' },
];
const REDES: { clave: keyof RedesArtista; que: string; ejemplo: string }[] = [
    { clave: 'web', que: 'Web', ejemplo: 'tuweb.com' }, { clave: 'instagram', que: 'Instagram', ejemplo: 'instagram.com/tunombre' }, { clave: 'youtube', que: 'YouTube', ejemplo: 'youtube.com/@tucanal' }, { clave: 'tiktok', que: 'TikTok', ejemplo: 'tiktok.com/@tunombre' },
    { clave: 'soundcloud', que: 'SoundCloud', ejemplo: 'soundcloud.com/tunombre' }, { clave: 'bandcamp', que: 'Bandcamp', ejemplo: 'tunombre.bandcamp.com' }, { clave: 'facebook', que: 'Facebook', ejemplo: 'facebook.com/tunombre' },
];

/** Tu ficha: lo que ve quien te va a pedir un bolo. Se rellena por partes y se guarda sola */
export default function MiFicha({ cara }: { cara: Cara }) {
    const { uid, papeles, estado, cambia, guarda, otraVez } = useMiFicha(cara);
    const [subiendo, setSubiendo] = useState<FotoPuesta[] | null>(null), [hoja, setHoja] = useState<'web' | 'redes' | null>(null), [avisa, setAvisa] = useState(false);
    useTitulo('Tu ficha');

    if (papeles === undefined) return <Escribir titulo="Tu ficha" atras="/profile" ocupado><EnBlanco /></Escribir>;
    if (!papeles) return <Escribir titulo="Tu ficha" atras="/profile"><Vacio objeto="/images/3d/recibo.webp" titulo="No se ha podido abrir" onClick={otraVez} boton="Probar otra vez">Hace falta conexión para cambiarla. Lo que ya tienes puesto sigue igual.</Vacio></Escribir>;

    const a = papeles.artista, t = papeles.proveedor, perfil = papeles.perfil;
    // Con el nombre a medio escribir, la ficha sigue siendo la suya
    const conNombre = { artista: a && { ...a, artistName: a.artistName || 'Tu nombre' }, proveedor: t && { ...t, businessName: t.businessName || 'Tu nombre' } };
    const f = fichaDe({ ...papeles, ...conNombre })!;
    const nombre = a?.artistName ?? t?.businessName ?? perfil?.displayName ?? '', bio = a?.bio ?? t?.bio ?? (cara === 'sala' ? perfil?.bio : '') ?? '';
    const que = a?.tags ?? t?.services.filter(s => s !== 'Tienda') ?? perfil?.skills ?? [], publica = cara === 'sala' || (a ? a.isPublic : t!.isPublic !== false);
    const faltan = loQueFalta(f, cara, que, bio), ver = a ? `/artist/${a.slug}` : `/profile/${uid}?vista=publica`, sinNombre = nombre.trim().length < 2;
    const ponNombre = (n: string) => cambia(a ? { artistName: n } : t ? { businessName: n } : { displayName: n });

    // ── Las fotos: la primera es la que sale en las búsquedas ──
    const suyas = a ? [...new Set([a.profilePhoto, a.coverPhoto, ...[...(a.multimedia?.photos ?? [])].sort((x, y) => x.order - y.order).map(p => p.url)].filter((x): x is string => !!x))] : f.fotos.slice(0, 1);
    const fotos: FotoPuesta[] = subiendo ?? suyas.map(url => ({ url }));
    const guardaFotos = (urls: string[]) => cambia(a ? { profilePhoto: urls[0] ?? '', coverPhoto: undefined, multimedia: { ...a.multimedia, videos: a.multimedia?.videos ?? [], photos: urls.slice(1).map((url, order) => ({ id: `foto_${order}_${url.length}`, url, order })) } } : { photoURL: urls[0] ?? '' });
    const ponFotos = async (fs: FotoPuesta[]) => {
        if (!fs.some(x => x.archivo)) { guardaFotos(fs.map(x => x.url)); return; }
        setSubiendo(fs);
        try { guardaFotos(await subirFotos(fs, `${a ? 'artists' : 'users'}/${uid}/ficha_${Date.now()}`)); }
        catch (e) { console.error('La foto:', e); toast.error('La foto no ha subido. Mira la conexión y prueba otra vez.'); }
        finally { setSubiendo(null); }
    };

    const vaA = (id: string) => {
        const e = document.getElementById(id);
        e?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        e?.querySelector<HTMLElement>('input, textarea, button')?.focus({ preventScroll: true });
    };
    const publicar = () => {
        if (sinNombre || !que.length) { setAvisa(true); vaA(sinNombre ? 'nombre' : 'que'); return; }
        setAvisa(false); cambia({ isPublic: true }); guarda();
        toast.success('Tu ficha ya está publicada');
    };
    const deLaWeb = (p: PropuestaPerfil) => {
        if (!a) return;
        cambia({
            ...(p.nombre ? { artistName: p.nombre.slice(0, 80) } : {}), ...(p.ciudad ? { city: p.ciudad } : {}), ...(p.bio ? { bio: p.bio.slice(0, MAX_BIO) } : {}), ...(p.generos?.length ? { genres: [...new Set([...a.genres, ...p.generos])].slice(0, 6) } : {}),
            ...(p.ficha ? { ficha: { ...a.ficha, ...p.ficha } } : {}), ...(p.redes ? { redes: { ...a.redes, ...p.redes } } : {}),
        });
        setHoja(null);
    };

    const accion = publica ? <Link to={ver} onClick={guarda} className={cn(GRIS, 'w-full')}>Ver cómo queda</Link> : <button type="button" onClick={publicar} className={cn(AMARILLO, 'w-full')}>Publicar mi ficha</button>;
    const enTarjeta = a ? <TarjetaGente g={personaDe(conNombre.artista!)} mia /> : t ? <TarjetaGente g={personaDeTecnico(conNombre.proveedor!)} mia /> : <TarjetaSala s={{ uid: uid ?? '', displayName: nombre || 'Tu nombre', photoURL: perfil?.photoURL, location: perfil?.location }} />;
    const redes = a ? REDES.filter(r => a.redes?.[r.clave]).length : 0;
    return (
        <Escribir titulo="Tu ficha" atras="/profile" barra={accion}
            bajada={publica ? 'La ve todo el mundo.' : 'De momento solo la ves tú.'}
            alLado={<p role="status" className={cn('shrink-0 text-[15px]', estado === 'mal' ? 'font-semibold text-destructive' : 'text-muted-foreground')}>{subiendo ? 'Subiendo la foto…' : DICE[estado]}{estado === 'mal' && <button type="button" onClick={guarda} className="ml-1.5 min-h-[44px] underline underline-offset-4">Otra vez</button>}</p>}
            lado={<>
                <p className="mb-3 text-[16px] font-semibold text-foreground">Así sales en las búsquedas</p>
                <div inert className="w-[260px]">{enTarjeta}</div>
                <div className="mt-7">{accion}</div>
                {publica && <button type="button" onClick={() => void pasar({ titulo: nombre, texto: f.frase, ruta: ver })} className={cn(ENLACE, 'mt-2 w-full justify-center gap-2 no-underline')}><Share aria-hidden className="h-5 w-5" strokeWidth={2.2} />Compartirla</button>}
            </>}>
            <div className="mt-7 space-y-9 md:mt-9 md:space-y-11">
                {faltan.length > 0 && (
                    <Filitas titulo={publica ? 'Aún le falta' : 'Para que te encuentren'}>
                        {faltan.map(x => <FilaBoton key={x.id} nombre={mayuscula(x.dice)} onClick={() => vaA(x.id)} />)}
                        {a && <FilaBoton nombre="Rellenarla con tu web o tu Instagram" nota="La leemos y tú eliges qué se queda" onClick={() => setHoja('web')} />}
                    </Filitas>
                )}

                <div className="space-y-7">
                    <div id="foto">{a
                        ? <Bloque que="Fotos" nota={fotos.length > 1 ? 'Toca una para ponerla de portada' : 'Hasta siete'}><Fotos fotos={fotos} max={7} alCambiar={fs => void ponFotos(fs)} /></Bloque>
                        : <Bloque que="Foto"><div className="flex items-center gap-5">
                            <span className="relative h-[104px] w-[104px] shrink-0 overflow-hidden rounded-[22px] bg-pastel-mantequilla">{fotos[0] ? <img src={fotos[0].url} alt="" className="h-full w-full object-cover" /> : <img src={f.dibujo} alt="" className="absolute inset-0 m-auto h-[84%] w-[84%] object-contain" />}</span>
                            <PonerFoto alElegir={fs => void ponFotos(fs)} className={cn(GRIS, 'h-12 px-6 text-[16px]')}>{subiendo ? 'Subiendo…' : fotos.length ? 'Cambiarla' : 'Poner una foto'}</PonerFoto>
                        </div></Bloque>}</div>
                    <div id="nombre"><Campo que={f.varios ? 'Cómo os llamáis' : cara === 'sala' ? 'Nombre' : 'Tu nombre o el de tu banda'} nota={avisa && sinNombre && <span role="alert" className={MAL}>Falta tu nombre.</span>}><input value={nombre} onChange={e => ponNombre(e.target.value.slice(0, 80))} placeholder="Tu nombre" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" className={ENTRADA} /></Campo></div>
                    {avisa && !que.length && <p role="alert" className={MAL}>Antes de publicarla, elige {cara === 'musico' ? 'qué tocas' : 'qué haces'}.</p>}
                    <Presentacion cara={cara} papeles={papeles} cambia={cambia} />
                    <div id="bio"><Campo que={cara === 'sala' ? 'Cómo es' : f.varios ? 'Quiénes sois' : 'Quién eres'}><Texto valor={bio} max={MAX_BIO} ejemplo={cara === 'musico' ? f.varios ? 'De dónde venís, qué pasa en un concierto vuestro y con quién habéis tocado.' : 'De dónde vienes, qué pasa cuando tocas y con quién has tocado.' : cara === 'tecnico' ? 'Con qué mesas trabajas, qué bolos has hecho y cómo llevas una prueba.' : 'Cuánta gente cabe, qué música programáis y qué equipo hay.'} alEscribir={v => cambia({ bio: v })} /></Campo></div>
                </div>

                {cara !== 'sala' && <MiCarta carta={cartaDe(a ?? t)} cara={cara} rol={rolDeCara(cara, t?.services)} varios={f.varios} alCambiar={packages => cambia({ packages, priceFrom: desdeDe(packages) })} />}
                {a && <MisVideos m={{ ...a.multimedia, videos: a.multimedia?.videos ?? [], photos: a.multimedia?.photos ?? [] }} alCambiar={multimedia => cambia({ multimedia })} />}

                {a && (
                    <div className="space-y-7">
                        <Filitas titulo="Detalles">{DATOS.map(d => <Filita key={d.clave} que={d.que}><input value={a.ficha?.[d.clave] ?? ''} maxLength={160} placeholder={d.ejemplo} onChange={e => cambia({ ficha: { ...a.ficha, [d.clave]: e.target.value || undefined } })} className={CAMPO_FILA} /></Filita>)}</Filitas>
                        <Bloque que="Va bien en" nota="Hasta seis"><Elecciones opciones={[...IDEAL_PARA, ...(a.ficha?.idealPara ?? []).filter(x => !IDEAL_PARA.includes(x))].map(x => ({ dice: x, guarda: x }))} puestas={a.ficha?.idealPara ?? []} alTocar={x => cambia({ ficha: { ...a.ficha, idealPara: rodear(a.ficha?.idealPara ?? [], x, 6) } })} /></Bloque>
                    </div>
                )}
                {t && (
                    <Filitas titulo="Detalles">
                        <Filita que={rolDeCara('tecnico', t.services) === 'tienda' ? 'Qué tenéis' : 'Qué llevas'}><Comas valor={t.equipmentTypes ?? []} ejemplo="Mesa X32, 4 altavoces, luces" alEscribir={equipmentTypes => cambia({ equipmentTypes })} /></Filita>
                        <Filita que="Trabajas" sinCampo><Entre puesta={t.providerType} opciones={[{ valor: 'freelance', pastilla: 'Por libre' }, { valor: 'empresa', pastilla: 'Con empresa' }]} alElegir={v => v && cambia({ providerType: v })} /></Filita>
                        <Filita que="Eres tienda" sinCampo><Entre puesta={t.services.includes('Tienda') ? 'si' : 'no'} opciones={[{ valor: 'si', pastilla: 'Sí' }, { valor: 'no', pastilla: 'No' }]} alElegir={v => v && cambia({ services: v === 'si' ? ['Tienda', ...t.services.filter(s => s !== 'Tienda')] : t.services.filter(s => s !== 'Tienda') })} /></Filita>
                    </Filitas>
                )}

                {cara !== 'sala' && (
                    <Filitas>
                        <FilaBoton nombre="Qué días puedes tocar" nota="Se ve en tu ficha antes de pedirte" a="/panel/calendario" />
                        {a && <FilaBoton nombre="Tu web y tus redes" nota={redes ? `${redes} ${redes === 1 ? 'puesta' : 'puestas'}` : undefined} onClick={() => setHoja('redes')} />}
                        {a && !faltan.length && <FilaBoton nombre="Rellenarla con tu web o tu Instagram" onClick={() => setHoja('web')} />}
                        {publica && <FilaBoton nombre="Dejar de publicarla" peligro onClick={() => { cambia({ isPublic: false }); guarda(); toast.success('Ahora solo la ves tú'); }} />}
                    </Filitas>
                )}
                <div className="hidden md:block lg:hidden">{accion}</div>
            </div>

            <Hoja abierta={hoja === 'web'} onCerrar={() => setHoja(null)} titulo="Con tu web" izquierda={<BotonHoja onClick={() => setHoja(null)}>Cancelar</BotonHoja>}><RellenarConWeb onAplicar={deLaWeb} actual={{ nombre, ciudad: a?.city, bio }} /></Hoja>
            {a && (
                <Hoja abierta={hoja === 'redes'} onCerrar={() => setHoja(null)} titulo="Tu web y tus redes" pie={<button type="button" onClick={() => setHoja(null)} className={cn(AMARILLO, 'w-full')}>Listo</button>}>
                    <div className="px-5 pb-6 pt-1">
                        <Filitas nota="No salen en tu ficha: la gente te escribe por Musikeeo.">{REDES.map(r => (
                            <Filita key={r.clave} que={r.que}><input value={a.redes?.[r.clave] ?? ''} inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder={r.ejemplo} maxLength={300}
                                onChange={e => cambia({ redes: { ...a.redes, [r.clave]: e.target.value.trim() || undefined } })}
                                onBlur={e => { const v = e.target.value.trim(); if (v && !/^https?:\/\//i.test(v)) cambia({ redes: { ...a.redes, [r.clave]: `https://${v}` } }); }} className={CAMPO_FILA} /></Filita>
                        ))}</Filitas>
                    </div>
                </Hoja>
            )}
        </Escribir>
    );
}

/** Una lista escrita seguida. Mientras se escribe manda lo escrito: la coma recién puesta no desaparece */
function Comas({ valor, ejemplo, alEscribir }: { valor: string[]; ejemplo: string; alEscribir: (xs: string[]) => void }): ReactNode {
    const [t, setT] = useState(() => valor.join(', '));
    return <input value={t} maxLength={240} placeholder={ejemplo} onChange={e => { setT(e.target.value); alEscribir(deComas(e.target.value)); }} onBlur={() => setT(deComas(t).join(', '))} className={CAMPO_FILA} />;
}

const EnBlanco = () => (
    <div className="mt-9 animate-pulse space-y-8">
        <div className="grid grid-cols-3 gap-2.5">{[0, 1, 2].map(i => <span key={i} className="aspect-square rounded-[18px] bg-fill" />)}</div>
        {[0, 1, 2].map(i => <div key={i} className="space-y-2.5"><span className="block h-4 w-32 rounded-full bg-fill" /><span className="block h-[54px] rounded-[16px] bg-fill" /></div>)}
    </div>
);
