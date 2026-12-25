import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ciudadCorta } from '../../components/bolos/tablon';
import { INICIO } from '../../components/layout/destinos';
import { Escrito } from '../../components/rodrigo/Escrito';
import { Hablado } from '../../components/rodrigo/Hablado';
import { Hallados } from '../../components/rodrigo/Hallados';
import { useAuth } from '../../context/AuthContext';
import { useMedia } from '../../hooks/useMedia';
import { usePantallaEntera } from '../../hooks/usePantallaEntera';
import { decirle, esDe, otraVez, useRodrigo } from '../../hooks/useRodrigo';
import { useHoy } from '../../hooks/useRuta';
import { useTitulo } from '../../hooks/useTitulo';
import { loQueVale, type Preparado, type Turno } from '../../lib/rodrigo';
import type { UserMode } from '../../types';

/** Lo que se le puede pedir, según a qué te dedicas */
function ejemplosDe(modo: UserMode | undefined, ciudad: string): string[] {
    const en = ciudad ? ` en ${ciudad}` : '';
    if (modo === 'musician') return [`Bolos${en} para mí`, 'Un bajista para mi grupo', 'Un equipo de sonido en alquiler', 'Escríbeme la ficha'];
    if (modo === 'provider') return ['Bolos que busquen técnico', 'Quiero alquilar mi equipo', `Bandas${en}`, 'Vendo una mesa de sonido'];
    if (modo === 'organizer') return [`Una banda para el sábado${en}`, 'Un DJ para una boda', 'Un técnico de sonido', 'Escríbeme el anuncio de un bolo'];
    return ['Una banda para una boda en Sitges', 'Bolos para mi grupo de rumba', 'Alquilar un equipo de sonido', 'Escríbeme la ficha, toco el bajo'];
}

/** Rodrigo: le cuentas qué necesitas y te enseña lo que hay, o te deja escrito el anuncio. Una
 *  conversación, como con cualquier asistente */
export default function Rodrigo() {
    const { user, userProfile, loading } = useAuth(), uid = user?.uid ?? null, hoy = useHoy(), navigate = useNavigate(), [params, setParams] = useSearchParams();
    const { turnos, pensando, texto } = useRodrigo(), movil = !useMedia('(min-width: 768px)'), [desde] = useState(() => Date.now());
    useTitulo('Rodrigo');
    usePantallaEntera(movil);
    useEffect(() => { if (!loading) esDe(uid); }, [loading, uid]);
    // Desde el buscador llega ya escrito: se le dice una vez
    const pedido = params.get('q')?.trim();
    useEffect(() => { if (!pedido || loading) return; setParams({}, { replace: true }); decirle(pedido, hoy); }, [pedido, loading, setParams, hoy]);

    const vale = useMemo(() => loQueVale(turnos), [turnos]);
    // Preguntar a varios: al volver de entrar en la cuenta, la hoja se abre donde estaba
    const preguntando = params.has('preguntar') ? vale.find(t => t.hallazgos?.length)?.id : undefined, [cual, setCual] = useState('');
    const alPreguntar = (t: Turno) => (si: boolean) => { setCual(si ? t.id : ''); if (!si && params.has('preguntar')) setParams({}, { replace: true }); };
    const volver = () => { if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) navigate(-1); else navigate(INICIO); };
    const habla = (
        <Hablado turnos={turnos} pensando={pensando} texto={texto} ejemplos={ejemplosDe(userProfile?.primaryMode, ciudadCorta(userProfile?.location) || '')} desde={desde}
            alDecir={t => decirle(t, hoy)} alRepetir={() => otraVez(hoy)} alVolver={movil ? volver : undefined}
            dentro={t => vale.includes(t) && (t.preparado
                ? <Escrito t={t as Turno & { preparado: Preparado }} hoy={hoy} className="mt-3" />
                : <Hallados t={t} uid={uid} hoy={hoy} preguntando={(cual || preguntando) === t.id} alPreguntar={alPreguntar(t)} className="mb-3 mt-4" />)} />
    );
    if (movil) return createPortal(<div className="fixed inset-x-0 top-[var(--vv-top,0px)] z-[70] h-[var(--vv-h,100dvh)] bg-background pt-[env(safe-area-inset-top)]">{habla}</div>, document.body);
    return <div className="h-[calc(100dvh-var(--menu))]">{habla}</div>;
}
