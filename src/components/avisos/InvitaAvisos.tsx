import { useState } from 'react';
import { useAvisos } from '../../hooks/useAvisos';
import { cn } from '../../lib/utils';
import { FOCO } from '../ui/estilos';
import { PORQUE, useEncender } from './useEncender';

const LUEGO = 'musikeeo-avisos-luego', DOS_SEMANAS = 14 * 24 * 3600_000;
const loDejo = () => { try { return Date.now() - Number(localStorage.getItem(LUEGO)) < DOS_SEMANAS; } catch { return false; } };

/** «¿Te avisamos cuando conteste?», justo después de pedir o de publicar algo, que es cuando sirve. Nunca al
 *  entrar en la app. Si dice que no, no se le vuelve a preguntar en dos semanas */
export function InvitaAvisos({ pregunta, className }: { pregunta: string; className?: string }) {
    const { queda } = useAvisos(), { aqui, ocupado, cambia, puede, aparato } = useEncender(), [fuera, setFuera] = useState(loDejo);
    if (!queda || aqui || fuera || (puede !== 'si' && puede !== 'instalar')) return null;
    const quita = () => { try { localStorage.setItem(LUEGO, String(Date.now())); } catch { /* se quita solo de aquí */ } setFuera(true); };
    const boton = 'pulsable h-11 rounded-full px-5 text-[16px] font-semibold disabled:opacity-60';
    return (
        <section aria-label="Avisos" className={cn('flex gap-3 rounded-[20px] bg-fill p-4', className)}>
            <img src="/images/3d/altavoz.webp" alt="" className="h-14 w-14 shrink-0 object-contain" />
            <div className="min-w-0 flex-1">
                <p className="text-[17px] font-bold leading-snug text-foreground">{pregunta}</p>
                <p className="mt-0.5 text-[15px] leading-snug text-muted-foreground">{puede === 'instalar' ? PORQUE.instalar() : `Te suena en ${aparato}, aunque no tengas la app abierta.`}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    {puede === 'si' && <button type="button" onClick={() => void cambia()} disabled={ocupado} className={cn(boton, FOCO, 'bg-foreground text-background')}>{ocupado ? 'Un momento…' : 'Avísame'}</button>}
                    <button type="button" onClick={quita} className={cn(boton, FOCO, puede === 'si' ? 'text-foreground' : 'bg-fill-strong text-foreground')}>{puede === 'si' ? 'Ahora no' : 'Entendido'}</button>
                </div>
            </div>
        </section>
    );
}
