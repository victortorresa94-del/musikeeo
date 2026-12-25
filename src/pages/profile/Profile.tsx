import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { PieLegal } from '../../components/layout/PieLegal';
import { IrAMensajes } from '../../components/layout/Cabecera';
import { Icono } from '../../components/layout/iconos';
import { Visor } from '../../components/feed/Visor';
import { Baldosa } from '../../components/perfil/Baldosa';
import { ConfirmaCorreo } from '../../components/perfil/ConfirmaCorreo';
import { Contestados } from '../../components/perfil/Contestados';
import { Segmentos, Vacio } from '../../components/tarjetas/Controles';
import { Listado } from '../../components/tarjetas/Listado';
import { TarjetaPieza } from '../../components/tarjetas/TarjetaPieza';
import { Avatar } from '../../components/ui/Avatar';
import { AMARILLO, ENLACE, GRIS } from '../../components/ui/estilos';
import { useAuth } from '../../context/AuthContext';
import { useCancionero } from '../../hooks/useCancionero';
import { useGuardados } from '../../hooks/useGuardados';
import { useMisBolos } from '../../hooks/useMisBolos';
import { usePendientes } from '../../hooks/usePendientes';
import { traerReacciones } from '../../hooks/useReacciones';
import { useSinLeer } from '../../hooks/useSinLeer';
import { useTitulo } from '../../hooks/useTitulo';
import type { Pieza } from '../../lib/oferta';
import { pasar } from '../../lib/pasar';
import { contestados, cuantosContestan, DONDE_EDITAR, guardado, perfilDe, pistaDe, publicado, type LoMio } from '../../lib/perfil';
import { fichaDe } from '../../lib/persona';
import { cn } from '../../lib/utils';
import { visto } from '../../lib/vistos';
import { anuncioService } from '../../services/anuncioService';
import { getArtistByUserId } from '../../services/artistService';
import { eventService } from '../../services/eventService';
import type { ProviderConFoto } from '../../services/explorarService';
import { postService } from '../../services/postService';
import { getProviderByUserId } from '../../services/providerService';
import type { Artist, Event, Listing, UserMode } from '../../types';

const ROL: Record<UserMode, string> = { musician: 'Músico', organizer: 'Organiza', provider: 'Sonido y equipo' };
const CORTO = 'h-11 px-5 text-[15px]';
interface Fichas { artista: Artist | null; proveedor: ProviderConFoto | null }
const nada = () => null, vacio = () => [];

/** Tú: quién espera que le contestes, tus cosas en baldosas y lo que tienes publicado o guardado */
export default function Profile() {
    const { user, userProfile, logout } = useAuth(), uid = user?.uid, [params] = useSearchParams(), { vienen, hoy } = useMisBolos(), sinLeer = useSinLeer();
    const modo = userProfile?.primaryMode || 'musician', { canciones, repertorios } = useCancionero();
    const [fichas, setFichas] = useState<Fichas | null>(() => { const artista = visto('artista', uid) ?? null, proveedor = visto('tecnico', uid) ?? null; return artista || proveedor ? { artista, proveedor } : null; });
    const [mio, setMio] = useState<LoMio | null>(null), [deOtros, setDeOtros] = useState<Pick<LoMio, 'bolos' | 'anuncios'>>({ bolos: [], anuncios: [] });
    const { lista: esperan } = usePendientes(), { ids: misBolos } = useGuardados('bolo'), { ids: misAnuncios } = useGuardados('anuncio');
    useTitulo('Tu perfil');

    useEffect(() => {
        if (!uid) return;
        let vivo = true;
        void Promise.all([getArtistByUserId(uid).catch(nada), getProviderByUserId(uid).catch(nada)]).then(([artista, proveedor]) => { if (vivo) setFichas({ artista, proveedor: proveedor as ProviderConFoto | null }); });
        void Promise.all([eventService.getEventsByOrganizer(uid).catch(vacio), postService.byAuthor(uid).catch(vacio), anuncioService.deUsuario(uid, true).catch(vacio)]).then(([bolos, posts, anuncios]) => {
            if (!vivo) return;
            setMio({ bolos, posts, anuncios });
            void traerReacciones(uid, posts.map(p => `post_${p.id}`));
        });
        return () => { vivo = false; };
    }, [uid]);
    // Lo guardado puede haberse quitado: solo sale lo que sigue
    useEffect(() => {
        let vivo = true;
        const siguen = <T,>(xs: (T | null | undefined)[]) => xs.filter((x): x is T => !!x);
        void Promise.all([
            Promise.all([...misBolos].slice(-24).map(id => visto('bolo', id) ?? eventService.getEventById(id).catch(nada))),
            Promise.all([...misAnuncios].slice(-24).map(id => visto('anuncio', id) ?? anuncioService.leer(id).catch(nada))),
        ]).then(([b, a]) => { if (vivo) setDeOtros({ bolos: siguen<Event>(b), anuncios: siguen<Listing>(a) }); });
        return () => { vivo = false; };
    }, [misBolos, misAnuncios]);

    const f = useMemo(() => userProfile ? fichaDe({ artista: fichas?.artista, proveedor: fichas?.proveedor, perfil: perfilDe(userProfile) }) : null, [fichas, userProfile]);
    const toca = useMemo(() => contestados(mio?.bolos ?? [], esperan), [mio?.bolos, esperan]);
    const lo = useMemo(() => mio ? publicado(mio, hoy) : [], [mio, hoy]), los = useMemo(() => guardado(deOtros, hoy), [deOtros, hoy]);
    if (!user || !userProfile || !f) return null;
    if (params.get('ver') === 'bolos' || params.get('tab') === 'bolos') return <Navigate to="/mis-bolos" replace />;

    const conFicha = !!(fichas?.artista || fichas?.proveedor), pista = fichas ? pistaDe(f, modo, { conFicha }) : null, seVe = conFicha || modo === 'organizer';
    const publica = fichas?.artista?.slug && f.publica ? `/artist/${fichas.artista.slug}` : `/profile/${user.uid}`, editar = DONDE_EDITAR[modo];
    const sets = repertorios.length, enGuardado = params.get('ver') === 'guardado', secciones = enGuardado ? los : lo;
    const cuantas = (xs: typeof lo) => xs.filter(s => s.id !== 'antes').reduce((n, s) => n + s.piezas.length, 0), conNumero = (t: string, n: number) => n ? `${t} · ${n}` : t;
    const salir = async () => { await logout(); window.location.replace('/'); };       // la portada es la web, fuera de la app
    const dicho = (p: Pieza) => {
        if (p.tipo === 'anuncio') return p.l.available === false ? 'Ya no está' : p.l.userId === uid ? '' : undefined;
        if ((p.tipo !== 'bolo' && p.tipo !== 'nota') || p.e.organizerId !== uid || p.e.cubierto) return undefined;
        return cuantosContestan(p.e, toca.find(x => x.e.id === p.e.id)?.gente.length ?? 0) ?? '';
    };

    return (
        <div className="lado pb-8 md:pb-12">
            <header className="flex items-start gap-4 pt-4 md:items-center md:gap-7 md:pt-10">
                <Link to={editar} aria-label={f.fotos.length ? 'Cambiar mi foto' : 'Poner mi foto'} className="pulsable relative shrink-0 rounded-full">
                    <Avatar src={f.fotos[0] || userProfile.photoURL} name={f.nombre} className="h-[84px] w-[84px] text-[34px] md:h-[128px] md:w-[128px] md:text-[52px]" />
                    {!f.fotos.length && <span aria-hidden className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground ring-[3px] ring-background"><Icono n="mas" className="h-[18px] w-[18px]" /></span>}
                </Link>
                <div className="min-w-0 flex-1 self-center">
                    <h1 className="line-clamp-2 text-[25px] font-extrabold leading-[1.1] tracking-[-0.03em] text-foreground [overflow-wrap:anywhere] md:text-[36px]">{f.nombre}</h1>
                    <p className="mt-1 text-[15px] text-muted-foreground md:text-[17px]">{[ROL[modo], f.ciudad].filter(Boolean).join(' · ')}</p>
                    <Botones className="mt-4 hidden md:flex" editar={editar} publica={seVe ? publica : undefined} compartir={seVe && f.publica ? () => void pasar({ titulo: f.nombre, texto: f.frase, ruta: publica }) : undefined} />
                </div>
                <span className="-mr-1.5 md:hidden"><IrAMensajes /></span>
            </header>
            <Botones className="mt-4 md:hidden" editar={editar} publica={seVe ? publica : undefined} compartir={seVe && f.publica ? () => void pasar({ titulo: f.nombre, texto: f.frase, ruta: publica }) : undefined} />

            {pista && (
                <div className="mt-6 flex flex-col items-start gap-4 rounded-[22px] bg-fill p-5 md:flex-row md:items-center md:justify-between md:gap-8 md:p-6">
                    <p className="max-w-[44em] text-[17px] font-medium leading-snug text-foreground md:text-[18px]">{pista.texto}</p>
                    <Link to={pista.a} className={cn(pista.urge ? AMARILLO : 'pulsable inline-flex items-center justify-center rounded-full bg-foreground font-semibold text-background', 'shrink-0', !pista.urge && CORTO)}>{pista.boton}</Link>
                </div>
            )}
            {toca.length > 0 && <Contestados lista={toca} className="mt-9 max-w-[680px] md:mt-11" />}

            <nav aria-label="Tus cosas" className="mt-7 grid grid-cols-2 gap-x-3.5 gap-y-4 md:mt-9 md:grid-cols-5 md:gap-x-5 md:gap-y-5">
                {/* El Cancionero, lo primero (13-nov, Víctor: «el cancionero en móvil quiero destacarlo más») */}
                <Link to="/cancionero" className="pulsable relative col-span-2 block min-h-[150px] overflow-hidden rounded-[22px] bg-pastel-mantequilla p-5 pr-[150px] md:row-span-2 md:min-h-[272px] md:p-7 md:pr-7">
                    <span className="block text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-foreground md:text-[32px]">Cancionero</span>
                    <span className="mt-1 block text-[15px] font-medium leading-snug text-pastel-mantequilla-ink md:text-[17px]">{canciones.length ? [`${canciones.length} ${canciones.length === 1 ? 'canción' : 'canciones'}`, sets && `${sets} ${sets === 1 ? 'repertorio' : 'repertorios'}`].filter(Boolean).join(' y ') : 'Tus letras y acordes, también sin cobertura'}</span>
                    <span className="mt-3.5 inline-flex h-10 items-center rounded-full bg-foreground px-5 text-[15px] font-semibold text-background md:mt-5 md:h-11 md:px-6 md:text-[16px]">{canciones.length ? 'Abrir' : 'Empezar'}</span>
                    <img src="/images/cancionero/micro.webp" alt="" draggable={false} decoding="async" className="pointer-events-none absolute right-[66px] top-1/2 h-[104px] w-[80px] -translate-y-1/2 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.18)] md:bottom-5 md:right-[88px] md:top-auto md:h-[104px] md:w-[80px] md:translate-y-0 lg:bottom-6 lg:right-[128px] lg:h-[150px] lg:w-[110px]" />
                    <img src="/images/cancionero/repertorios.webp" alt="" draggable={false} decoding="async" className="pointer-events-none absolute right-2.5 top-1/2 h-[96px] w-[76px] -translate-y-[42%] object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.18)] md:bottom-5 md:right-4 md:top-auto md:h-[96px] md:w-[76px] md:translate-y-0 lg:right-6 lg:h-[136px] lg:w-[106px]" />
                </Link>
                <Baldosa a="/mis-bolos" objeto="/images/3d/bolos.webp" fondo="bg-pastel-lavanda" nombre="Mis bolos" numero={vienen.length} />
                <Baldosa a="/messages" objeto="/images/perfil/mensajes.webp" fondo="bg-pastel-cielo" nombre="Mensajes" numero={sinLeer} />
                {/* Quien programa no tiene días libres que enseñar: lo suyo es publicar */}
                {modo === 'organizer' ? <Baldosa a="/publicar" objeto="/images/3d/escenario.webp" fondo="bg-pastel-rosa" nombre="Publicar un bolo" /> : <Baldosa a="/panel/calendario" objeto="/images/3d/calendario.webp" fondo="bg-pastel-rosa" nombre="Calendario" />}
                <Baldosa a="/mapa" objeto="/images/perfil/mapa.webp" fondo="bg-pastel-menta" nombre="Musikeers cerca" />
                {modo === 'musician' && <Baldosa a="/panel/multimedia" objeto="/images/3d/video.webp" fondo="bg-pastel-melocoton" nombre="Fotos y vídeos" />}
                {modo === 'provider' && <Baldosa a="/market/create" objeto="/images/3d/flightcase.webp" fondo="bg-pastel-melocoton" nombre="Vender o alquilar" />}
                {modo === 'organizer' && <Baldosa a="/explorar/banda" objeto="/images/3d/banda.webp" fondo="bg-pastel-melocoton" nombre="Buscar bandas" />}
                <Baldosa a="/panel/ajustes" objeto="/images/perfil/ajustes.webp" fondo="bg-fill-strong" nombre="Ajustes" />
            </nav>

            <Segmentos etiqueta="Lo tuyo" className="mt-10 max-w-[420px] md:mt-14 md:w-fit" opciones={[{ a: '/profile', nombre: conNumero('Publicado', cuantas(lo)), puesta: !enGuardado }, { a: '/profile?ver=guardado', nombre: conNumero('Guardado', cuantas(los)), puesta: enGuardado }]} />
            <div className="mt-6 md:mt-8">
                {mio && !secciones.length
                    ? enGuardado ? <Vacio objeto="/images/3d/corazon.webp" titulo="Aún no has guardado nada" a="/market" boton="Ver el mercado">Toca el corazón de un bolo o de un anuncio y lo tienes aquí.</Vacio>
                        : <Vacio objeto={modo === 'organizer' ? '/images/3d/bolos.webp' : '/images/3d/video.webp'} titulo="Aún no has publicado nada" a={modo === 'organizer' ? '/publicar' : '/feed?subir=1'} boton={modo === 'organizer' ? 'Publicar un bolo' : 'Subir un vídeo'}>{modo === 'organizer' ? 'Cuenta qué necesitas y para cuándo, y te escriben a ti.' : 'Es lo primero que mira quien te quiere llamar.'}</Vacio>
                    : <Listado secciones={secciones} cargando={!mio && !enGuardado} filas pinta={(p, o) => <TarjetaPieza p={p} uid={uid} fila={o.fila} prioridad={o.prioridad} dicho={dicho(p)} />} />}
            </div>

            <div className="mt-14 md:mt-20">
                <ConfirmaCorreo />
                <button type="button" onClick={() => void salir()} className={ENLACE}>Cerrar sesión</button>
            </div>
            <PieLegal className="mt-4" />
            <Visor posts={mio?.posts ?? []} artistas={[]} alQuitar={p => setMio(m => m && { ...m, posts: m.posts.filter(x => x.id !== p.id) })} />
        </div>
    );
}

function Botones({ editar, publica, compartir, className }: { editar: string; publica?: string; compartir?: () => void; className?: string }) {
    return (
        <div className={cn('flex gap-2.5', className)}>
            <Link to={editar} className={cn(GRIS, CORTO, 'max-md:flex-1')}>Editar perfil</Link>
            {publica && <Link to={`${publica}?vista=publica`} className={cn(GRIS, CORTO, 'max-md:flex-1')}>Cómo te ven</Link>}
            {compartir && <button type="button" onClick={compartir} aria-label="Compartir mi ficha" className={cn(GRIS, 'h-11 w-11 shrink-0 px-0')}><Icono n="enviar" className="h-[21px] w-[21px]" /></button>}
        </div>
    );
}
