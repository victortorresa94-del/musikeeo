import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { cambiarTurno } from '../../hooks/useRodrigo';
import { cuelgaDe } from '../../lib/carteles';
import { anuncioDe, BORRADORES, eventoDe, faltaDecir, guardarBorradores, leerBorradores, type Clase, type Hueco } from '../../lib/colgar';
import { colgarDeNuevo } from '../../lib/descolgar';
import { artistaNuevo } from '../../lib/miFicha';
import { enLista, fichaDe } from '../../lib/persona';
import type { FichaEscrita, Preparado, Turno } from '../../lib/rodrigo';
import { conPuntos } from '../../lib/texto';
import { cn } from '../../lib/utils';
import { colgarBolo, colgarEquipo, dondeCae } from '../../services/colgarService';
import { colgarFicha, tieneFicha } from '../../services/rodrigoService';
import { ciudadCorta } from '../bolos/tablon';
import { PapelBolo, PapelEquipo } from '../colgar/Papel';
import { Foto } from '../muro/Foto';
import { Celo } from '../muro/Piezas';
import { AMARILLO, ENLACE, GRIS } from '../ruta/piezas';

const DICE: Record<Hueco, string> = { que: 'qué es', motivo: 'para qué', cuando: 'qué día', donde: 'dónde', cuanto: 'el precio' };
const RETOCAR: Record<Clase, string> = { bolo: '/publicar', grupo: '/publicar?para=grupo', equipo: '/market/create' };

/** Lo que Rodrigo deja escrito, en su papel de verdad. No se cuelga nada hasta que lo dices */
export function Escrito({ t, hoy, corto, className }: { t: Turno & { preparado: Preparado }; hoy: Date; /** En la conversación: sin título */ corto?: boolean; className?: string }) {
    const { user, userProfile, profileLoading, refreshProfile } = useAuth(), navigate = useNavigate(), lugar = useLocation();
    const [va, setVa] = useState(false), papel = useRef<HTMLDivElement>(null), p = conMiCiudad(t.preparado, ciudadCorta(userProfile?.location) || '');
    const de = { uid: user?.uid ?? '', nombre: userProfile?.displayName || user?.displayName || 'Alguien de Musikeeo', foto: userProfile?.photoURL || user?.photoURL };
    const faltan = p.clase === 'ficha' ? [] : faltaDecir({ ...BORRADORES, [p.clase]: p.b }, p.clase);

    const retocar = () => { if (p.clase === 'ficha') return; guardarBorradores({ ...leerBorradores(), [p.clase]: p.b }); navigate(RETOCAR[p.clase]); };
    const colgar = async () => {
        if (va) return;
        if (faltan.length) { retocar(); return; }
        if (!user) { navigate('/login', { state: { from: lugar.pathname } }); return; }
        if (!profileLoading && !userProfile?.onboardingCompleted) { navigate('/onboarding', { state: { from: lugar.pathname } }); return; }
        setVa(true);
        try {
            if (p.clase === 'ficha') {
                const a = await colgarFicha(p.f, user.uid, userProfile);
                cambiarTurno(t.id, { colgado: a }); setVa(false); void refreshProfile();
                return;
            }
            const equipo = p.clase === 'equipo', id = p.clase === 'equipo' ? await colgarEquipo(anuncioDe(p.b, de, [])) : await colgarBolo(eventoDe(p.b, p.clase, de, hoy));
            const a = `${equipo ? '/market' : '/eventos'}/${id}`, muro = p.clase === 'equipo' ? '/muro' : dondeCae(p.b);
            // El papel vuela de aquí a su sitio en el muro (lib/descolgar)
            if (papel.current) papel.current.dataset.papel = `/rodrigo/${t.id}`;
            colgarDeNuevo(`/rodrigo/${t.id}`, () => { navigate(muro, { state: { recien: { tipo: equipo ? 'anuncio' : 'bolo', id } } }); window.scrollTo(0, 0); }, a);
            cambiarTurno(t.id, { colgado: a });
        } catch (e) {
            console.error('No se ha podido colgar:', e);
            toast.error('No se ha podido colgar. Sigue aquí: prueba otra vez.');
            setVa(false);
        }
    };

    return (
        <div className={cn('escrito', className)}>
            <div ref={papel} className="papel">
                {p.clase === 'ficha' ? <PapelFicha f={p.f} foto={userProfile?.photoURL || user?.photoURL || undefined} /> : p.clase === 'equipo' ? <PapelEquipo q={p.b} de={de} /> : <PapelBolo b={p.b} clase={p.clase} e={{ ...eventoDe(p.b, p.clase, de, hoy), id: `rodrigo${t.id}` }} faltan={faltan} />}
            </div>
            <div className="min-w-0">
                {!corto && <h2 className="rodrigo-titulo">{t.colgado ? 'Ya está colgado.' : p.clase === 'ficha' ? 'Así quedaría tu ficha.' : 'Esto es lo que colgaría.'}</h2>}
                {p.clase === 'ficha' ? <DiceLaFicha f={p.f} uid={t.colgado ? undefined : user?.uid} className={corto ? '' : 'mt-5'} />
                    : !t.colgado && (faltan.length > 0 || p.b.cuenta) && <p className={cn('max-w-[40ch] text-[17px] leading-snug text-foreground/80 md:text-[19px]', !corto && 'mt-4')}>{faltan.length ? `Falta decir ${enLista(faltan.map(h => DICE[h]))}.` : p.b.cuenta}</p>}
                <div className={cn('flex flex-wrap items-center gap-x-7 gap-y-2', corto ? 'mt-4' : 'mt-7')}>
                    {t.colgado ? <Link to={t.colgado} className={GRIS}>{p.clase === 'ficha' ? 'Ver mi ficha' : 'Verlo'}</Link> : (
                        <button type="button" onClick={() => void colgar()} aria-busy={va} className={cn(AMARILLO, 'min-w-[150px]')}>
                            {va ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Colgándolo" /> : faltan.length ? 'Completarlo' : p.clase === 'ficha' ? 'Colgar mi ficha' : 'Colgarlo'}
                        </button>
                    )}
                    {t.colgado ? p.clase === 'ficha' && <Link to="/panel/perfil" className={ENLACE}>Retocarla</Link>
                        : p.clase !== 'ficha' && !faltan.length && <button type="button" onClick={retocar} className={ENLACE}>{p.clase === 'equipo' ? 'Ponerle fotos' : 'Retocarlo'}</button>}
                </div>
                {!t.colgado && !corto && <p className="mt-5 max-w-[36ch] text-[16px] leading-snug text-muted-foreground">¿Cambiarías algo? Díselo y lo vuelve a escribir.</p>}
            </div>
        </div>
    );
}

/** Lo tuyo es donde estás tú, si no has dicho otra cosa; un bolo puede ser en cualquier sitio */
function conMiCiudad(p: Preparado, mia: string): Preparado {
    if (p.clase === 'grupo') return { ...p, b: { ...p.b, donde: p.b.donde || mia } };
    if (p.clase === 'equipo') return { ...p, b: { ...p.b, donde: p.b.donde || mia } };
    return p;
}

/** Con las mismas palabras con las que luego se verá en el muro (lib/persona) */
const comoFicha = (f: FichaEscrita) => fichaDe({ artista: artistaNuevo('', { artistName: f.nombre || 'Tu nombre', tags: f.que, genres: f.estilos, city: f.ciudad, bio: f.bio, isPublic: true, ...(f.desde ? { priceFrom: f.desde } : {}) }), proveedor: null, perfil: null })!;

function PapelFicha({ f, foto }: { f: FichaEscrita; foto?: string }) {
    const x = comoFicha(f);
    return (
        <div className="colgado es-ficha" style={cuelgaDe(`ficha${f.nombre}`, 2) as CSSProperties}>
            <span aria-hidden className="colgado-sombra" />
            <Foto src={foto} dibujo={x.dibujo} nombre={x.nombre} hueco="0.9" />
            <Celo clave={x.nombre} />
        </div>
    );
}

function DiceLaFicha({ f, uid, className }: { f: FichaEscrita; uid?: string; className?: string }) {
    const [ya, setYa] = useState(''), x = comoFicha(f);
    useEffect(() => { let vivo = true; if (uid) void tieneFicha(uid).then(n => { if (vivo) setYa(n); }); return () => { vivo = false; }; }, [uid]);
    return (
        <div className={cn('max-w-[46ch]', className)}>
            <p className="frase-ficha">{x.frase}{x.precio ? ` Desde ${conPuntos(x.precio)} €.` : ''}</p>
            {x.bio && <p className="mt-3 text-[17px] leading-relaxed text-foreground/80">{x.bio}</p>}
            {ya && <p className="mt-3 text-[16px] leading-snug text-muted-foreground">Cambia la ficha que ya tienes, la de {ya}.</p>}
        </div>
    );
}
