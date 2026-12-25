const LINEAS = ['Tu ficha', 'Publicar un bolo', 'Apuntarte a los bolos', 'Escribir a quien quieras', 'Vender o alquilar equipo', 'Cancionero y repertorios', 'Comisión por bolo'];

/** Cuánto cuesta: el tique entero sale de la impresora al llegar, línea a línea */
export function Tique() {
    return (
        <section aria-labelledby="t-tique" className="relative overflow-clip bg-papel-hondo">
            <div className="ancho grid items-start gap-12 pb-0 pt-20 md:grid-cols-2 md:gap-10 md:pt-28">
                <div className="md:pb-28 md:pt-10">
                    <h2 id="t-tique" data-entra className="titular titular-2">Cuánto cuesta.<br />Mira el tique.</h2>
                    <p data-entra className="bajada mt-6 max-w-[25em] text-tinta-suave">Lo que se paga por tocar es de quien toca. El caché lo acordáis entre vosotros y va directo, sin pasar por nosotros.</p>
                    <a href="/register" className="boton boton-amarillo mt-8">Crear cuenta gratis</a>
                </div>
                <div data-entra="tique" className="impresora relative mx-auto w-full max-w-[430px] pb-16 md:pb-24">
                    <span aria-hidden className="ranura relative z-10 block" />
                    <div className="tique-largo relative mx-[5%] -mt-[9px] [container-type:inline-size]">
                        <div className="ticket bg-white whitespace-nowrap px-[6.5cqw] pb-10 pt-9 font-mono text-[clamp(10.5px,4.2cqw,15px)]">
                            <img src="/logo-musikeeo.png?v=6" alt="" loading="lazy" width={48} height={48} className="mx-auto h-12 w-12 rounded-xl grayscale" />
                            <p className="mt-3 text-center font-display text-[22px] font-extrabold tracking-[-0.03em]">Musikeeo</p>
                            <dl className="mt-6 space-y-2.5 border-t border-dashed border-tinta/30 pt-5">
                                {LINEAS.map(l => (
                                    <div key={l} className="flex items-baseline gap-2">
                                        <dt>{l}</dt><span aria-hidden className="mb-1 min-w-3 flex-1 border-b-2 border-dotted border-tinta/25" /><dd className="tabular-nums">0,00 €</dd>
                                    </div>
                                ))}
                                <div className="!mt-5 flex items-baseline justify-between border-t border-dashed border-tinta/30 pt-4">
                                    <dt className="text-[20px] font-bold">Total</dt><dd className="text-[34px] font-bold leading-none tracking-[-0.04em] tabular-nums">0,00 €</dd>
                                </div>
                            </dl>
                            <p className="mt-6 text-center leading-relaxed">Sin tarjeta.<br />Gracias por tocar en directo.</p>
                            <span aria-hidden className="barras mx-auto mt-6 block h-12 w-4/5" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
