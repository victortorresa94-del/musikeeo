import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { HojaComentarios, type DestinoComentarios } from '../../components/feed/HojaComentarios';
import { FilaSubida, HojaSubir } from '../../components/feed/HojaSubir';
import { Publicacion, PublicacionEnBlanco } from '../../components/feed/Publicacion';
import { publiDeArtista, publiDePost, trenzar, type Publi } from '../../components/feed/publi';
import { BotonHoja, Hoja } from '../../components/cancionero/Hoja';
import { Atajos } from '../../components/layout/Cabecera';
import { INICIO } from '../../components/layout/destinos';
import { Icono } from '../../components/layout/iconos';
import { Marca } from '../../components/layout/Marca';
import { PieLegal } from '../../components/layout/PieLegal';
import { Visor } from '../../components/feed/Visor';
import { Vacio } from '../../components/tarjetas/Controles';
import { FilaBolo, TarjetaAnuncio, TarjetaBolo, TarjetaGente } from '../../components/tarjetas/Tarjetas';
import { Tira } from '../../components/tarjetas/Tira';
import { Avatar } from '../../components/ui/Avatar';
import { GRIS } from '../../components/ui/estilos';
import { useAuth } from '../../context/AuthContext';
import { useAbrirVisor } from '../../hooks/useAbrirVisor';
import { useOferta } from '../../hooks/useOferta';
import { useReacciones } from '../../hooks/useReacciones';
import { useTitulo } from '../../hooks/useTitulo';
import { esNota, personaDe } from '../../lib/oferta';
import { laSubida, recogeHecho, suscribir } from '../../lib/subida';
import { cn } from '../../lib/utils';
import { claveDe } from '../../services/interaccionService';
import { postService } from '../../services/postService';
import { idReelArtista } from '../../services/reelsReales';

const TOPE = 40;

/** El Feed: lo que sube la gente y los vídeos de quien toca, en el orden que te gusta a ti. Entre medias,
 *  bolos y equipo */
export default function Feed() {
    const { uid, cargando, datos, senal, cuelga, descuelga } = useOferta(), { cuenta, gusta, meGusta, mueve } = useReacciones();
    const { user, userProfile, loading } = useAuth(), navigate = useNavigate(), abre = useAbrirVisor(), [params, setParams] = useSearchParams();
    const [comentarios, setComentarios] = useState<DestinoComentarios | null>(null), [mas, setMas] = useState<{ x: Publi; seguro?: boolean } | null>(null);
    useTitulo('Feed');

    const publis = useMemo(() => {
        const deQuien = new Map(datos.artistas.map(a => [a.userId, a]));
        return trenzar(datos.posts.map(p => publiDePost(p, deQuien.get(p.authorId))), datos.artistas.filter(a => a.clipUrl || a.coverPhoto || a.profilePhoto).map(publiDeArtista)).slice(0, TOPE);
    }, [datos]);
    const historias = useMemo(() => datos.artistas.filter(a => a.clipUrl).slice(0, 16), [datos.artistas]);
    const bolos = useMemo(() => datos.bolos.filter(e => !esNota(e)), [datos.bolos]), sugeridos = useMemo(() => datos.artistas.filter(a => a.userId !== uid).slice(-5).reverse(), [datos.artistas, uid]);

    const subir = useCallback(() => setParams(p => { const n = new URLSearchParams(p); n.set('subir', '1'); return n; }), [setParams]);
    const pideSubir = params.get('subir') === '1';
    const cierraSubir = useCallback(() => setParams(p => { const n = new URLSearchParams(p); n.delete('subir'); return n; }, { replace: true }), [setParams]);
    // Lo que se está subiendo se ve arriba y, al acabar, sale el primero
    const subida = useSyncExternalStore(suscribir, laSubida);
    useEffect(() => { const p = subida ? null : recogeHecho(); if (p) cuelga(p); }, [subida, cuelga]);
    useEffect(() => { if (pideSubir && !loading && !user) navigate('/login', { replace: true, state: { from: '/feed?subir=1' } }); }, [pideSubir, loading, user, navigate]);

    const alGustar = useCallback((x: Publi, on: boolean) => { if (uid) senal(x.clave, on ? 'me_gusta' : 'quitar_me_gusta'); void meGusta(x.objetivo, on); }, [uid, senal, meGusta]);
    const alComentar = useCallback((x: Publi) => setComentarios({ objetivo: x.objetivo, titulo: x.autor }), []);
    const alAbrir = useCallback((x: Publi) => { if (x.abre) { senal(x.clave, 'abrir'); abre(x.abre.campo, x.abre.id); } }, [senal, abre]);
    const alPerfil = useCallback((x: Publi) => senal(x.clave, 'perfil'), [senal]), alVer = useCallback((x: Publi) => senal(x.clave, 'impresion'), [senal]);
    const alMas = useCallback((x: Publi) => setMas({ x }), []), cierraMas = useCallback(() => setMas(null), []), cierraComentarios = useCallback(() => setComentarios(null), []);

    const quitarODenunciar = async () => {
        const p = mas?.x.post;
        if (!mas || !p) return;
        if (p.authorId === uid && !mas.seguro) { setMas({ ...mas, seguro: true }); return; }
        cierraMas();
        if (!uid) { navigate('/login', { state: { from: '/feed' } }); return; }
        try {
            if (p.authorId === uid) { await postService.remove(p); descuelga(p); toast.success('Publicación quitada'); } else { await postService.report(p.id, uid, 'contenido inapropiado'); toast.success('Gracias. Lo revisamos.'); }
        } catch { toast.error('No se ha podido. Prueba otra vez.'); }
    };

    // Entre publicaciones, de vez en cuando, algo más que mirar
    const entre: Record<number, ReactNode> = {
        1: bolos.length > 0 && <Tira enColumna titulo="Bolos abiertos" a="/eventos" ancho="ancha">{bolos.slice(0, 10).map(e => <TarjetaBolo key={e.id} e={e} mio={e.organizerId === uid} alAbrir={() => senal(`bolo_${e.id}`, 'abrir')} />)}</Tira>,
        4: datos.anuncios.length > 0 && <Tira enColumna titulo="En el mercado" a="/market">{datos.anuncios.slice(0, 10).map(l => <TarjetaAnuncio key={l.id} l={l} mio={l.userId === uid} alAbrir={() => senal(`anuncio_${l.id}`, 'abrir')} />)}</Tira>,
        8: datos.artistas.length > 6 && <Tira enColumna titulo="Más gente que toca" a="/explorar/banda">{datos.artistas.slice(-8).map(a => <TarjetaGente key={a.id} g={personaDe(a)} mia={a.userId === uid} alAbrir={() => senal(`artista_${a.id}`, 'perfil')} />)}</Tira>,
    };
    const nombre = userProfile?.displayName || user?.displayName || 'Tú', cara = userProfile?.photoURL || user?.photoURL;

    return (
        <div className="lado pb-8 md:pb-10 lg:grid lg:grid-cols-[minmax(0,560px)_330px] lg:justify-center lg:gap-16 xl:gap-24">
            <div className="mx-auto w-full max-w-[560px]">
                <h1 className="sr-only">Feed</h1>
                <header className="flex min-h-[44px] items-center justify-between pt-3 md:hidden"><Marca a={INICIO} /><Atajos /></header>
                <nav aria-label="Vídeos" className="-mx-4 mt-3 flex gap-3.5 overflow-x-auto px-4 pb-1 pt-1 hide-scrollbar md:mx-0 md:mt-8 md:gap-5 md:px-1">
                    <button type="button" onClick={subir} className="pulsable flex w-[72px] shrink-0 flex-col items-center gap-1.5">
                        <span className="relative block h-[70px] w-[70px]">
                            {user ? <Avatar src={cara} name={nombre} className="h-full w-full text-[26px]" /> : <span className="flex h-full w-full items-center justify-center rounded-full bg-fill"><img src="/images/3d/video.webp" alt="" className="h-11 w-11 object-contain" /></span>}
                            <span aria-hidden className="absolute -bottom-0.5 -right-0.5 flex h-[26px] w-[26px] items-center justify-center rounded-full bg-primary text-primary-foreground ring-[3px] ring-background"><Icono n="mas" className="h-4 w-4" /></span>
                        </span>
                        <span className="text-[13px] font-medium leading-tight text-foreground">Subir</span>
                    </button>
                    {cargando ? Array.from({ length: 5 }, (_, i) => <span key={i} aria-hidden className="h-[70px] w-[70px] shrink-0 animate-pulse rounded-full bg-fill" />) : historias.map(a => (
                        <button key={a.id} type="button" onClick={() => { senal(`artista_${a.id}`, 'abrir'); abre('reel', idReelArtista(a)); }} className="pulsable flex w-[72px] shrink-0 flex-col items-center gap-1.5">
                            <span className="block h-[70px] w-[70px] rounded-full bg-primary p-[3px]"><Avatar src={a.profilePhoto || a.coverPhoto} name={a.artistName} className="h-full w-full text-[24px] ring-[3px] ring-background" /></span>
                            <span className="w-full truncate text-center text-[13px] font-medium leading-tight text-foreground"><span className="sr-only">Ver el vídeo de </span>{a.artistName}</span>
                        </button>
                    ))}
                </nav>

                <div className="mt-5 space-y-7 md:mt-8 md:space-y-12">
                    {subida && <FilaSubida s={subida} />}
                    {cargando ? [0, 1].map(i => <PublicacionEnBlanco key={i} />) : publis.map((x, i) => (
                        <div key={x.clave} className="space-y-7 md:space-y-12">
                            <Publicacion x={x} cuenta={cuenta(x.clave)} gusta={gusta(x.clave)} prioridad={i === 0} alGustar={alGustar} alComentar={alComentar} alAbrir={alAbrir} alPerfil={alPerfil} alVer={alVer} alMas={x.post ? alMas : undefined} />
                            {entre[i]}
                        </div>
                    ))}
                    {!cargando && (publis.length
                        ? <Vacio objeto="/images/3d/corazon.webp" titulo="Ya lo has visto todo" boton="Subir un vídeo" onClick={subir} className="py-8 md:py-10">Sube uno tuyo tocando y sale aquí para toda la gente del directo.</Vacio>
                        : <Vacio objeto="/images/3d/video.webp" titulo="Aún no hay vídeos" boton="Subir el primero" onClick={subir}>Sube uno tocando: sale aquí y también en tu ficha.</Vacio>)}
                </div>
            </div>

            {/* En el ordenador, al lado */}
            <aside aria-label="Sugerencias" className="hidden lg:block">
                <div className="sticky top-[calc(var(--menu)+32px)] space-y-8 pt-8">
                    {user && (
                        <div className="flex items-center gap-3.5">
                            <Link to="/profile" className="flex min-w-0 flex-1 items-center gap-3.5"><Avatar src={cara} name={nombre} className="h-14 w-14 shrink-0 text-[22px]" /><span className="min-w-0 truncate text-[17px] font-bold text-foreground">{nombre}</span></Link>
                            <button type="button" onClick={subir} className={cn(GRIS, 'h-11 px-5 text-[15px]')}>Subir vídeo</button>
                        </div>
                    )}
                    {sugeridos.length > 0 && (
                        <section aria-label="Te pueden gustar">
                            <h2 className="text-[18px] font-extrabold tracking-[-0.02em] text-foreground">Te pueden gustar</h2>
                            <ul className="mt-3 space-y-1">
                                {sugeridos.map(a => { const x = publiDeArtista(a); return (
                                    <li key={a.id}><Link to={x.a} onClick={() => alPerfil(x)} className="-mx-2 flex items-center gap-3 rounded-2xl p-2 hover:bg-fill">
                                        <Avatar src={x.foto} name={x.autor} className="h-12 w-12 shrink-0 text-[18px]" />
                                        <span className="min-w-0"><span className="block truncate text-[16px] font-semibold text-foreground">{x.autor}</span><span className="block truncate text-[14px] text-muted-foreground">{x.linea}</span></span>
                                    </Link></li>
                                ); })}
                            </ul>
                        </section>
                    )}
                    {bolos.length > 0 && (
                        <section aria-label="Próximos bolos">
                            <div className="flex items-baseline justify-between"><h2 className="text-[18px] font-extrabold tracking-[-0.02em] text-foreground">Bolos abiertos</h2><Link to="/eventos" className="text-[15px] font-semibold hover:underline underline-offset-4">Ver todos</Link></div>
                            <div className="mt-3 space-y-4">{bolos.slice(0, 2).map(e => <FilaBolo key={e.id} e={e} mio={e.organizerId === uid} alAbrir={() => senal(`bolo_${e.id}`, 'abrir')} />)}</div>
                        </section>
                    )}
                    <PieLegal />
                </div>
            </aside>

            <Hoja abierta={!!mas} onCerrar={cierraMas} titulo={mas ? `Publicación de ${mas.x.autor}` : ''} derecha={<BotonHoja onClick={cierraMas}>Cerrar</BotonHoja>}>
                {mas && (
                    <div className="space-y-2.5 px-4 pb-6 pt-2">
                        {mas.x.post?.authorId !== uid && <Link to={mas.x.a} className={cn(GRIS, 'w-full')}>Ver su ficha</Link>}
                        <button type="button" onClick={() => void quitarODenunciar()} className={cn(GRIS, 'w-full text-destructive')}>{mas.x.post?.authorId !== uid ? 'Denunciar' : mas.seguro ? 'Sí, quitarla para siempre' : 'Quitar la publicación'}</button>
                    </div>
                )}
            </Hoja>
            <HojaComentarios destino={comentarios} onCerrar={cierraComentarios} onComentado={d => { const c = claveDe(d.objetivo); mueve(c, 'comentarios', 1); senal(c, 'comentar'); }} onBorrado={d => mueve(claveDe(d.objetivo), 'comentarios', -1)} />
            <HojaSubir abierta={pideSubir && !!user} onCerrar={cierraSubir} />
            <Visor posts={datos.posts} artistas={datos.artistas} senal={senal} alQuitar={descuelga} />
        </div>
    );
}
