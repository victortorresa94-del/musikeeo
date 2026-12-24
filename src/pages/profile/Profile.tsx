import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAbrirVisor } from '../../hooks/useAbrirVisor';
import { useGuardados } from '../../hooks/useGuardados';
import { usePendientes } from '../../hooks/usePendientes';
import { traerReacciones, useReacciones } from '../../hooks/useReacciones';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { cuelgaDe } from '../../lib/carteles';
import { FRASE_VACIA } from '../../lib/frase';
import type { Pieza, Seccion } from '../../lib/muro';
import { pasar } from '../../lib/pasar';
import { contestados, cuantosContestan, DONDE_EDITAR, miPared, perfilDe, pistaDe, type LoMio } from '../../lib/perfil';
import { fichaDe } from '../../lib/persona';
import { visto } from '../../lib/vistos';
import { anuncioService } from '../../services/anuncioService';
import { getArtistByUserId } from '../../services/artistService';
import { eventService } from '../../services/eventService';
import type { ProviderConFoto } from '../../services/explorarService';
import { postService } from '../../services/postService';
import { getProviderByUserId } from '../../services/providerService';
import type { Artist, Event, Listing } from '../../types';
import { Titular } from '../../components/muro/Descolgado';
import { Foto } from '../../components/muro/Foto';
import { Pared } from '../../components/muro/Pared';
import { ParedDeFondo } from '../../components/muro/ParedDeFondo';
import { Celo, PiezaEnBlanco, PiezaMuro, type Acciones } from '../../components/muro/Piezas';
import { Visor } from '../../components/muro/Visor';
import { PieLegal } from '../../components/layout/PieLegal';
import { ConfirmaCorreo } from '../../components/perfil/ConfirmaCorreo';
import { Contestados } from '../../components/perfil/Contestados';
import { Estante, type Cosa } from '../../components/perfil/Estante';
import { AMARILLO, ENLACE, NEGRO } from '../../components/ruta/piezas';

const SITIOS = { bolo: '/publicar', grupo: '/publicar?para=grupo', equipo: '/market/create' };
const BLANCO: Seccion[] = [{ id: 'colgado', titulo: '', piezas: (['bolo', 'nota', 'anuncio'] as const).map((tipo, i) => ({ tipo, clave: `blanco_${i}` }) as unknown as Pieza), protagonista: true }];
interface Fichas { artista: Artist | null; proveedor: ProviderConFoto | null }
const nada = () => null, vacio = () => [];

/** Tu perfil (dic-2026): tu propia pared. Quién te ha contestado, tus cosas en la balda, lo que tienes
 *  colgado, lo que te has guardado y lo que ya descolgaste */
export default function Profile() {
    const { user, userProfile, logout } = useAuth(), uid = user?.uid, [params] = useSearchParams(), location = useLocation(), hoy = useHoy();
    const modo = userProfile?.primaryMode || 'musician';
    const [fichas, setFichas] = useState<Fichas | null>(() => { const artista = visto('artista', uid) ?? null, proveedor = visto('tecnico', uid) ?? null; return artista || proveedor ? { artista, proveedor } : null; });
    const [mio, setMio] = useState<Omit<LoMio, 'guardados'> | null>(null), [guardados, setGuardados] = useState<LoMio['guardados']>({ bolos: [], anuncios: [] });
    const { lista: esperan } = usePendientes(), { ids: misBolos } = useGuardados('bolo'), { ids: misAnuncios } = useGuardados('anuncio');
    useTitulo('Tu pared');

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
    // Lo guardado puede haberse descolgado: solo sale lo que sigue
    useEffect(() => {
        let vivo = true;
        const siguen = <T,>(xs: (T | null | undefined)[]) => xs.filter((x): x is T => !!x);
        void Promise.all([
            Promise.all([...misBolos].slice(-24).map(id => visto('bolo', id) ?? eventService.getEventById(id).catch(nada))),
            Promise.all([...misAnuncios].slice(-24).map(id => visto('anuncio', id) ?? anuncioService.leer(id).catch(nada))),
        ]).then(([b, a]) => { if (vivo) setGuardados({ bolos: siguen<Event>(b), anuncios: siguen<Listing>(a).filter(l => l.available !== false) }); });
        return () => { vivo = false; };
    }, [misBolos, misAnuncios]);

    const f = useMemo(() => userProfile ? fichaDe({ artista: fichas?.artista, proveedor: fichas?.proveedor, perfil: perfilDe(userProfile) }) : null, [fichas, userProfile]);
    const conFicha = !!(fichas?.artista || fichas?.proveedor);
    const pista = fichas && f ? pistaDe(f, modo, { conFicha }) : null;

    const toca = useMemo(() => contestados(mio?.bolos ?? [], esperan), [mio?.bolos, esperan]);
    const secciones = useMemo(() => mio ? miPared({ ...mio, guardados }, hoy, modo) : BLANCO, [mio, guardados, hoy, modo]);
    const viejas = useMemo(() => new Set(secciones.find(s => s.id === 'viejo')?.piezas.map(p => p.clave)), [secciones]);
    const { cuenta, gusta, meGusta } = useReacciones(), abre = useAbrirVisor();
    const acciones = useMemo<Acciones>(() => ({
        ver: p => { if (p.tipo === 'post') abre(p.p.mediaType === 'video' ? 'reel' : 'foto', p.p.id); },
        abrir: () => { /* su enlace ya lleva */ }, elegir: () => { /* aquí no se elige */ }, apuntarme: () => { /* nadie se apunta a lo suyo */ },
        gustar: (p, on) => { if (p.tipo === 'post') void meGusta({ tipo: 'post', refId: p.p.id, duenioId: p.p.authorId }, on); },
    }), [abre, meGusta]);
    const pieza = useCallback((p: Pieza) => {
        if (!mio) return <PiezaEnBlanco p={p} />;
        const e = p.tipo === 'bolo' || p.tipo === 'nota' ? p.e : null, mia = e ? e.organizerId === uid : p.tipo === 'anuncio' ? p.l.userId === uid : p.tipo === 'post';
        const n = e && mia ? toca.find(x => x.e.id === e.id)?.gente.length ?? 0 : 0;
        const papel = <PiezaMuro p={p} acciones={acciones} likes={cuenta(p.clave).likes} gusta={gusta(p.clave)} frase={FRASE_VACIA} hoy={hoy} colgarEn={SITIOS} mia={mia} aviso={mia ? (e && cuantosContestan(e, n)) || '' : undefined} />;
        return viejas.has(p.clave) ? <div className="ya-no">{papel}</div> : papel;
    }, [mio, uid, toca, acciones, cuenta, gusta, hoy, viejas]);

    if (!user || !userProfile || !f) return null;
    // «Mis bolos» son las fechas de tu ruta
    if (params.get('ver') === 'bolos' || params.get('tab') === 'bolos') return <Navigate to="/ruta" replace />;

    const publica = fichas?.artista?.slug && f.publica ? `/artist/${fichas.artista.slug}` : `/profile/${user.uid}`, editar = DONDE_EDITAR[modo];
    const cosas: Cosa[] = [
        { nombre: 'Canciones', a: '/cancionero', img: '/images/cancionero/repertorios.webp', talla: 1 },
        ...(modo === 'organizer' ? [] : [{ nombre: 'Agenda', a: '/panel/calendario', img: '/images/3d/calendario.webp', talla: 0.86 }]),
        ...(modo === 'musician' ? [{ nombre: 'Vídeos', a: '/panel/multimedia', img: '/images/3d/microfono.webp', talla: 1 }] : []),
        { nombre: 'Mapa', a: '/mapa', img: '/images/perfil/mapa.webp', talla: 0.92 },
        { nombre: 'Ajustes', a: '/panel/ajustes', img: '/images/perfil/ajustes.webp', talla: 0.88 },
    ];
    const salir = async () => { await logout(); window.location.replace('/'); };       // la portada es la web, fuera de la app

    return (
        <div className="lado pb-8 md:pb-14">
            <ParedDeFondo />
            <header className="perfil-cabeza pt-5 md:pt-10">
                <Link to={editar} aria-label={f.fotos.length ? 'Cambiar mi foto' : 'Poner mi foto'} className="perfil-foto colgado" style={cuelgaDe(user.uid, 2) as CSSProperties}>
                    <span aria-hidden className="colgado-sombra" />
                    <Foto key={f.fotos[0]} src={f.fotos[0]} dibujo={f.dibujo} nombre={f.ciudad || 'Aquí, tú'} hueco="1" prioridad />
                    <Celo clave={user.uid} />
                </Link>
                <div className="min-w-0 md:pt-2">
                    <Titular>{f.nombre}</Titular>
                    {f.frase && <p className="mt-2.5 line-clamp-4 max-w-[34em] text-[17px] leading-[1.35] text-foreground text-pretty md:mt-5 md:line-clamp-none md:text-[21px] md:leading-[1.4]">{f.frase}</p>}
                </div>
                <div className="perfil-resto">
                    {pista && <p className={`mt-6 max-w-[40em] text-[17px] leading-snug text-foreground md:mt-7 md:text-[19px] ${pista.urge ? 'font-semibold' : ''}`}>{pista.texto}</p>}
                    <div className={`${pista ? 'mt-4' : 'mt-6'} flex flex-wrap items-center gap-x-6 gap-y-1.5 md:gap-x-7`}>
                        {pista ? <Link to={pista.a} className={pista.urge ? AMARILLO : NEGRO}>{pista.boton}</Link> : <Link to={editar} className={NEGRO}>Retocar mi ficha</Link>}
                        {/* Los enlaces van juntos: si no caben al lado del botón, bajan los tres */}
                        <span className="flex flex-wrap items-center gap-x-6 md:gap-x-7">
                            {pista && !pista.urge && pista.a !== editar && <Link to={editar} className={ENLACE}>Retocar mi ficha</Link>}
                            {(conFicha || modo === 'organizer') && <Link to={`${publica}?vista=publica`} className={ENLACE}>Cómo te ven</Link>}
                            {(conFicha || modo === 'organizer') && f.publica && <button type="button" onClick={() => void pasar({ titulo: f.nombre, texto: f.frase, ruta: publica })} className={ENLACE}>Pasarla</button>}
                        </span>
                    </div>
                    {toca.length > 0 && <Contestados lista={toca} />}
                </div>
            </header>

            <div className="mt-12 md:mt-20"><Estante cosas={cosas} /></div>

            <div className="mt-14 md:mt-24"><Pared secciones={secciones} pieza={pieza} visita={location.key} /></div>

            <div className="mt-14 md:mt-20">
                <ConfirmaCorreo />
                <button type="button" onClick={() => void salir()} className={`${ENLACE} mt-2`}>Cerrar sesión</button>
            </div>
            <PieLegal className="mt-4" />
            <Visor posts={mio?.posts ?? []} artistas={[]} alQuitar={p => setMio(m => m && { ...m, posts: m.posts.filter(x => x.id !== p.id) })} />
        </div>
    );
}
