import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ciudadCorta } from '../../components/bolos/tablon';
import { ParedDeFondo } from '../../components/muro/ParedDeFondo';
import { PiezaMuro, type Acciones } from '../../components/muro/Piezas';
import { Escrito } from '../../components/rodrigo/Escrito';
import { FotoRodrigo } from '../../components/rodrigo/FotoRodrigo';
import { Hablado } from '../../components/rodrigo/Hablado';
import { Hallados } from '../../components/rodrigo/Hallados';
import { useAuth } from '../../context/AuthContext';
import { useMedia } from '../../hooks/useMedia';
import { usePantallaEntera } from '../../hooks/usePantallaEntera';
import { decirle, esDe, otraVez, useRodrigo } from '../../hooks/useRodrigo';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { FRASE_VACIA } from '../../lib/frase';
import { deAnuncio, deBolo, deGente, personaDe, type Pieza } from '../../lib/muro';
import { enLaPared, type Preparado, type Turno } from '../../lib/rodrigo';
import { loQueHay } from '../../services/rodrigoService';
import type { UserMode } from '../../types';
import '../../muro.css';
import '../../mensajes.css';
import '../../rodrigo.css';

/** Lo que se le puede pedir, según a qué te dedicas */
function ejemplosDe(modo: UserMode | undefined, ciudad: string): string[] {
    const en = ciudad ? ` en ${ciudad}` : '';
    if (modo === 'musician') return [`Bolos${en} para mí`, 'Un bajista para mi grupo', 'Un equipo de sonido en alquiler', 'Escríbeme la ficha'];
    if (modo === 'provider') return ['Bolos que busquen técnico', 'Quiero alquilar mi equipo', `Bandas${en}`, 'Vendo una mesa de sonido'];
    if (modo === 'organizer') return [`Una banda para el sábado${en}`, 'Un DJ para una boda', 'Un técnico de sonido', 'Escríbeme el cartel de un bolo'];
    return ['Una banda para una boda en Sitges', 'Bolos para mi grupo de rumba', 'Alquilar un equipo de sonido', 'Escríbeme la ficha, toco el bajo'];
}

/** Rodrigo (dic-2026): le cuentas qué te hace falta y va colgando en la pared lo que encuentra, o te deja
 *  escrito el cartel. En el ordenador, la conversación a un lado y la pared al otro */
export default function Rodrigo() {
    const { user, userProfile, loading } = useAuth(), uid = user?.uid ?? null, hoy = useHoy(), navigate = useNavigate(), [params, setParams] = useSearchParams();
    const { turnos, pensando, texto } = useRodrigo(), ordenador = useMedia('(min-width: 1024px)'), movil = !useMedia('(min-width: 768px)'), [desde] = useState(() => Date.now());
    useTitulo('Rodrigo');
    usePantallaEntera(movil);
    useEffect(() => { if (!loading) esDe(uid); }, [loading, uid]);
    // Desde el buscador llega ya escrito: se le dice una vez
    const pedido = params.get('q')?.trim();
    useEffect(() => { if (!pedido || loading) return; setParams({}, { replace: true }); decirle(pedido, hoy); }, [pedido, loading, setParams, hoy]);

    const pared = useMemo(() => enLaPared(turnos), [turnos]), decir = (t: string) => decirle(t, hoy);
    // Preguntar a varios: al volver de entrar en la cuenta, la hoja se abre donde estaba
    const preguntando = params.has('preguntar') ? pared.find(t => t.hallazgos?.length)?.id : undefined, [cual, setCual] = useState('');
    const pregunta = (t: Turno) => ({ preguntando: (cual || preguntando) === t.id, alPreguntar: (si: boolean) => { setCual(si ? t.id : ''); if (!si && params.has('preguntar')) setParams({}, { replace: true }); } });
    const esNuevo = (t: Turno) => parseInt(t.id.slice(0, 8), 36) > desde;
    useEffect(() => { if (ordenador && pared[0] && esNuevo(pared[0])) window.scrollTo({ top: 0, behavior: 'smooth' }); }, [pared[0]?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    const volver = () => { if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) navigate(-1); else navigate('/ruta'); };
    const habla = (
        <Hablado turnos={turnos} pensando={pensando} texto={texto} ejemplos={ejemplosDe(userProfile?.primaryMode, ciudadCorta(userProfile?.location) || '')} desde={desde}
            alDecir={decir} alRepetir={() => otraVez(hoy)} alVolver={movil ? volver : undefined} conSuFoto={!ordenador || pared.length > 0} arriba={!ordenador && !movil ? <Mirando hoy={hoy} /> : undefined}
            dentro={ordenador ? undefined : t => pared.includes(t) && (t.preparado
                ? <Escrito t={t as Turno & { preparado: Preparado }} hoy={hoy} corto className="mb-3 mt-5 px-1" />
                : <Hallados t={t} uid={uid} hoy={hoy} enTira nuevo={esNuevo(t)} {...pregunta(t)} />)} />
    );
    if (movil) return createPortal(<div className="charla-movil pt-[env(safe-area-inset-top)]"><div aria-hidden className="pared" /><div className="lado h-full">{habla}</div></div>, document.body);
    return (
        <>
            <ParedDeFondo />
            <div className="lado rodrigo">
                {habla}
                {ordenador && (
                    <div className="rodrigo-pared">
                        {!pared.length ? <Mirando hoy={hoy} /> : pared.map(t => t.preparado
                            ? <section key={t.id} aria-label="Lo que ha dejado escrito"><Escrito t={t as Turno & { preparado: Preparado }} hoy={hoy} className={esNuevo(t) ? 'hallado es-nuevo' : undefined} /></section>
                            : <section key={t.id} aria-label={t.titulo}><h2 className="rodrigo-titulo">{t.titulo}</h2><Hallados t={t} uid={uid} hoy={hoy} nuevo={esNuevo(t)} {...pregunta(t)} /></section>)}
                    </div>
                )}
            </div>
        </>
    );
}

/** Antes de pedirle nada: su foto y, alrededor, cosas que hay ahora mismo en el muro */
function Mirando({ hoy }: { hoy: Date }) {
    const [piezas, setPiezas] = useState<Pieza[]>([]), navigate = useNavigate();
    useEffect(() => {
        let vivo = true;
        void loQueHay().then(d => {
            if (!vivo) return;
            const gente = d.artistas.filter(a => a.profilePhoto || a.coverPhoto).map(a => deGente(personaDe(a))), bolos = d.bolos.map(deBolo), equipo = d.anuncios.filter(l => l.images?.length).map(deAnuncio);
            setPiezas([bolos.find(p => p.tipo === 'bolo'), gente[0], equipo[0] ?? gente[1], bolos.find(p => p.tipo === 'nota') ?? gente[2]].filter((p): p is Pieza => !!p));
        });
        return () => { vivo = false; };
    }, []);
    const acciones: Acciones = { ver: p => { if (p.tipo === 'gente') navigate(p.g.a); }, abrir: () => { /* lleva el enlace */ }, gustar: () => { /* aquí no */ }, elegir: () => { /* aquí no */ }, apuntarme: e => navigate(`/eventos/${e.id}?apuntarme=1`) };
    return (
        <div className="rodrigo-mira">
            <div className="el"><FotoRodrigo /></div>
            {piezas.map((p, i) => <div key={p.clave} className={`otra-${i}`} style={{ '--orden': i + 1 } as CSSProperties}><PiezaMuro p={p} acciones={acciones} frase={FRASE_VACIA} hoy={hoy} colgarEn={{ bolo: '/publicar', grupo: '/publicar?para=grupo', equipo: '/market/create' }} sinCorazon /></div>)}
        </div>
    );
}
