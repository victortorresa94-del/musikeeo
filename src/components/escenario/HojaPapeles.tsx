import { PAPELES } from '../../lib/escenario';
import type { Papel } from '../../types/cancionero';
import { BotonHoja, Hoja } from '../cancionero/Hoja';

const FONDOS = ['bg-pastel-mantequilla', 'bg-pastel-cielo', 'bg-pastel-melocoton', 'bg-pastel-menta', 'bg-pastel-lavanda', 'bg-pastel-rosa'];

/** Qué toca quien se añade a un bolo */
export function HojaPapeles({ abierta, onCerrar, alElegir }: { abierta: boolean; onCerrar: () => void; alElegir: (p: Papel) => void }) {
    return (
        <Hoja abierta={abierta} onCerrar={onCerrar} titulo="¿Quién más va?" izquierda={<BotonHoja onClick={onCerrar}>Cancelar</BotonHoja>}>
            <ul className="grid grid-cols-3 gap-2.5 px-4 pb-5 pt-1">
                {PAPELES.map((p, i) => (
                    <li key={p.id}>
                        <button type="button" onClick={() => alElegir(p.id)} className={`pulsable flex w-full flex-col items-center overflow-hidden rounded-[20px] pt-2.5 ${FONDOS[i % FONDOS.length]}`}>
                            <span className="text-[15px] font-semibold text-foreground">{p.nombre}</span>
                            <img src={`/images/figuras/m/${p.figuras[0].n}.webp`} width={p.figuras[0].m[0]} height={p.figuras[0].m[1]} alt="" loading="lazy" className="-mb-7 mt-1.5 h-[122px] w-auto object-contain" />
                        </button>
                    </li>
                ))}
            </ul>
        </Hoja>
    );
}
