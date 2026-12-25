import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMisPostulaciones } from '../../hooks/useMisPostulaciones';
import { aDonde } from '../../lib/frase';
import type { Fecha } from '../../lib/ruta';
import { TarjetaBolo } from '../tarjetas/Tarjetas';
import { Ir } from './piezas';
import { AMARILLO, ENLACE, GRIS } from '../ui/estilos';

/** Una fecha libre: los bolos que caen ese día, y apuntarse. A quien organiza, buscar música */
export function Libre({ f, titular }: { f: Fecha; hoy: Date; titular: ReactNode }) {
    const { userProfile } = useAuth();
    const estados = useMisPostulaciones();
    const organiza = userProfile?.primaryMode === 'organizer', hay = f.encajan.length;
    const buscar = aDonde({ falta: 'banda', cuando: f.dia });
    const botones = (clase: string) => (
        <p className={`flex-wrap items-center gap-x-6 gap-y-1 ${clase}`}>
            {organiza
                ? <><Link to={buscar} className={AMARILLO}>Buscar banda</Link><Ir a="/publicar">Publicar el bolo</Ir></>
                : <><Link to={`?d=${f.id}&nueva=1&dia=${f.dia}`} replace className={hay ? GRIS : AMARILLO}>Apuntar un bolo</Link><Ir a="/eventos">Ver todos los bolos</Ir></>}
        </p>
    );
    return (
        <div className="grid gap-x-12 gap-y-7 lg:grid-cols-[minmax(400px,1fr)_2.1fr]">
            <section className="min-w-0">
                {titular}
                <p className="md:mt-4 max-w-[36ch] text-[17px] leading-snug text-muted-foreground">
                    {organiza ? 'Si ese día quieres música, publica el bolo o busca tú mismo.' : hay ? 'Apúntate al que te guste. Quien organiza te contesta en Mensajes.' : 'Si ya tienes algo, apúntalo aquí y lo llevas todo junto: la hora, el set y la gente.'}
                </p>
                {botones(`mt-5 ${hay ? 'max-lg:hidden flex' : 'flex'}`)}
            </section>
            {hay > 0 ? (
                <div>
                    <ul className="grid grid-cols-2 gap-x-5 gap-y-9 pt-3 sm:grid-cols-3 md:gap-x-9 lg:pt-1.5 2xl:grid-cols-4">
                        {f.encajan.slice(0, 8).map(e => <li key={e.id}><TarjetaBolo e={e} estado={estados.get(e.id)} /></li>)}
                    </ul>
                    {botones('mt-9 flex lg:hidden')}
                </div>
            ) : !organiza && (
                <p className="self-end text-[17px] leading-snug text-muted-foreground lg:pb-1.5">
                    Todavía no hay ningún bolo para ese día. <Link to="/mapa" className={ENLACE}>Mira quién hay cerca</Link>
                </p>
            )}
        </div>
    );
}
