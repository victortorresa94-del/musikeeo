import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Hoja, BotonHoja } from '../cancionero/Hoja';
import { Avatar } from '../ui/Avatar';
import { Icono } from '../layout/iconos';
import { OBJETO_3D } from '../../config/objetos3d';

// Postularse: lo que va a ver quien organiza y, si quieres, una frase tuya. Las sugerencias solo
// se añaden si las tocas: nadie dice por ti que tienes la fecha libre
const SUGERENCIAS = ['Tengo la fecha libre.', 'Llevo mi equipo de sonido.', 'Te puedo pasar un vídeo.', '¿Cuánto dura el pase?'];
const OFICIO: Record<string, string> = { musician: 'Músico o banda', organizer: 'Organiza bolos', provider: 'Técnico de sonido' };

export function HojaPostularme({ abierta, onCerrar, quien, titulo, onEnviar, onEscribir }: {
    abierta: boolean; onCerrar: () => void; quien: string; titulo: string;
    onEnviar: (mensaje: string) => Promise<boolean>; onEscribir: () => void;
}) {
    const { user, userProfile } = useAuth();
    const [mensaje, setMensaje] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [hecho, setHecho] = useState(false);
    const nombre = userProfile?.displayName || user?.displayName || 'Tú';
    const foto = userProfile?.photoURL || user?.photoURL;

    const enviar = async () => {
        setEnviando(true);
        const bien = await onEnviar(mensaje);
        setEnviando(false);
        if (bien) setHecho(true);
    };

    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} titulo={hecho ? 'Enviada' : 'Postularme'}
            izquierda={hecho ? undefined : <BotonHoja onClick={onCerrar}>Cancelar</BotonHoja>}
            derecha={hecho ? <BotonHoja fuerte onClick={onCerrar}>Listo</BotonHoja> : undefined}>
            {hecho ? (
                <div className="px-6 pt-2 pb-7 text-center">
                    <motion.img src={OBJETO_3D.microfono} alt="" initial={{ scale: 0.7, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                        className="mx-auto h-28 w-28 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.16)]" />
                    <p className="mt-4 text-[20px] font-bold leading-tight text-foreground text-balance">{quien} ya puede ver tu perfil</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground text-balance">Si le encajas, te escribe por Mensajes. En Bolos verás si te acepta.</p>
                    <button type="button" onClick={onEscribir} className="pulsable mt-5 h-[52px] w-full rounded-[14px] bg-fill text-[16px] font-semibold text-foreground">Escribirle ahora</button>
                </div>
            ) : (
                <div className="px-5 pt-2 pb-5">
                    <p className="text-[14px] text-muted-foreground">{quien} verá tu perfil:</p>
                    <div className="mt-2.5 flex items-center gap-3">
                        <Avatar src={foto} name={nombre} className="h-12 w-12 text-[18px]" />
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-[16px] font-semibold text-foreground">{nombre}</span>
                            <span className="block truncate text-[14px] text-muted-foreground">{[OFICIO[userProfile?.primaryMode || ''], userProfile?.location?.split(',')[0]].filter(Boolean).join(' · ')}</span>
                        </span>
                        <Link to="/panel/perfil" className="shrink-0 text-[14px] font-semibold text-foreground underline underline-offset-2">{foto ? 'Editar' : 'Poner foto'}</Link>
                    </div>
                    <label className="mt-5 block">
                        <span className="text-[15px] font-semibold text-foreground">Escríbele algo <span className="font-normal text-muted-foreground">(si quieres)</span></span>
                        <textarea value={mensaje} onChange={e => setMensaje(e.target.value.slice(0, 600))} rows={4} placeholder={`Por qué te encaja «${titulo}»`}
                            className="mt-2 w-full rounded-[14px] bg-fill p-4 text-[16px] leading-relaxed text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-foreground/10" />
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {SUGERENCIAS.filter(s => !mensaje.includes(s)).map(s => (
                            <button key={s} type="button" onClick={() => setMensaje(m => (m.trim() ? `${m.trim()} ${s}` : s))}
                                className="pulsable h-9 px-3.5 rounded-full bg-fill text-[14px] font-medium text-foreground flex items-center gap-1">
                                <Icono n="mas" className="h-3.5 w-3.5" /> {s.replace(/[.]$/, '')}
                            </button>
                        ))}
                    </div>
                    <button type="button" onClick={enviar} disabled={enviando} aria-busy={enviando}
                        className="pulsable mt-5 h-[52px] w-full rounded-[14px] bg-primary text-primary-foreground text-[17px] font-semibold flex items-center justify-center disabled:opacity-80">
                        {enviando ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Enviando" /> : 'Enviar mi postulación'}
                    </button>
                </div>
            )}
        </Hoja>
    );
}
