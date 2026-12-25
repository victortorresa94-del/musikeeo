import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { cambiarTurno } from '../../hooks/useRodrigo';
import { anuncioDe, BORRADORES, eventoDe, faltaDecir, guardarBorradores, leerBorradores, type Clase, type Hueco } from '../../lib/colgar';
import { artistaNuevo } from '../../lib/miFicha';
import { personaDe } from '../../lib/oferta';
import { enLista } from '../../lib/persona';
import type { FichaEscrita, Preparado, Turno } from '../../lib/rodrigo';
import { cn } from '../../lib/utils';
import { colgarBolo, colgarEquipo } from '../../services/colgarService';
import { colgarFicha, tieneFicha } from '../../services/rodrigoService';
import type { Event, Listing } from '../../types';
import { ciudadCorta } from '../bolos/tablon';
import { TarjetaAnuncio, TarjetaBolo, TarjetaGente, TarjetaSeBusca } from '../tarjetas/Tarjetas';
import { AMARILLO, GRIS } from '../ui/estilos';

const DICE: Record<Hueco, string> = { que: 'qué es', motivo: 'para qué', cuando: 'qué día', donde: 'dónde', cuanto: 'el precio' };
const EDITAR: Record<Clase, string> = { bolo: '/publicar', grupo: '/publicar?para=grupo', equipo: '/market/create' };

/** Lo que Rodrigo deja escrito, tal como se verá. No se publica nada hasta que lo dices */
export function Escrito({ t, hoy, className }: { t: Turno & { preparado: Preparado }; hoy: Date; className?: string }) {
    const { user, userProfile, profileLoading, refreshProfile } = useAuth(), navigate = useNavigate(), lugar = useLocation();
    const [va, setVa] = useState(false), [suya, setSuya] = useState(''), p = conMiCiudad(t.preparado, ciudadCorta(userProfile?.location) || '');
    const de = { uid: user?.uid ?? '', nombre: userProfile?.displayName || user?.displayName || 'Alguien de Musikeeo', foto: userProfile?.photoURL || user?.photoURL };
    const faltan = p.clase === 'ficha' ? [] : faltaDecir({ ...BORRADORES, [p.clase]: p.b }, p.clase), uid = user?.uid, esFicha = p.clase === 'ficha';
    // Si ya tenías ficha, se dice: esto la cambia
    useEffect(() => { let vivo = true; if (esFicha && uid && !t.colgado) void tieneFicha(uid).then(n => { if (vivo) setSuya(n); }); return () => { vivo = false; }; }, [esFicha, uid, t.colgado]);

    const editar = () => { if (p.clase === 'ficha') return; guardarBorradores({ ...leerBorradores(), [p.clase]: p.b }); navigate(EDITAR[p.clase]); };
    const publicar = async () => {
        if (va) return;
        if (faltan.length) { editar(); return; }
        if (!user) { navigate('/login', { state: { from: lugar.pathname } }); return; }
        if (!profileLoading && !userProfile?.onboardingCompleted) { navigate('/onboarding', { state: { from: lugar.pathname } }); return; }
        setVa(true);
        try {
            if (p.clase === 'ficha') { cambiarTurno(t.id, { colgado: await colgarFicha(p.f, user.uid, userProfile) }); void refreshProfile(); }
            else {
                const a = p.clase === 'equipo' ? `/market/${await colgarEquipo(anuncioDe(p.b, de, []))}` : `/eventos/${await colgarBolo(eventoDe(p.b, p.clase, de, hoy))}`;
                cambiarTurno(t.id, { colgado: a });
                navigate(a, { state: { recien: true } });
            }
        } catch (e) {
            console.error('No se ha podido publicar:', e);
            toast.error('No se ha podido publicar. Sigue aquí: prueba otra vez.');
        } finally { setVa(false); }
    };

    const tarjeta = p.clase === 'ficha' ? <TarjetaGente g={personaDe(comoArtista(p.f, userProfile?.photoURL || user?.photoURL || undefined))} />
        : p.clase === 'equipo' ? <TarjetaAnuncio l={{ ...anuncioDe(p.b, de, []), id: 'boceto', title: p.b.cosa || '¿Qué es?' } as Listing} />
            : p.clase === 'grupo' ? <TarjetaSeBusca e={{ ...eventoDe(p.b, p.clase, de, hoy), id: `rodrigo${t.id}` } as Event} /> : <TarjetaBolo e={{ ...eventoDe(p.b, p.clase, de, hoy), id: `rodrigo${t.id}` } as Event} />;
    const dice = p.clase === 'ficha' ? p.f.bio : p.b.cuenta;
    return (
        <div className={cn('w-full max-w-[560px] rounded-[24px] border border-hairline-strong bg-sheet p-4 md:p-5', className)}>
            <div className="grid grid-cols-[minmax(0,136px)_minmax(0,1fr)] gap-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-6">
                <div inert>{tarjeta}</div>
                <div className="min-w-0">
                    <p className="text-[18px] font-bold leading-tight tracking-[-0.02em] text-foreground">{t.colgado ? 'Publicado' : p.clase === 'ficha' ? 'Así quedaría tu ficha' : 'Así saldría'}</p>
                    {!t.colgado && faltan.length > 0 && <p className="mt-2 text-[16px] font-semibold leading-snug text-foreground">Falta decir {enLista(faltan.map(h => DICE[h]))}.</p>}
                    {dice && <p className="mt-2 line-clamp-6 text-[16px] leading-[1.42] text-muted-foreground">{dice}</p>}
                    {suya && !t.colgado && <p className="mt-2 text-[15px] leading-snug text-muted-foreground">Cambia la ficha que ya tienes, la de {suya}.</p>}
                </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
                {t.colgado ? <>
                    <Link to={t.colgado} className={cn(GRIS, 'h-12 px-6 text-[16px]')}>{p.clase === 'ficha' ? 'Ver mi ficha' : 'Verlo'}</Link>
                    {p.clase === 'ficha' && <Link to="/panel/perfil" className={cn(GRIS, 'h-12 px-6 text-[16px]')}>Editarla</Link>}
                </> : <>
                    <button type="button" onClick={() => void publicar()} aria-busy={va} className={cn(AMARILLO, 'h-12 min-w-[130px] px-6 text-[16px]')}>
                        {va ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Publicándolo" /> : faltan.length ? 'Completarlo' : p.clase === 'ficha' ? 'Publicar mi ficha' : 'Publicar'}
                    </button>
                    {p.clase !== 'ficha' && !faltan.length && <button type="button" onClick={editar} className={cn(GRIS, 'h-12 px-6 text-[16px]')}>{p.clase === 'equipo' ? 'Ponerle fotos' : 'Editar'}</button>}
                </>}
            </div>
            {!t.colgado && <p className="mt-3.5 text-[15px] leading-snug text-muted-foreground">¿Cambiarías algo? Díselo y lo vuelve a escribir.</p>}
        </div>
    );
}

/** Lo tuyo es donde estás tú, si no has dicho otra cosa; un bolo puede ser en cualquier sitio */
function conMiCiudad(p: Preparado, mia: string): Preparado {
    if (p.clase === 'grupo') return { ...p, b: { ...p.b, donde: p.b.donde || mia } };
    if (p.clase === 'equipo') return { ...p, b: { ...p.b, donde: p.b.donde || mia } };
    return p;
}
const comoArtista = (f: FichaEscrita, foto?: string) => artistaNuevo('', { artistName: f.nombre || 'Tu nombre', tags: f.que, genres: f.estilos, city: f.ciudad, bio: f.bio, isPublic: true, ...(foto ? { profilePhoto: foto } : {}), ...(f.desde ? { priceFrom: f.desde } : {}) });
