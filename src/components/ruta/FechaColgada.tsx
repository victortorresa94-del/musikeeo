import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { aMuro } from '../../lib/frase';
import type { Fecha } from '../../lib/ruta';
import type { Event } from '../../types';
import { bolsaDe, precioBolo } from '../bolos/tablon';
import { FALTAS } from '../../config/faltas';
import { papelDe } from '../../lib/escenario';
import { Postulaciones } from '../detalle-bolo/Postulaciones';
import { useBolo } from '../detalle-bolo/useBolo';
import { Cartel } from '../muro/Cartel';
import { AMARILLO, GRIS, HorarioYSitio, Ir } from './piezas';

/** A quién se busca en un bolo colgado, para ir al muro con la frase puesta */
function queBusca(e: Event): string {
    const bolsa = bolsaDe(e);
    return FALTAS.find(f => f.tipo === 'gente' && f.id !== 'musico' && [...(f.papel ? papelDe(f.papel).palabras : []), ...(f.palabras || [])].some(p => bolsa.has(p.replace(/(es|s)$/, ''))))?.id ?? 'banda';
}

/** Un bolo que has colgado tú: cómo va, quién se ha apuntado y buscar por tu cuenta */
export function Colgada({ f, titular }: { f: Fecha; titular: ReactNode }) {
    const e = f.evento!;
    const { bolo, postulaciones, responder, cubrir, escribirA } = useBolo(e.id, e);
    const vivo = bolo ?? e, nadie = postulaciones?.length === 0;
    return (
        <div className="grid gap-x-12 xl:gap-x-20 gap-y-11 md:grid-cols-2 xl:grid-cols-[1.1fr_1.5fr_minmax(200px,0.62fr)]">
            <section className="min-w-0">
                {titular}
                <div className="md:mt-7"><HorarioYSitio f={f} /></div>
                <p className="mt-5 text-[17px] text-foreground"><b>{precioBolo(vivo.price)}</b>{vivo.cubierto ? ', ya cubierto' : ''}</p>
                <p className="mt-1 flex flex-wrap gap-x-6">
                    <Ir a={`/eventos/${e.id}`}>Ver el anuncio</Ir>
                    <button type="button" onClick={() => cubrir(!vivo.cubierto)} className="min-h-[44px] text-[16px] font-semibold text-muted-foreground hover:text-foreground">{vivo.cubierto ? 'Volver a abrirlo' : 'Marcar como cubierto'}</button>
                </p>
            </section>
            <div className="min-w-0">
                <Postulaciones lista={postulaciones} cubierto={vivo.cubierto} onEscribir={escribirA} onResponder={responder} onCubrir={() => cubrir(true)} />
                {!vivo.cubierto && (
                    <p className="mt-5"><Link to={aMuro({ falta: queBusca(e), cuando: f.dia, donde: f.ciudad })} className={nadie ? AMARILLO : GRIS}>Buscar por mi cuenta</Link></p>
                )}
            </div>
            <div className="max-xl:hidden pt-2"><Cartel e={vivo} /></div>
        </div>
    );
}
