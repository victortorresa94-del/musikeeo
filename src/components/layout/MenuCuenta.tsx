import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, LogOut, Map as MapaIcono, MessageSquareText, Settings, SlidersHorizontal } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { useDesplegable } from '../../hooks/useDesplegable';
import { usePendientes } from '../../hooks/usePendientes';
import { useTheme } from '../../hooks/useTheme';
import { Avatar } from '../ui/Avatar';

// Tu foto, arriba a la derecha: tu perfil, tu ficha y lo que no cabe en el menú
const ROL: Record<string, string> = { musician: 'Músico o banda', organizer: 'Sala o promotor', provider: 'Técnico o tienda' };
const FICHA: Record<string, string> = { musician: 'Editar mi ficha de artista', organizer: 'Editar mi ficha de sala', provider: 'Editar mis servicios' };

export function MenuCuenta({ activa }: { activa?: boolean }) {
    const { user, userProfile, logout } = useAuth(), { cuantos } = usePendientes();
    const { abierto, alternar, cerrar, caja } = useDesplegable();
    const { isDark, setLight, setDark } = useTheme();
    const nombre = userProfile?.displayName || user?.displayName || 'Tu perfil';
    const foto = userProfile?.photoURL || user?.photoURL;
    const modo = userProfile?.primaryMode || 'musician';
    const enlaces = [
        { icono: SlidersHorizontal, texto: FICHA[modo], a: '/panel' },
        { icono: CalendarDays, texto: 'Mi calendario', a: '/panel/calendario' },
        { icono: MapaIcono, texto: 'Quién tienes cerca', a: '/mapa' },
        { icono: MessageSquareText, texto: 'Preguntar a Rodrigo', a: '/rodrigo' },
        { icono: Settings, texto: 'Ajustes', a: '/panel/ajustes' },
    ];
    const opcion = 'w-full h-11 px-3 rounded-xl flex items-center gap-3 text-left text-[15px] text-foreground hover:bg-fill focus-visible:bg-fill focus:outline-none';
    return (
        <div ref={caja} className="relative">
            <button onClick={alternar} aria-haspopup="menu" aria-expanded={abierto} aria-label={cuantos ? `Tu cuenta, ${cuantos} sin contestar` : 'Tu cuenta'}
                className={cn('pulsable relative block rounded-full p-[3px]', activa || abierto ? 'ring-2 ring-foreground' : 'ring-1 ring-hairline-strong')}>
                <Avatar src={foto} name={nombre} className="h-8 w-8 text-[14px]" />
                {cuantos > 0 && <span aria-hidden className="absolute -right-1.5 -top-1 min-w-[20px] h-5 px-1.5 rounded-full bg-destructive text-destructive-foreground text-[12px] font-bold leading-5 text-center">{cuantos > 9 ? '9+' : cuantos}</span>}
            </button>
            <AnimatePresence>
                {abierto && (
                    <motion.div role="menu" aria-label="Tu cuenta" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute right-0 top-[calc(100%+12px)] z-50 w-[300px] origin-top-right rounded-[22px] bg-sheet border border-hairline shadow-e3 p-2">
                        <Link role="menuitem" to="/profile" onClick={cerrar} className="flex items-center gap-3 rounded-2xl p-2.5 hover:bg-fill focus-visible:bg-fill focus:outline-none">
                            <Avatar src={foto} name={nombre} className="h-12 w-12 text-[18px]" />
                            <span className="min-w-0">
                                <span className="block truncate text-[16px] font-bold text-foreground">{nombre}</span>
                                <span className="block truncate text-[13px] text-muted-foreground">{cuantos ? `${cuantos} sin contestar` : ROL[modo]}</span>
                            </span>
                        </Link>
                        <div className="my-1.5 mx-2.5 h-px bg-hairline" />
                        {enlaces.map(({ icono: I, texto, a }) => (
                            <Link key={a} role="menuitem" to={a} onClick={cerrar} className={opcion}>
                                <I className="h-[19px] w-[19px] shrink-0 text-muted-foreground" strokeWidth={1.8} /> <span className="truncate">{texto}</span>
                            </Link>
                        ))}
                        <div className="my-1.5 mx-2.5 h-px bg-hairline" />
                        <div className="h-11 px-3 flex items-center justify-between gap-3">
                            <span className="text-[15px] text-foreground">Aspecto</span>
                            <SelectorTema isDark={isDark} claro={setLight} oscuro={setDark} />
                        </div>
                        <button role="menuitem" onClick={() => { cerrar(); void logout(); }} className={opcion}>
                            <LogOut className="h-[19px] w-[19px] shrink-0 text-muted-foreground" strokeWidth={1.8} /> Cerrar sesión
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export function SelectorTema({ isDark, claro, oscuro }: { isDark: boolean; claro: () => void; oscuro: () => void }) {
    return (
        <span className="flex rounded-full bg-fill p-0.5" role="group" aria-label="Aspecto">
            {([['Claro', !isDark, claro], ['Oscuro', isDark, oscuro]] as const).map(([t, on, f]) => (
                <button key={t} onClick={f} aria-pressed={on}
                    className={cn('h-8 px-3.5 rounded-full text-[13px] font-semibold', on ? 'bg-sheet text-foreground shadow-e1' : 'text-muted-foreground hover:text-foreground')}>{t}</button>
            ))}
        </span>
    );
}
