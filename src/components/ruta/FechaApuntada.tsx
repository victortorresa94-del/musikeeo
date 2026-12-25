import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCancionero } from '../../hooks/useCancionero';
import { diaDe, horarioDe, type Fecha } from '../../lib/ruta';
import { etiquetasDe, precioBolo } from '../bolos/tablon';
import { useBolo } from '../detalle-bolo/useBolo';
import { Cartel } from '../muro/Cartel';
import { Avatar } from '../ui/Avatar';
import { Columna } from './PanelFecha';
import { HorarioYSitio, Ir } from './piezas';
import { AMARILLO, GRIS } from '../ui/estilos';

/** El bolo de otra persona al que te has apuntado: esperando respuesta o ya dentro */
export function Apuntada({ f, hoy, titular }: { f: Fecha; hoy: Date; titular: ReactNode }) {
    const navigate = useNavigate();
    const { crearBolo } = useCancionero();
    const e = f.evento!, dentro = f.estado === 'accepted';
    const { organizador, escribirA } = useBolo(e.id, e);
    const nombre = organizador?.displayName || e.organizerName || 'Quien organiza';
    // Ya es tuyo: con su set, su gente y sus tareas, como cualquier otro de tus bolos
    const hacerloMio = () => {
        const b = crearBolo({ titulo: e.title, fecha: f.dia, lugar: f.lugar || undefined, horario: horarioDe(f) });
        navigate(`/ruta?d=bolo_${b.id}`, { replace: true });
    };
    const busca = etiquetasDe(e, 5);
    return (
        <div className="grid gap-x-12 xl:gap-x-20 gap-y-11 md:grid-cols-2 xl:grid-cols-[1.2fr_1.1fr_1fr_minmax(200px,0.7fr)]">
            <section className="min-w-0">
                {titular}
                <div className="md:mt-7"><HorarioYSitio f={f} /></div>
                <p className="mt-1"><Ir a={`/eventos/${e.id}`}>Ver el anuncio entero</Ir></p>
            </section>
            <Columna titulo={dentro ? 'Estás dentro' : 'Te has apuntado'}>
                <p className="text-[17px] leading-snug text-muted-foreground">
                    {dentro ? `${nombre} te ha dicho que sí para ${diaDe(f, hoy).toLowerCase()}. Pásalo a tus bolos para montar el set y la gente.` : `${nombre} todavía no ha contestado. Si quieres contarle algo más, escríbele.`}
                </p>
                <p className="mt-5">{dentro
                    ? <button type="button" onClick={hacerloMio} className={AMARILLO}>Pasarlo a mis bolos</button>
                    : <button type="button" onClick={() => escribirA(e.organizerId)} className={GRIS}>Escribirle</button>}
                </p>
            </Columna>
            <Columna titulo={precioBolo(e.price)}>
                {busca.length > 0 && <p className="text-[17px] leading-snug text-foreground">{busca.join(', ')}</p>}
                <button type="button" onClick={() => navigate(`/profile/${e.organizerId}`)} className="mt-4 flex min-h-[52px] items-center gap-3 text-left">
                    <Avatar src={organizador?.photoURL} name={nombre} className="h-12 w-12 shrink-0 text-[17px]" />
                    <span className="min-w-0"><span className="block truncate text-[17px] font-semibold text-foreground">{nombre}</span><span className="block text-[15px] text-muted-foreground">Organiza</span></span>
                </button>
                {dentro && <button type="button" onClick={() => escribirA(e.organizerId)} className="mt-2 min-h-[44px] text-[16px] font-semibold text-foreground underline decoration-foreground/25 decoration-2 underline-offset-[5px]">Escribirle</button>}
            </Columna>
            <div className="max-xl:hidden pt-2"><Cartel e={e} estado={f.estado} /></div>
        </div>
    );
}
