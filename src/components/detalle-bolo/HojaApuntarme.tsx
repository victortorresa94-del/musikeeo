import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { segun } from '../../lib/texto';
import { BotonHoja, Hoja } from '../cancionero/Hoja';
import { Avatar } from '../ui/Avatar';

// Apuntarse a un bolo: lo que va a ver quien organiza y, si quieres, una frase tuya. Las sugerencias
// solo se añaden si las tocas: nadie dice por ti que tienes la fecha libre
const SUGERENCIAS = ['Tengo la fecha libre.', 'Llevo mi equipo de sonido.', 'Te puedo pasar un vídeo.', '¿Cuánto dura el pase?'];
// Si lo que falta es una cosa (una correa, un ampli), se queda para dársela
const DE_COSA = ['Te lo puedo acercar.', '¿Dónde quedamos?', '¿Para qué hora lo necesitas?'];

export function HojaApuntarme({ abierta, onCerrar, quien, dice, onEnviar }: {
    abierta: boolean; onCerrar: () => void; quien: string;
    /** «Apuntarme» o «Tengo una» (ver `contestar`) */
    dice: { boton: string; cosa: boolean };
    /** Devuelve si ha salido bien: entonces la hoja se cierra y cae el sello */
    onEnviar: (mensaje: string) => Promise<boolean>;
}) {
    const { user, userProfile } = useAuth();
    const [mensaje, setMensaje] = useState(''), [enviando, setEnviando] = useState(false);
    const nombre = userProfile?.displayName || user?.displayName || 'Tú', foto = userProfile?.photoURL || user?.photoURL;
    const enviar = async () => { setEnviando(true); await onEnviar(mensaje); setEnviando(false); };
    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} titulo={dice.boton} izquierda={<BotonHoja onClick={onCerrar}>Cancelar</BotonHoja>}>
            <div className="px-5 pb-5 pt-2">
                <div className="flex items-center gap-3">
                    <Avatar src={foto} name={nombre} className="h-14 w-14 shrink-0 text-[20px]" />
                    <p className="min-w-0 flex-1 text-[16px] leading-snug text-muted-foreground text-balance">{quien} {segun(quien, 'verá', 'verán')} la ficha de <b className="font-semibold text-foreground">{nombre}</b>.</p>
                    <Link to="/panel/perfil" className="flex min-h-[44px] shrink-0 items-center text-[15px] font-semibold text-foreground underline decoration-foreground/25 decoration-2 underline-offset-4">{foto ? 'Retocarla' : 'Poner foto'}</Link>
                </div>
                <label className="mt-4 block">
                    <span className="sr-only">Escríbele algo, si quieres</span>
                    <textarea value={mensaje} onChange={e => setMensaje(e.target.value.slice(0, 600))} rows={4} placeholder="Escríbele algo, si quieres"
                        className="w-full resize-none rounded-[18px] bg-fill p-4 text-[17px] leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/15" />
                </label>
                <div className="mt-2.5 flex flex-wrap gap-2">
                    {(dice.cosa ? DE_COSA : SUGERENCIAS).filter(s => !mensaje.includes(s)).map(s => (
                        <button key={s} type="button" onClick={() => setMensaje(m => (m.trim() ? `${m.trim()} ${s}` : s))} className="pulsable h-10 rounded-full bg-fill px-4 text-[15px] font-medium text-foreground">{s.replace(/[.]$/, '')}</button>
                    ))}
                </div>
                <button type="button" onClick={enviar} disabled={enviando} aria-busy={enviando}
                    className="pulsable mt-5 flex h-[52px] w-full items-center justify-center rounded-full bg-primary text-[17px] font-semibold text-primary-foreground disabled:opacity-80">
                    {enviando ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Enviando" /> : dice.boton}
                </button>
            </div>
        </Hoja>
    );
}
