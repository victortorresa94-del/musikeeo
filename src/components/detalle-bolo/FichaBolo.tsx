import { cn } from '../../lib/utils';
import type { Dato, Seccion, Sitio } from './ficha';

/** Lo que se mira antes de decidir: día, hora, sitio y caché. En una fila con rayas finas donde
 *  hay sitio; en el móvil, dos y dos. Sin cajas */
export function DatosBolo({ datos, panel }: { datos: Dato[]; panel?: boolean }) {
    return (
        <dl className={cn('grid grid-cols-2 sm:grid-cols-4', panel && 'lg:grid-cols-2 xl:grid-cols-4')}>
            {datos.map((d, i) => (
                <div key={d.id} className={cn(
                    'min-w-0 py-3.5 pr-3 border-hairline',
                    i % 2 === 1 ? 'pl-5 border-l' : 'sm:pl-0',
                    i > 1 && 'border-t sm:border-t-0', i > 1 && panel && 'lg:border-t xl:border-t-0',
                    i === 2 && 'sm:pl-5 sm:border-l', i === 2 && panel && 'lg:pl-0 lg:border-l-0 xl:pl-5 xl:border-l',
                )}>
                    <dt className="sr-only">{d.que}</dt>
                    <dd>
                        <span className="block text-[20px] font-bold leading-tight tracking-tight text-foreground text-balance break-words">{d.valor}</span>
                        {d.nota && <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{d.nota}</span>}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export function SeccionesBolo({ secciones, sitio, nivel: H = 'h2' }: { secciones: Seccion[]; sitio: Sitio | null; nivel?: 'h2' | 'h3' }) {
    const titulo = (texto: string) => <H className="text-[18px] font-bold leading-6 text-foreground">{texto}</H>;
    return (
        <>
            {secciones.map(s => (
                <section key={s.id} aria-label={s.titulo}>
                    {titulo(s.titulo)}
                    {s.parrafo && <p className="mt-2 text-[16px] leading-relaxed text-foreground/85 whitespace-pre-wrap break-words max-w-[62ch]">{s.parrafo}</p>}
                    {s.filas.length > 0 && (
                        <dl className="mt-2 divide-y divide-hairline">
                            {s.filas.map(f => (
                                <div key={f.etiqueta} className="grid grid-cols-[128px_minmax(0,1fr)] md:grid-cols-[156px_minmax(0,1fr)] gap-x-3 py-2.5">
                                    <dt className="text-[15px] leading-snug text-muted-foreground">{f.etiqueta}</dt>
                                    <dd className="text-[15px] leading-snug text-foreground break-words">{f.valor}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                </section>
            ))}
            {/* El sitio: sin mapa pintado; «Cómo llegar» abre Google Maps */}
            {sitio && (
                <section aria-label="El sitio" className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        {titulo(sitio.principal)}
                        {sitio.lineas.map(l => <p key={l} className="mt-0.5 text-[15px] leading-snug text-muted-foreground break-words">{l}</p>)}
                    </div>
                    <a href={sitio.mapa} target="_blank" rel="noopener noreferrer" className="pulsable shrink-0 h-10 px-4 rounded-full bg-fill text-foreground text-[15px] font-semibold flex items-center">Cómo llegar</a>
                </section>
            )}
        </>
    );
}
