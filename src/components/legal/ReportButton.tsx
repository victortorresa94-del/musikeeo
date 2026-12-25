import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Flag, Loader2 } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { BotonHoja, Hoja } from '../cancionero/Hoja';

const MOTIVOS = [
    { value: 'inappropriate', label: 'Es ofensivo o no pinta nada aquí' },
    { value: 'illegal', label: 'Es ilegal o una falsificación' },
    { value: 'copyright', label: 'Usa algo mío sin permiso' },
    { value: 'scam', label: 'Es una estafa' },
    { value: 'spam', label: 'Es publicidad o está repetido' },
    { value: 'impersonation', label: 'Se hace pasar por alguien' },
    { value: 'other', label: 'Otra cosa' },
];

/** Denunciar un anuncio, un bolo, un perfil o un mensaje: qué pasa y, si quieres, los detalles */
export default function ReportButton({ targetType, targetId, variant = 'icon', className = '' }: {
    targetType: 'listing' | 'event' | 'user' | 'message';
    targetId: string;
    /** Solo el icono, o la palabra */
    variant?: 'icon' | 'text';
    className?: string;
}) {
    const { user } = useAuth(), navigate = useNavigate(), { pathname, search } = useLocation();
    const [abierta, setAbierta] = useState(false), [motivo, setMotivo] = useState(''), [detalles, setDetalles] = useState(''), [enviando, setEnviando] = useState(false);

    const abrir = () => { if (user) setAbierta(true); else navigate('/login', { state: { from: pathname + search } }); };
    const cerrar = () => { if (!enviando) setAbierta(false); };
    const enviar = async () => {
        if (!user || !motivo) return;
        setEnviando(true);
        try {
            await addDoc(collection(db, 'reports'), {
                reporterId: user.uid, reporterEmail: user.email, targetType, targetId, reason: motivo,
                details: detalles.trim().slice(0, 500), status: 'pending', createdAt: serverTimestamp(),
            });
            toast.success('Gracias. Lo miramos.');
            setAbierta(false); setMotivo(''); setDetalles('');
        } catch (e) {
            console.error('No se ha podido denunciar:', e);
            toast.error('No se ha podido enviar. Prueba otra vez.');
        } finally { setEnviando(false); }
    };

    return (
        <>
            {variant === 'icon'
                ? <button type="button" onClick={e => { e.stopPropagation(); abrir(); }} aria-label="Denunciar" className={`flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-fill hover:text-foreground ${className}`}><Flag className="h-[18px] w-[18px]" /></button>
                : <button type="button" onClick={abrir} className={`inline-flex min-h-[44px] items-center text-[15px] font-medium text-muted-foreground underline decoration-foreground/20 underline-offset-4 hover:text-foreground ${className}`}>Denunciar</button>}
            <Hoja abierta={abierta} onCerrar={cerrar} titulo="Denunciar" izquierda={<BotonHoja onClick={cerrar}>Cancelar</BotonHoja>}>
                <div className="px-5 pb-5 pt-1">
                    <fieldset>
                        <legend className="text-[17px] font-semibold text-foreground">¿Qué pasa?</legend>
                        <div className="mt-1 divide-y divide-hairline">
                            {MOTIVOS.map(m => (
                                <label key={m.value} className="flex min-h-[50px] cursor-pointer items-center justify-between gap-3 text-[17px] text-foreground">
                                    {m.label}
                                    <input type="radio" name="motivo" value={m.value} checked={motivo === m.value} onChange={() => setMotivo(m.value)} className="h-5 w-5 shrink-0 accent-foreground" />
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <textarea value={detalles} onChange={e => setDetalles(e.target.value.slice(0, 500))} rows={3} aria-label="Cuéntalo, si quieres" placeholder="Cuéntalo, si quieres"
                        className="mt-3 w-full resize-none rounded-[18px] bg-fill p-4 text-[17px] leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/15" />
                    <button type="button" onClick={enviar} disabled={!motivo || enviando} aria-busy={enviando} className="pulsable mt-3 flex h-[52px] w-full items-center justify-center rounded-full bg-foreground text-[17px] font-semibold text-background disabled:opacity-40">
                        {enviando ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Enviando" /> : 'Enviar'}
                    </button>
                </div>
            </Hoja>
        </>
    );
}
