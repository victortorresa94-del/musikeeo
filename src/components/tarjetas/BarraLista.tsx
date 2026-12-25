import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import type { DeLista } from '../../hooks/useLista';
import { cuantosPuestos, sePuedeAfinar } from '../../lib/afinar';
import { decirCuando } from '../../lib/frase';
import { mayuscula } from '../../lib/texto';
import { Icono } from '../layout/iconos';
import { ElegirCuando, ElegirDonde } from './Elegir';
import { FilaPastillas, Pastilla } from './Controles';
import { Elige } from './Elige';
import { Filtros } from './Filtros';

/** Los filtros de una lista, siempre en el mismo orden y a mano al bajar: filtros, dónde, cuándo y
 *  los atajos de cada una */
export function BarraLista({ l, hoy, ciudades, sinCuando, children }: { l: DeLista; hoy: Date; ciudades: string[]; sinCuando?: boolean; children?: ReactNode }) {
    const { f, af, fac } = l, flecha = <ChevronDown className="-mr-1 h-[18px] w-[18px]" strokeWidth={2.4} />;
    return (
        <div className="sticky top-[env(safe-area-inset-top)] z-20 -mx-4 bg-background px-4 py-2.5 md:top-[var(--menu)] md:mx-0 md:px-0 md:py-3">
            <FilaPastillas etiqueta="Filtros">
                {(sePuedeAfinar(fac) || cuantosPuestos(af) > 0) && <Filtros fac={fac} a={af} contar={l.contar} onCambio={l.filtra} />}
                <Elige titulo="Dónde" ancho="w-[360px]" className="shrink-0" boton={({ id, abierto, onClick }) => <Pastilla id={id} puesta={!!f.donde} onClick={onClick} aria-haspopup="dialog" aria-expanded={abierto}><Icono n="pin" className="-ml-1 h-5 w-5" />{f.donde || 'Dónde'}{flecha}</Pastilla>}>
                    {cerrar => <ElegirDonde f={f} ciudades={ciudades} onCambio={x => { l.pide({ donde: x.donde }); cerrar(); }} />}
                </Elige>
                {!sinCuando && (
                    <Elige titulo="Cuándo" ancho="w-[440px]" className="shrink-0" boton={({ id, abierto, onClick }) => <Pastilla id={id} puesta={!!f.cuando} onClick={onClick} aria-haspopup="dialog" aria-expanded={abierto}>{mayuscula(decirCuando(f.cuando, hoy)) || 'Cuándo'}{flecha}</Pastilla>}>
                        {cerrar => <ElegirCuando f={f} hoy={hoy} onCambio={x => { l.pide({ cuando: x.cuando }); cerrar(); }} />}
                    </Elige>
                )}
                {children}
            </FilaPastillas>
        </div>
    );
}
