import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { avisosNuevos, type Queda } from '../../lib/avisos';
import { haceNada } from '../../lib/dias';
import { cn } from '../../lib/utils';
import { avisosVistos } from '../../services/avisosService';
import { Vacio } from '../tarjetas/Controles';
import { Avatar } from '../ui/Avatar';

/** Lo que te ha pasado y no es un mensaje: quién se apunta a tu bolo, quién te dice que sí y qué te
 *  comentan. Al abrirla queda vista; lo nuevo sigue en negrita mientras la miras */
export function ListaAvisos({ queda, hoy }: { queda: Queda; hoy: Date }) {
    const [desde] = useState(queda.vistoEl), nuevos = avisosNuevos(queda);
    useEffect(() => { if (nuevos) void avisosVistos(); }, [nuevos]);
    if (!queda.lista.length) return <Vacio objeto="/images/3d/altavoz.webp" titulo="Aún no hay avisos" className="md:py-10">Aquí saldrá quién se apunta a tus bolos, quién te dice que sí y qué comentan de tus vídeos.</Vacio>;
    return (
        <ul className="-mx-2 md:mx-0">
            {queda.lista.map(x => {
                const nuevo = x.cuando > desde;
                return (
                    <li key={x.id}>
                        <Link to={x.a} className="flex items-start gap-3.5 rounded-[18px] px-2 py-3 hover:bg-fill/60 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground active:bg-fill md:px-3">
                            <Avatar src={x.foto} name={x.quien} className="h-14 w-14 shrink-0 text-[21px]" />
                            <span className="min-w-0 flex-1">
                                <span className={cn('block text-[16px] leading-snug text-foreground [overflow-wrap:anywhere]', nuevo ? 'font-bold' : 'font-medium')}>{x.titulo}</span>
                                {x.texto && <span className="mt-0.5 line-clamp-2 text-[15px] leading-snug text-muted-foreground [overflow-wrap:anywhere]">{x.texto}</span>}
                                <span className={cn('mt-1 block text-[14px]', nuevo ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{haceNada(x.cuando, hoy)}</span>
                            </span>
                            {nuevo && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-destructive"><span className="sr-only">Nuevo</span></span>}
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
