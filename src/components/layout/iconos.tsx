import type { SVGProps } from 'react';

// Los iconos de la navegación, dibujados para la casa en una rejilla de 24: en línea cuando
// están en reposo y llenos en la pantalla donde se está (el hueco de dentro se recorta con el
// color del fondo). Un solo trazo para todos: 1,8.

export type NombreIcono = 'ruta' | 'muro' | 'cancionero' | 'mensajes' | 'perfil' | 'buscar' | 'mas';

const HUECO = 'hsl(var(--background))';

export function Icono({ n, lleno, ...resto }: { n: NombreIcono; lleno?: boolean } & SVGProps<SVGSVGElement>) {
    const relleno = lleno ? 'currentColor' : 'none';
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...resto}>
            {n === 'ruta' && (
                <>
                    <path fill={relleno} d="M2.9 15.9V8.3a2.2 2.2 0 0 1 2.2-2.2h8.6c.9 0 1.74.45 2.24 1.2l2.4 3.6 1.5.6c.76.3 1.26 1.04 1.26 1.86v2.5a1.1 1.1 0 0 1-1.1 1.1H4a1.1 1.1 0 0 1-1.1-1.06Z" />
                    <path d="M3.2 11.1h14.9M8.4 6.4v4.4M13.4 6.4v4.4" stroke={lleno ? HUECO : 'currentColor'} strokeWidth={lleno ? 1.5 : 1.6} />
                    <circle cx="7.3" cy="17.1" r="2.05" fill={HUECO} /><circle cx="16.6" cy="17.1" r="2.05" fill={HUECO} />
                </>
            )}
            {n === 'muro' && (
                <>
                    <path fill={relleno} d="m5.2 6.7 12.5-1.3a1.5 1.5 0 0 1 1.65 1.33l1.2 11.3a1.5 1.5 0 0 1-1.34 1.65l-12.4 1.3a1.5 1.5 0 0 1-1.65-1.33L3.87 8.35A1.5 1.5 0 0 1 5.2 6.7Z" />
                    <path d="m8.1 12.2 7.9-.83M8.5 16l5.3-.56" stroke={lleno ? HUECO : 'currentColor'} />
                    <path d="M11.2 6.1V3.4" /><circle cx="11.2" cy="3.2" r="1.15" fill="currentColor" />
                </>
            )}
            {n === 'cancionero' && (
                <>
                    <path d="M9.1 17.7V6.55a1.3 1.3 0 0 1 1-1.27l8.1-1.9a1.3 1.3 0 0 1 1.6 1.27v10.9" />
                    {lleno && <path d="M9.1 9.6V6.55a1.3 1.3 0 0 1 1-1.27l8.1-1.9a1.3 1.3 0 0 1 1.6 1.27v2.5L9.1 9.6Z" fill="currentColor" />}
                    <circle cx="6.35" cy="17.85" r="2.75" fill={relleno} />
                    <circle cx="17.05" cy="15.65" r="2.75" fill={relleno} />
                </>
            )}
            {n === 'mensajes' && (
                <>
                    <path fill={relleno} d="M12 3.8c-5 0-9 3.35-9 7.65 0 2.4 1.25 4.5 3.2 5.9.05 1.05-.35 2.05-1.15 2.95 1.75.05 3.35-.5 4.6-1.45.75.15 1.55.25 2.35.25 5 0 9-3.35 9-7.65S17 3.8 12 3.8Z" />
                    {lleno && <path d="M8.2 11.5h.01M12 11.5h.01M15.8 11.5h.01" stroke={HUECO} strokeWidth={2.2} />}
                </>
            )}
            {n === 'perfil' && (
                <>
                    <circle cx="12" cy="8" r="4" fill={relleno} />
                    <path d="M4.5 20.3c.55-3.75 3.6-5.9 7.5-5.9s6.95 2.15 7.5 5.9" fill={relleno} />
                </>
            )}
            {n === 'buscar' && (
                <>
                    <circle cx="10.8" cy="10.8" r="6.9" />
                    <path d="m15.9 15.9 4.6 4.6" />
                </>
            )}
            {n === 'mas' && <path d="M12 5.2v13.6M5.2 12h13.6" strokeWidth={2.3} />}
        </svg>
    );
}
